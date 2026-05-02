from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import User, ParkingRecord, Reservation, Payment
from app.api.v1 import api_bp

@api_bp.route('/users/profile', methods=['GET'])
@jwt_required()
def get_user_profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    profile = user.to_dict()
    
    total_parkings = ParkingRecord.query.filter_by(user_id=user_id).count()
    total_spent = db.session.query(
        db.func.sum(Payment.amount)
    ).filter(
        Payment.user_id == user_id,
        Payment.status == 'completed'
    ).scalar() or 0
    
    active_parking = ParkingRecord.query.filter_by(
        user_id=user_id,
        status='active'
    ).first()
    
    profile['statistics'] = {
        'total_parkings': total_parkings,
        'total_spent': round(total_spent, 2),
        'has_active_parking': active_parking is not None,
        'active_parking': active_parking.to_dict() if active_parking else None
    }
    
    return jsonify(profile), 200

@api_bp.route('/users/profile', methods=['PUT'])
@jwt_required()
def update_user_profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    
    if 'phone' in data:
        existing = User.query.filter_by(phone=data['phone']).first()
        if existing and existing.id != user_id:
            return jsonify({'error': 'Phone number already registered'}), 400
        user.phone = data['phone']
    
    if 'username' in data:
        existing = User.query.filter_by(username=data['username']).first()
        if existing and existing.id != user_id:
            return jsonify({'error': 'Username already taken'}), 400
        user.username = data['username']
    
    if 'email' in data:
        existing = User.query.filter_by(email=data['email']).first()
        if existing and existing.id != user_id:
            return jsonify({'error': 'Email already registered'}), 400
        user.email = data['email']
    
    if 'current_password' in data and 'new_password' in data:
        if not user.check_password(data['current_password']):
            return jsonify({'error': 'Current password is incorrect'}), 400
        user.set_password(data['new_password'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'Profile updated successfully',
        'user': user.to_dict()
    }), 200

@api_bp.route('/users/statistics', methods=['GET'])
@jwt_required()
def get_user_statistics():
    user_id = get_jwt_identity()
    
    from datetime import datetime, timedelta
    from sqlalchemy import func
    
    total_parkings = ParkingRecord.query.filter_by(user_id=user_id).count()
    
    total_spent = db.session.query(
        func.sum(Payment.amount)
    ).filter(
        Payment.user_id == user_id,
        Payment.status == 'completed'
    ).scalar() or 0
    
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    
    recent_parkings = ParkingRecord.query.filter(
        ParkingRecord.user_id == user_id,
        ParkingRecord.entry_time >= thirty_days_ago
    ).count()
    
    recent_spent = db.session.query(
        func.sum(Payment.amount)
    ).filter(
        Payment.user_id == user_id,
        Payment.status == 'completed',
        Payment.payment_time >= thirty_days_ago
    ).scalar() or 0
    
    peak_hours = db.session.query(
        func.extract('hour', ParkingRecord.entry_time).label('hour'),
        func.count(ParkingRecord.id).label('count')
    ).filter(
        ParkingRecord.user_id == user_id
    ).group_by(
        func.extract('hour', ParkingRecord.entry_time)
    ).order_by(
        func.count(ParkingRecord.id).desc()
    ).limit(5).all()
    
    favorite_lots = db.session.query(
        ParkingRecord.parking_lot_id,
        func.count(ParkingRecord.id).label('count')
    ).filter(
        ParkingRecord.user_id == user_id
    ).group_by(
        ParkingRecord.parking_lot_id
    ).order_by(
        func.count(ParkingRecord.id).desc()
    ).limit(5).all()
    
    return jsonify({
        'all_time': {
            'total_parkings': total_parkings,
            'total_spent': round(total_spent, 2)
        },
        'last_30_days': {
            'parkings': recent_parkings,
            'spent': round(recent_spent, 2)
        },
        'peak_hours': [{'hour': int(hour), 'count': count} for hour, count in peak_hours],
        'favorite_parking_lots': [{'parking_lot_id': lot_id, 'count': count} for lot_id, count in favorite_lots]
    }), 200

@api_bp.route('/users/active-parking', methods=['GET'])
@jwt_required()
def get_active_parking():
    user_id = get_jwt_identity()
    
    active_record = ParkingRecord.query.filter_by(
        user_id=user_id,
        status='active'
    ).first()
    
    if not active_record:
        return jsonify({'has_active': False}), 200
    
    from datetime import datetime
    from app.models import ParkingLot
    
    lot = ParkingLot.query.get(active_record.parking_lot_id)
    
    current_duration = int((datetime.utcnow() - active_record.entry_time).total_seconds() / 60)
    
    from app.services.pricing import calculate_price
    estimated_cost = calculate_price(
        current_duration,
        lot.base_rate,
        lot.peak_multiplier
    )
    
    return jsonify({
        'has_active': True,
        'record': active_record.to_dict(),
        'parking_lot': lot.to_dict() if lot else None,
        'current_duration_minutes': current_duration,
        'estimated_cost': estimated_cost
    }), 200
