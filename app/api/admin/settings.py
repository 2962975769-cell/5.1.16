from datetime import datetime
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db, cache
from app.models import User, ModelMetrics, ParkingLot
from app.api.admin import admin_bp
from app.services.prediction_model import predictor

def require_admin():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    return user and user.is_admin

@admin_bp.route('/settings/pricing', methods=['GET'])
@jwt_required()
def get_pricing_settings():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    lots = ParkingLot.query.filter_by(is_active=True).all()
    
    pricing_settings = []
    for lot in lots:
        pricing_settings.append({
            'parking_lot_id': lot.id,
            'name': lot.name,
            'base_rate': lot.base_rate,
            'peak_multiplier': lot.peak_multiplier
        })
    
    return jsonify({
        'pricing_settings': pricing_settings,
        'peak_hours': {
            'morning': '7:00 - 10:00',
            'evening': '17:00 - 20:00'
        }
    }), 200

@admin_bp.route('/settings/pricing/<int:lot_id>', methods=['PUT'])
@jwt_required()
def update_pricing_settings(lot_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    data = request.get_json()
    
    if 'base_rate' in data:
        if data['base_rate'] < 0:
            return jsonify({'error': 'Base rate cannot be negative'}), 400
        lot.base_rate = float(data['base_rate'])
    
    if 'peak_multiplier' in data:
        if data['peak_multiplier'] < 1:
            return jsonify({'error': 'Peak multiplier must be at least 1'}), 400
        lot.peak_multiplier = float(data['peak_multiplier'])
    
    db.session.commit()
    cache.clear()
    
    return jsonify({
        'message': 'Pricing settings updated successfully',
        'parking_lot_id': lot.id,
        'base_rate': lot.base_rate,
        'peak_multiplier': lot.peak_multiplier
    }), 200

@admin_bp.route('/settings/model', methods=['GET'])
@jwt_required()
def get_model_settings():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    latest_metrics = ModelMetrics.query.order_by(
        ModelMetrics.training_time.desc()
    ).limit(10).all()
    
    active_model = ModelMetrics.query.filter_by(is_active=True).first()
    
    return jsonify({
        'model_version': predictor.model_version,
        'sequence_length': predictor.sequence_length,
        'prediction_interval_minutes': 15,
        'active_model': active_model.to_dict() if active_model else None,
        'recent_metrics': [m.to_dict() for m in latest_metrics]
    }), 200

@admin_bp.route('/settings/model/train', methods=['POST'])
@jwt_required()
def train_model():
    if not require_admin():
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
    
    cache.clear()
    
    return jsonify(result), 200

@admin_bp.route('/settings/cache/clear', methods=['POST'])
@jwt_required()
def clear_cache():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    cache.clear()
    
    return jsonify({'message': 'Cache cleared successfully'}), 200

@admin_bp.route('/settings/system', methods=['GET'])
@jwt_required()
def get_system_settings():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    from flask import current_app
    
    return jsonify({
        'debug': current_app.debug,
        'database_configured': True,
        'redis_configured': bool(current_app.config.get('REDIS_URL')),
        'amap_configured': bool(current_app.config.get('AMAP_KEY') and 
                                current_app.config.get('AMAP_KEY') != 'your_amap_api_key_here'),
        'cache_timeout': current_app.config.get('CACHE_DEFAULT_TIMEOUT', 300),
        'jwt_expiry_hours': 24
    }), 200

@admin_bp.route('/settings/system/health', methods=['GET'])
@jwt_required()
def check_system_health():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    health_status = {
        'overall': 'healthy',
        'components': {}
    }
    
    try:
        db.engine.execute('SELECT 1')
        health_status['components']['database'] = {'status': 'healthy'}
    except Exception as e:
        health_status['components']['database'] = {'status': 'unhealthy', 'error': str(e)}
        health_status['overall'] = 'degraded'
    
    try:
        from app import redis_client
        if redis_client:
            redis_client.ping()
            health_status['components']['redis'] = {'status': 'healthy'}
        else:
            health_status['components']['redis'] = {'status': 'unavailable'}
    except Exception as e:
        health_status['components']['redis'] = {'status': 'unhealthy', 'error': str(e)}
    
    active_lots = ParkingLot.query.filter_by(is_active=True).count()
    health_status['parking_lots'] = {
        'active_count': active_lots
    }
    
    return jsonify(health_status), 200

@admin_bp.route('/settings/dynamic-pricing', methods=['GET'])
@jwt_required()
def get_dynamic_pricing_rules():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    rules = {
        'occupancy_based': [
            {'min_occupancy': 0, 'max_occupancy': 0.3, 'multiplier': 0.8, 'description': '低峰折扣'},
            {'min_occupancy': 0.3, 'max_occupancy': 0.5, 'multiplier': 1.0, 'description': '正常价格'},
            {'min_occupancy': 0.5, 'max_occupancy': 0.7, 'multiplier': 1.2, 'description': '紧张加价'},
            {'min_occupancy': 0.7, 'max_occupancy': 0.85, 'multiplier': 1.5, 'description': '高峰加价'},
            {'min_occupancy': 0.85, 'max_occupancy': 1.0, 'multiplier': 2.0, 'description': '极高峰加价'}
        ],
        'time_based': {
            'peak_hours': {
                'morning': {'start': 7, 'end': 10, 'multiplier': 1.5},
                'evening': {'start': 17, 'end': 20, 'multiplier': 1.5}
            },
            'off_peak': {'start': 22, 'end': 6, 'multiplier': 0.8}
        },
        'weather_based': {
            'rain_multiplier': 1.2,
            'snow_multiplier': 1.5
        }
    }
    
    return jsonify(rules), 200
