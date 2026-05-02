from datetime import datetime, timedelta
from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app import db, cache
from app.models import ParkingLot, ParkingPrediction, WeatherData, TrafficData, ModelMetrics
from app.api.v1 import api_bp
from app.services.prediction_model import predictor
from app.services.pricing import calculate_dynamic_price

@api_bp.route('/predictions/<int:lot_id>', methods=['GET'])
@cache.cached(timeout=300)
@jwt_required(optional=True)
def get_prediction(lot_id):
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    target_minutes = request.args.get('minutes', 15, type=int)
    target_time = datetime.utcnow() + timedelta(minutes=target_minutes)
    
    existing_prediction = ParkingPrediction.query.filter(
        ParkingPrediction.parking_lot_id == lot_id,
        ParkingPrediction.target_time >= target_time - timedelta(minutes=5),
        ParkingPrediction.target_time <= target_time + timedelta(minutes=5)
    ).order_by(ParkingPrediction.prediction_time.desc()).first()
    
    if existing_prediction:
        return jsonify(existing_prediction.to_dict()), 200
    
    prediction = predictor.predict(lot_id, target_time)
    
    if not prediction:
        return jsonify({'error': 'Failed to generate prediction'}), 500
    
    new_prediction = ParkingPrediction(
        parking_lot_id=lot_id,
        target_time=prediction['target_time'],
        predicted_occupancy_rate=prediction['predicted_occupancy_rate'],
        predicted_available_spots=prediction['predicted_available_spots'],
        dynamic_price=prediction['dynamic_price'],
        confidence=prediction['confidence'],
        model_version=prediction['model_version']
    )
    
    db.session.add(new_prediction)
    db.session.commit()
    
    return jsonify(new_prediction.to_dict()), 200

@api_bp.route('/predictions/batch', methods=['POST'])
@jwt_required(optional=True)
def get_batch_predictions():
    data = request.get_json()
    
    lot_ids = data.get('parking_lot_ids', [])
    target_minutes = data.get('minutes', 15)
    
    if not lot_ids:
        return jsonify({'error': 'No parking lot IDs provided'}), 400
    
    target_time = datetime.utcnow() + timedelta(minutes=target_minutes)
    
    results = []
    for lot_id in lot_ids:
        lot = ParkingLot.query.get(lot_id)
        if not lot:
            continue
        
        prediction = predictor.predict(lot_id, target_time)
        if prediction:
            results.append(prediction)
    
    return jsonify({
        'predictions': results,
        'count': len(results),
        'target_time': target_time.isoformat()
    }), 200

@api_bp.route('/predictions/all', methods=['GET'])
@cache.cached(timeout=300)
@jwt_required(optional=True)
def get_all_predictions():
    active_lots = ParkingLot.query.filter_by(is_active=True).all()
    
    target_minutes = request.args.get('minutes', 15, type=int)
    target_time = datetime.utcnow() + timedelta(minutes=target_minutes)
    
    results = []
    for lot in active_lots:
        prediction = predictor.predict(lot.id, target_time)
        if prediction:
            result = prediction
            result['parking_lot_name'] = lot.name
            result['address'] = lot.address
            result['latitude'] = lot.latitude
            result['longitude'] = lot.longitude
            result['total_spots'] = lot.total_spots
            result['current_available'] = lot.available_spots
            results.append(result)
    
    results.sort(key=lambda x: x['predicted_occupancy_rate'])
    
    return jsonify({
        'predictions': results,
        'count': len(results),
        'target_time': target_time.isoformat()
    }), 200

@api_bp.route('/predictions/recommendations', methods=['GET'])
@jwt_required()
def get_parking_recommendations():
    user_lat = request.args.get('lat', type=float)
    user_lng = request.args.get('lng', type=float)
    radius = request.args.get('radius', 5.0, type=float)
    target_minutes = request.args.get('minutes', 15, type=int)
    
    target_time = datetime.utcnow() + timedelta(minutes=target_minutes)
    
    query = ParkingLot.query.filter_by(is_active=True)
    
    if user_lat and user_lng:
        from sqlalchemy import func
        query = query.filter(
            func.abs(ParkingLot.latitude - user_lat) < radius * 0.01,
            func.abs(ParkingLot.longitude - user_lng) < radius * 0.01
        )
    
    lots = query.all()
    
    recommendations = []
    for lot in lots:
        prediction = predictor.predict(lot.id, target_time)
        
        if prediction:
            score = 0.0
            
            availability_score = prediction['predicted_available_spots'] / lot.total_spots
            score += availability_score * 0.4
            
            occupancy_score = 1 - prediction['predicted_occupancy_rate']
            score += occupancy_score * 0.3
            
            price_score = 1 - (prediction['dynamic_price'] / (lot.base_rate * 3))
            score += price_score * 0.3
            
            if user_lat and user_lng:
                distance = ((lot.latitude - user_lat) ** 2 + 
                           (lot.longitude - user_lng) ** 2) ** 0.5
                distance_score = max(0, 1 - distance / (radius * 0.01))
                score = score * 0.7 + distance_score * 0.3
            
            recommendations.append({
                'parking_lot': lot.to_dict(),
                'prediction': prediction,
                'recommendation_score': round(score, 4)
            })
    
    recommendations.sort(key=lambda x: x['recommendation_score'], reverse=True)
    
    return jsonify({
        'recommendations': recommendations[:10],
        'user_location': {
            'latitude': user_lat,
            'longitude': user_lng
        } if user_lat and user_lng else None,
        'target_time': target_time.isoformat()
    }), 200

@api_bp.route('/predictions/train', methods=['POST'])
@jwt_required()
def train_model():
    from flask_jwt_extended import get_jwt_identity
    from app.models import User
    
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    data = request.get_json() or {}
    parking_lot_id = data.get('parking_lot_id')
    epochs = data.get('epochs', 50)
    batch_size = data.get('batch_size', 32)
    
    result = predictor.train_model(parking_lot_id, epochs, batch_size)
    
    if 'error' in result:
        return jsonify(result), 400
    
    metrics = ModelMetrics(
        model_name='LSTM_Parking_Prediction',
        version=predictor.model_version,
        mae=result.get('test_mae'),
        mse=result.get('test_loss'),
        rmse=result.get('test_loss') ** 0.5 if result.get('test_loss') else None,
        is_active=True
    )
    
    db.session.add(metrics)
    db.session.commit()
    
    return jsonify(result), 200

@api_bp.route('/predictions/model-metrics', methods=['GET'])
@jwt_required()
def get_model_metrics():
    from flask_jwt_extended import get_jwt_identity
    from app.models import User
    
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    metrics = ModelMetrics.query.order_by(ModelMetrics.training_time.desc()).limit(20).all()
    
    return jsonify({
        'metrics': [m.to_dict() for m in metrics]
    }), 200

@api_bp.route('/weather/current', methods=['GET'])
@cache.cached(timeout=600)
def get_current_weather():
    location = request.args.get('location', 'default')
    
    latest_weather = WeatherData.query.order_by(
        WeatherData.timestamp.desc()
    ).first()
    
    if latest_weather:
        return jsonify(latest_weather.to_dict()), 200
    
    now = datetime.now()
    hour = now.hour
    month = now.month
    
    base_temp = 25 if 5 <= month <= 9 else 15
    base_temp += 5 if 10 <= hour <= 16 else -2
    
    return jsonify({
        'timestamp': now.isoformat(),
        'location': location,
        'temperature': base_temp,
        'humidity': 50,
        'weather_condition': '晴',
        'rainfall': 0
    }), 200

@api_bp.route('/traffic/current', methods=['GET'])
@cache.cached(timeout=300)
def get_current_traffic():
    parking_lot_id = request.args.get('parking_lot_id', type=int)
    
    if parking_lot_id:
        latest_traffic = TrafficData.query.filter_by(
            parking_lot_id=parking_lot_id
        ).order_by(TrafficData.timestamp.desc()).first()
        
        if latest_traffic:
            return jsonify(latest_traffic.to_dict()), 200
    
    now = datetime.now()
    hour = now.hour
    day_of_week = now.weekday()
    
    base_volume = 50
    congestion = '低'
    
    if day_of_week < 5:
        if 7 <= hour < 10 or 17 <= hour < 20:
            base_volume = 150
            congestion = '高'
        elif 10 <= hour < 17:
            base_volume = 80
            congestion = '中'
    else:
        if 10 <= hour < 20:
            base_volume = 100
            congestion = '中'
    
    return jsonify({
        'timestamp': now.isoformat(),
        'parking_lot_id': parking_lot_id,
        'traffic_volume': base_volume,
        'average_speed': 60 if base_volume < 80 else 30 if base_volume > 120 else 45,
        'congestion_level': congestion
    }), 200
