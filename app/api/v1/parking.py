from datetime import datetime, timedelta
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db, cache
from app.models import (
    ParkingLot, ParkingSpot, ParkingRecord, Reservation, Payment, User
)
from app.api.v1 import api_bp

@api_bp.route('/parking-lots', methods=['GET'])
@cache.cached(timeout=60, query_string=True)
def get_parking_lots():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    latitude = request.args.get('lat', type=float)
    longitude = request.args.get('lng', type=float)
    radius = request.args.get('radius', 5.0, type=float)
    
    query = ParkingLot.query.filter_by(is_active=True)
    
    if latitude and longitude:
        from sqlalchemy import func
        query = query.filter(
            func.abs(ParkingLot.latitude - latitude) < radius * 0.01,
            func.abs(ParkingLot.longitude - longitude) < radius * 0.01
        )
    
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'parking_lots': [lot.to_dict() for lot in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@api_bp.route('/parking-lots/<int:lot_id>', methods=['GET'])
@cache.cached(timeout=30)
def get_parking_lot(lot_id):
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    result = lot.to_dict()
    
    available_spots = ParkingSpot.query.filter_by(
        parking_lot_id=lot_id,
        is_available=True,
        is_occupied=False
    ).count()
    
    result['real_time_available'] = available_spots
    
    return jsonify(result), 200

@api_bp.route('/parking-lots/<int:lot_id>/spots', methods=['GET'])
@jwt_required(optional=True)
def get_parking_spots(lot_id):
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    spot_type = request.args.get('type', 'all')
    available_only = request.args.get('available', 'false').lower() == 'true'
    
    query = ParkingSpot.query.filter_by(parking_lot_id=lot_id)
    
    if spot_type != 'all':
        query = query.filter_by(spot_type=spot_type)
    
    if available_only:
        query = query.filter_by(is_available=True, is_occupied=False)
    
    spots = query.all()
    
    return jsonify({
        'parking_lot_id': lot_id,
        'spots': [spot.to_dict() for spot in spots],
        'total': len(spots)
    }), 200

@api_bp.route('/parking/enter', methods=['POST'])
@jwt_required()
def enter_parking():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    lot_id = data.get('parking_lot_id')
    spot_id = data.get('spot_id')
    
    lot = ParkingLot.query.get(lot_id)
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    if spot_id:
        spot = ParkingSpot.query.get(spot_id)
        if not spot or not spot.is_available or spot.is_occupied:
            return jsonify({'error': 'Spot not available'}), 400
    else:
        spot = ParkingSpot.query.filter_by(
            parking_lot_id=lot_id,
            is_available=True,
            is_occupied=False
        ).first()
        if not spot:
            return jsonify({'error': 'No available spots'}), 400
    
    record = ParkingRecord(
        user_id=user_id,
        parking_lot_id=lot_id,
        spot_id=spot.id,
        status='active'
    )
    
    spot.is_occupied = True
    lot.available_spots -= 1
    
    db.session.add(record)
    db.session.commit()
    
    return jsonify({
        'message': 'Parking entry recorded',
        'record': record.to_dict()
    }), 201

@api_bp.route('/parking/exit/<int:record_id>', methods=['POST'])
@jwt_required()
def exit_parking(record_id):
    user_id = get_jwt_identity()
    data = request.get_json()
    
    record = ParkingRecord.query.get(record_id)
    
    if not record:
        return jsonify({'error': 'Parking record not found'}), 404
    
    if record.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    if record.status != 'active':
        return jsonify({'error': 'Parking record is not active'}), 400
    
    exit_time = datetime.utcnow()
    entry_time = record.entry_time
    
    duration = int((exit_time - entry_time).total_seconds() / 60)
    
    from app.services.pricing import calculate_price
    base_rate = record.parking_lot.base_rate
    peak_multiplier = record.parking_lot.peak_multiplier
    total_cost = calculate_price(duration, base_rate, peak_multiplier, exit_time)
    
    record.exit_time = exit_time
    record.duration = duration
    record.total_cost = total_cost
    record.status = 'completed'
    
    spot = ParkingSpot.query.get(record.spot_id)
    if spot:
        spot.is_occupied = False
        spot.is_reserved = False
    
    lot = ParkingLot.query.get(record.parking_lot_id)
    if lot:
        lot.available_spots += 1
    
    db.session.commit()
    
    return jsonify({
        'message': 'Parking exit recorded',
        'record': record.to_dict()
    }), 200

@api_bp.route('/reservations', methods=['POST'])
@jwt_required()
def create_reservation():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    lot_id = data.get('parking_lot_id')
    spot_id = data.get('spot_id')
    start_time_str = data.get('start_time')
    end_time_str = data.get('end_time')
    
    try:
        start_time = datetime.fromisoformat(start_time_str.replace('Z', '+00:00'))
        end_time = datetime.fromisoformat(end_time_str.replace('Z', '+00:00'))
    except:
        return jsonify({'error': 'Invalid datetime format'}), 400
    
    if start_time >= end_time:
        return jsonify({'error': 'End time must be after start time'}), 400
    
    lot = ParkingLot.query.get(lot_id)
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    if spot_id:
        spot = ParkingSpot.query.get(spot_id)
        if not spot or spot.is_reserved or spot.is_occupied:
            return jsonify({'error': 'Spot not available for reservation'}), 400
    else:
        spot = ParkingSpot.query.filter_by(
            parking_lot_id=lot_id,
            is_available=True,
            is_reserved=False,
            is_occupied=False
        ).first()
        if not spot:
            return jsonify({'error': 'No available spots for reservation'}), 400
    
    duration_minutes = int((end_time - start_time).total_seconds() / 60)
    
    from app.services.pricing import calculate_price
    estimated_cost = calculate_price(duration_minutes, lot.base_rate, lot.peak_multiplier, start_time)
    
    reservation = Reservation(
        user_id=user_id,
        parking_lot_id=lot_id,
        spot_id=spot.id,
        start_time=start_time,
        end_time=end_time,
        estimated_cost=estimated_cost,
        status='confirmed'
    )
    
    spot.is_reserved = True
    
    db.session.add(reservation)
    db.session.commit()
    
    return jsonify({
        'message': 'Reservation created successfully',
        'reservation': reservation.to_dict()
    }), 201

@api_bp.route('/reservations', methods=['GET'])
@jwt_required()
def get_my_reservations():
    user_id = get_jwt_identity()
    status = request.args.get('status')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    
    query = Reservation.query.filter_by(user_id=user_id)
    
    if status:
        query = query.filter_by(status=status)
    
    pagination = query.order_by(Reservation.reservation_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'reservations': [res.to_dict() for res in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@api_bp.route('/reservations/<int:res_id>', methods=['DELETE'])
@jwt_required()
def cancel_reservation(res_id):
    user_id = get_jwt_identity()
    
    reservation = Reservation.query.get(res_id)
    
    if not reservation:
        return jsonify({'error': 'Reservation not found'}), 404
    
    if reservation.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    if reservation.status != 'confirmed':
        return jsonify({'error': 'Cannot cancel this reservation'}), 400
    
    spot = ParkingSpot.query.get(reservation.spot_id)
    if spot:
        spot.is_reserved = False
    
    reservation.status = 'cancelled'
    db.session.commit()
    
    return jsonify({'message': 'Reservation cancelled successfully'}), 200

@api_bp.route('/parking/history', methods=['GET'])
@jwt_required()
def get_parking_history():
    user_id = get_jwt_identity()
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    
    pagination = ParkingRecord.query.filter_by(user_id=user_id).order_by(
        ParkingRecord.entry_time.desc()
    ).paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'records': [rec.to_dict() for rec in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200
