import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import joblib
import os

try:
    import tensorflow as tf
    from tensorflow.keras.models import Sequential, load_model
    from tensorflow.keras.layers import LSTM, Dense, Dropout, Input
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    print("TensorFlow not available. Using fallback prediction methods.")

from app.models import ParkingRecord, WeatherData, TrafficData, ParkingLot, ParkingPrediction
from app import db

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models')
SCALER_PATH = os.path.join(MODEL_PATH, 'scaler.pkl')

class LSTMParkingPredictor:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.sequence_length = 24
        self.model_version = 'v1.0.0'
        
        if not os.path.exists(MODEL_PATH):
            os.makedirs(MODEL_PATH)
        
        self._load_or_create_model()
    
    def _load_or_create_model(self):
        if TENSORFLOW_AVAILABLE:
            model_file = os.path.join(MODEL_PATH, 'lstm_model.h5')
            if os.path.exists(model_file):
                self.model = load_model(model_file)
            else:
                self.model = self._build_model()
            
            if os.path.exists(SCALER_PATH):
                self.scaler = joblib.load(SCALER_PATH)
    
    def _build_model(self):
        if not TENSORFLOW_AVAILABLE:
            return None
        
        model = Sequential([
            Input(shape=(self.sequence_length, 8)),
            LSTM(64, return_sequences=True),
            Dropout(0.2),
            LSTM(32, return_sequences=False),
            Dropout(0.2),
            Dense(16, activation='relu'),
            Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='mse',
            metrics=['mae']
        )
        
        return model
    
    def prepare_features(self, parking_lot_id, target_time):
        """
        准备预测特征
        特征包括：
        - 历史停车数据（过去24小时的占用率）
        - 时间特征（小时、星期、是否工作日）
        - 天气数据
        - 交通流量数据
        """
        features = []
        
        start_time = target_time - timedelta(hours=24)
        
        for i in range(self.sequence_length):
            time_point = start_time + timedelta(hours=i)
            
            occupancy_rate = self._get_historical_occupancy(parking_lot_id, time_point)
            hour = time_point.hour
            day_of_week = time_point.weekday()
            is_weekday = 1 if day_of_week < 5 else 0
            
            weather_data = self._get_weather_data(time_point)
            traffic_data = self._get_traffic_data(parking_lot_id, time_point)
            
            feature_vector = [
                occupancy_rate,
                hour / 23.0,
                day_of_week / 6.0,
                is_weekday,
                weather_data.get('temperature', 20) / 40.0,
                weather_data.get('humidity', 50) / 100.0,
                weather_data.get('rainfall', 0) / 10.0,
                traffic_data.get('traffic_volume', 50) / 200.0
            ]
            
            features.append(feature_vector)
        
        return np.array([features])
    
    def _get_historical_occupancy(self, parking_lot_id, time_point):
        """获取历史车位占用率"""
        lot = ParkingLot.query.get(parking_lot_id)
        if not lot:
            return 0.5
        
        time_start = time_point - timedelta(minutes=30)
        time_end = time_point + timedelta(minutes=30)
        
        records = ParkingRecord.query.filter(
            ParkingRecord.parking_lot_id == parking_lot_id,
            ParkingRecord.entry_time >= time_start,
            ParkingRecord.entry_time <= time_end
        ).count()
        
        if lot.total_spots > 0:
            return min(records / lot.total_spots, 1.0)
        return 0.5
    
    def _get_weather_data(self, time_point):
        """获取天气数据"""
        weather = WeatherData.query.filter(
            WeatherData.timestamp >= time_point - timedelta(hours=1),
            WeatherData.timestamp <= time_point + timedelta(hours=1)
        ).order_by(
            db.func.abs(
                db.func.extract('epoch', WeatherData.timestamp) - 
                db.func.extract('epoch', time_point)
            )
        ).first()
        
        if weather:
            return {
                'temperature': weather.temperature or 20,
                'humidity': weather.humidity or 50,
                'rainfall': weather.rainfall or 0
            }
        
        hour = time_point.hour
        month = time_point.month
        
        avg_temp = 25 if 5 <= month <= 9 else 15
        avg_temp += 5 if 10 <= hour <= 16 else -2
        
        return {
            'temperature': avg_temp,
            'humidity': 50,
            'rainfall': 0
        }
    
    def _get_traffic_data(self, parking_lot_id, time_point):
        """获取交通流量数据"""
        traffic = TrafficData.query.filter(
            TrafficData.parking_lot_id == parking_lot_id,
            TrafficData.timestamp >= time_point - timedelta(hours=1),
            TrafficData.timestamp <= time_point + timedelta(hours=1)
        ).order_by(
            db.func.abs(
                db.func.extract('epoch', TrafficData.timestamp) - 
                db.func.extract('epoch', time_point)
            )
        ).first()
        
        if traffic:
            return {
                'traffic_volume': traffic.traffic_volume or 50
            }
        
        hour = time_point.hour
        day_of_week = time_point.weekday()
        
        base_volume = 50
        if day_of_week < 5:
            if 7 <= hour < 10 or 17 <= hour < 20:
                base_volume = 150
            elif 10 <= hour < 17:
                base_volume = 80
        else:
            if 10 <= hour < 20:
                base_volume = 100
        
        return {
            'traffic_volume': base_volume
        }
    
    def predict(self, parking_lot_id, target_time=None):
        """
        预测未来15分钟的车位占用率
        
        返回:
            - predicted_occupancy_rate: 预测的占用率 (0-1)
            - predicted_available_spots: 预测的可用车位数量
            - dynamic_price: 动态价格
            - confidence: 预测置信度
        """
        if target_time is None:
            target_time = datetime.utcnow() + timedelta(minutes=15)
        
        lot = ParkingLot.query.get(parking_lot_id)
        if not lot:
            return None
        
        features = self.prepare_features(parking_lot_id, target_time)
        
        if TENSORFLOW_AVAILABLE and self.model is not None:
            prediction = self.model.predict(features, verbose=0)[0][0]
        else:
            prediction = self._fallback_prediction(parking_lot_id, target_time)
        
        prediction = max(0.0, min(1.0, prediction))
        
        predicted_available = int(lot.total_spots * (1 - prediction))
        predicted_available = max(0, min(lot.total_spots, predicted_available))
        
        from app.services.pricing import calculate_dynamic_price
        dynamic_price = calculate_dynamic_price(
            prediction,
            lot.base_rate,
            lot.peak_multiplier
        )
        
        confidence = 0.85 + (0.15 * (1 - abs(prediction - 0.5) * 2))
        
        return {
            'parking_lot_id': parking_lot_id,
            'target_time': target_time,
            'predicted_occupancy_rate': round(float(prediction), 4),
            'predicted_available_spots': predicted_available,
            'dynamic_price': dynamic_price,
            'confidence': round(confidence, 4),
            'model_version': self.model_version
        }
    
    def _fallback_prediction(self, parking_lot_id, target_time):
        """当TensorFlow不可用时的备用预测方法"""
        lot = ParkingLot.query.get(parking_lot_id)
        if not lot:
            return 0.5
        
        current_occupancy = 1 - (lot.available_spots / lot.total_spots) if lot.total_spots > 0 else 0.5
        
        hour = target_time.hour
        day_of_week = target_time.weekday()
        
        hour_factor = 0.0
        if 7 <= hour < 10:
            hour_factor = 0.3
        elif 10 <= hour < 17:
            hour_factor = 0.1
        elif 17 <= hour < 20:
            hour_factor = 0.35
        elif 20 <= hour < 23:
            hour_factor = -0.1
        else:
            hour_factor = -0.3
        
        day_factor = 0.0
        if day_of_week < 5:
            day_factor = 0.1
        else:
            day_factor = -0.05
        
        base_prediction = current_occupancy + hour_factor + day_factor
        base_prediction = max(0.1, min(0.95, base_prediction))
        
        return base_prediction
    
    def train_model(self, parking_lot_id=None, epochs=50, batch_size=32):
        """训练LSTM模型"""
        if not TENSORFLOW_AVAILABLE:
            return {'error': 'TensorFlow not available'}
        
        X, y = self._prepare_training_data(parking_lot_id)
        
        if len(X) == 0:
            return {'error': 'No training data available'}
        
        train_size = int(0.8 * len(X))
        X_train, X_test = X[:train_size], X[train_size:]
        y_train, y_test = y[:train_size], y[train_size:]
        
        if self.model is None:
            self.model = self._build_model()
        
        history = self.model.fit(
            X_train, y_train,
            epochs=epochs,
            batch_size=batch_size,
            validation_data=(X_test, y_test),
            verbose=1
        )
        
        loss, mae = self.model.evaluate(X_test, y_test, verbose=0)
        
        model_file = os.path.join(MODEL_PATH, 'lstm_model.h5')
        self.model.save(model_file)
        
        return {
            'message': 'Model trained successfully',
            'test_loss': loss,
            'test_mae': mae,
            'epochs_trained': epochs,
            'model_version': self.model_version
        }
    
    def _prepare_training_data(self, parking_lot_id=None):
        """准备训练数据"""
        all_features = []
        all_targets = []
        
        end_time = datetime.utcnow()
        start_time = end_time - timedelta(days=30)
        
        lots = [parking_lot_id] if parking_lot_id else [l.id for l in ParkingLot.query.all()]
        
        for lot_id in lots:
            current_time = start_time
            
            while current_time + timedelta(hours=self.sequence_length + 1) <= end_time:
                target_time = current_time + timedelta(hours=self.sequence_length)
                
                features = self.prepare_features(lot_id, target_time)
                actual_occupancy = self._get_historical_occupancy(lot_id, target_time)
                
                all_features.append(features[0])
                all_targets.append(actual_occupancy)
                
                current_time += timedelta(hours=1)
        
        return np.array(all_features), np.array(all_targets)

predictor = LSTMParkingPredictor()
