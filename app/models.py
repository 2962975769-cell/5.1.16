from datetime import datetime
from app import db
from werkzeug.security import generate_password_hash, check_password_hash

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    phone = db.Column(db.String(20))
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    parking_records = db.relationship('ParkingRecord', backref='user', lazy='dynamic')
    reservations = db.relationship('Reservation', backref='user', lazy='dynamic')
    payments = db.relationship('Payment', backref='user', lazy='dynamic')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'phone': self.phone,
            'is_admin': self.is_admin,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class ParkingLot(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    total_spots = db.Column(db.Integer, nullable=False)
    available_spots = db.Column(db.Integer, nullable=False)
    base_rate = db.Column(db.Float, default=5.0)
    peak_multiplier = db.Column(db.Float, default=1.5)
    is_active = db.Column(db.Boolean, default=True)
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    spots = db.relationship('ParkingSpot', backref='parking_lot', lazy='dynamic')
    parking_records = db.relationship('ParkingRecord', backref='parking_lot', lazy='dynamic')
    predictions = db.relationship('ParkingPrediction', backref='parking_lot', lazy='dynamic')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'address': self.address,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'total_spots': self.total_spots,
            'available_spots': self.available_spots,
            'base_rate': self.base_rate,
            'peak_multiplier': self.peak_multiplier,
            'is_active': self.is_active,
            'description': self.description
        }

class ParkingSpot(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    spot_number = db.Column(db.String(20), nullable=False)
    spot_type = db.Column(db.String(20), default='standard')
    is_available = db.Column(db.Boolean, default=True)
    is_occupied = db.Column(db.Boolean, default=False)
    is_reserved = db.Column(db.Boolean, default=False)
    
    def to_dict(self):
        return {
            'id': self.id,
            'parking_lot_id': self.parking_lot_id,
            'spot_number': self.spot_number,
            'spot_type': self.spot_type,
            'is_available': self.is_available,
            'is_occupied': self.is_occupied,
            'is_reserved': self.is_reserved
        }

class ParkingRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    spot_id = db.Column(db.Integer, db.ForeignKey('parking_spot.id'))
    entry_time = db.Column(db.DateTime, default=datetime.utcnow)
    exit_time = db.Column(db.DateTime)
    duration = db.Column(db.Integer)
    total_cost = db.Column(db.Float)
    status = db.Column(db.String(20), default='active')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_lot_id': self.parking_lot_id,
            'spot_id': self.spot_id,
            'entry_time': self.entry_time.isoformat() if self.entry_time else None,
            'exit_time': self.exit_time.isoformat() if self.exit_time else None,
            'duration': self.duration,
            'total_cost': self.total_cost,
            'status': self.status
        }

class Reservation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    spot_id = db.Column(db.Integer, db.ForeignKey('parking_spot.id'))
    reservation_time = db.Column(db.DateTime, default=datetime.utcnow)
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)
    estimated_cost = db.Column(db.Float)
    status = db.Column(db.String(20), default='pending')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_lot_id': self.parking_lot_id,
            'spot_id': self.spot_id,
            'reservation_time': self.reservation_time.isoformat() if self.reservation_time else None,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'end_time': self.end_time.isoformat() if self.end_time else None,
            'estimated_cost': self.estimated_cost,
            'status': self.status
        }

class Payment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    parking_record_id = db.Column(db.Integer, db.ForeignKey('parking_record.id'))
    reservation_id = db.Column(db.Integer, db.ForeignKey('reservation.id'))
    amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(50))
    transaction_id = db.Column(db.String(100))
    status = db.Column(db.String(20), default='pending')
    payment_time = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'parking_record_id': self.parking_record_id,
            'reservation_id': self.reservation_id,
            'amount': self.amount,
            'payment_method': self.payment_method,
            'transaction_id': self.transaction_id,
            'status': self.status,
            'payment_time': self.payment_time.isoformat() if self.payment_time else None
        }

class WeatherData(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    location = db.Column(db.String(100))
    temperature = db.Column(db.Float)
    humidity = db.Column(db.Float)
    weather_condition = db.Column(db.String(50))
    rainfall = db.Column(db.Float, default=0)
    
    def to_dict(self):
        return {
            'id': self.id,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'location': self.location,
            'temperature': self.temperature,
            'humidity': self.humidity,
            'weather_condition': self.weather_condition,
            'rainfall': self.rainfall
        }

class TrafficData(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'))
    traffic_volume = db.Column(db.Integer)
    average_speed = db.Column(db.Float)
    congestion_level = db.Column(db.String(20))
    
    def to_dict(self):
        return {
            'id': self.id,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'parking_lot_id': self.parking_lot_id,
            'traffic_volume': self.traffic_volume,
            'average_speed': self.average_speed,
            'congestion_level': self.congestion_level
        }

class ParkingPrediction(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    parking_lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    prediction_time = db.Column(db.DateTime, default=datetime.utcnow)
    target_time = db.Column(db.DateTime, nullable=False)
    predicted_occupancy_rate = db.Column(db.Float, nullable=False)
    predicted_available_spots = db.Column(db.Integer)
    dynamic_price = db.Column(db.Float)
    confidence = db.Column(db.Float)
    model_version = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'parking_lot_id': self.parking_lot_id,
            'prediction_time': self.prediction_time.isoformat() if self.prediction_time else None,
            'target_time': self.target_time.isoformat() if self.target_time else None,
            'predicted_occupancy_rate': self.predicted_occupancy_rate,
            'predicted_available_spots': self.predicted_available_spots,
            'dynamic_price': self.dynamic_price,
            'confidence': self.confidence,
            'model_version': self.model_version
        }

class ModelMetrics(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    model_name = db.Column(db.String(50), nullable=False)
    version = db.Column(db.String(50), nullable=False)
    mae = db.Column(db.Float)
    mse = db.Column(db.Float)
    rmse = db.Column(db.Float)
    r2_score = db.Column(db.Float)
    training_time = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=False)
    config = db.Column(db.Text)
    
    def to_dict(self):
        return {
            'id': self.id,
            'model_name': self.model_name,
            'version': self.version,
            'mae': self.mae,
            'mse': self.mse,
            'rmse': self.rmse,
            'r2_score': self.r2_score,
            'training_time': self.training_time.isoformat() if self.training_time else None,
            'is_active': self.is_active
        }
