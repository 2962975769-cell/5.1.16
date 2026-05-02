from datetime import datetime, timedelta
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import (
    User, ParkingLot, ParkingSpot, ParkingRecord, Reservation, Payment
)
from app.api.admin import admin_bp

def require_admin():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    return user and user.is_admin

@admin_bp.route('/parking-lots', methods=['GET'])
@jwt_required()
def get_all_parking_lots():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    is_active = request.args.get('is_active', type=bool)
    search = request.args.get('search', '')
    
    query = ParkingLot.query
    
    if search:
        query = query.filter(
            db.or_(
                ParkingLot.name.ilike(f'%{search}%'),
                ParkingLot.address.ilike(f'%{search}%')
            )
        )
    
    if is_active is not None:
        query = query.filter_by(is_active=is_active)
    
    pagination = query.order_by(ParkingLot.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    lots_data = []
    for lot in pagination.items:
        lot_dict = lot.to_dict()
        lot_dict['occupied_spots'] = ParkingSpot.query.filter_by(
            parking_lot_id=lot.id, is_occupied=True
        ).count()
        lot_dict['reserved_spots'] = ParkingSpot.query.filter_by(
            parking_lot_id=lot.id, is_reserved=True
        ).count()
        lots_data.append(lot_dict)
    
    return jsonify({
        'parking_lots': lots_data,
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@admin_bp.route('/parking-lots', methods=['POST'])
@jwt_required()
def create_parking_lot():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    data = request.get_json()
    
    required_fields = ['name', 'address', 'latitude', 'longitude', 'total_spots']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    lot = ParkingLot(
        name=data['name'],
        address=data['address'],
        latitude=float(data['latitude']),
        longitude=float(data['longitude']),
        total_spots=int(data['total_spots']),
        available_spots=int(data['total_spots']),
        base_rate=float(data.get('base_rate', 5.0)),
        peak_multiplier=float(data.get('peak_multiplier', 1.5)),
        is_active=data.get('is_active', True),
        description=data.get('description')
    )
    
    db.session.add(lot)
    db.session.commit()
    
    for i in range(1, lot.total_spots + 1):
        spot = ParkingSpot(
            parking_lot_id=lot.id,
            spot_number=f'SP-{i:03d}',
            spot_type='standard' if i <= lot.total_spots * 0.9 else 'disabled',
            is_available=True,
            is_occupied=False,
            is_reserved=False
        )
        db.session.add(spot)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Parking lot created successfully',
        'parking_lot': lot.to_dict()
    }), 201

@admin_bp.route('/parking-lots/<int:lot_id>', methods=['GET'])
@jwt_required()
def get_parking_lot_detail(lot_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    lot_dict = lot.to_dict()
    
    total_spots = ParkingSpot.query.filter_by(parking_lot_id=lot_id).count()
    occupied = ParkingSpot.query.filter_by(parking_lot_id=lot_id, is_occupied=True).count()
    reserved = ParkingSpot.query.filter_by(parking_lot_id=lot_id, is_reserved=True).count()
    available = total_spots - occupied - reserved
    
    lot_dict['spots_stats'] = {
        'total': total_spots,
        'occupied': occupied,
        'reserved': reserved,
        'available': available,
        'occupancy_rate': round(occupied / total_spots, 4) if total_spots > 0 else 0
    }
    
    from sqlalchemy import func
    
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())
    
    today_parkings = ParkingRecord.query.filter(
        ParkingRecord.parking_lot_id == lot_id,
        ParkingRecord.entry_time >= today_start
    ).count()
    
    today_revenue = db.session.query(
        func.sum(Payment.amount)
    ).join(
        ParkingRecord, Payment.parking_record_id == ParkingRecord.id
    ).filter(
        ParkingRecord.parking_lot_id == lot_id,
        Payment.status == 'completed',
        Payment.payment_time >= today_start
    ).scalar() or 0
    
    lot_dict['today_stats'] = {
        'parkings': today_parkings,
        'revenue': round(today_revenue, 2)
    }
    
    return jsonify(lot_dict), 200

@admin_bp.route('/parking-lots/<int:lot_id>', methods=['PUT'])
@jwt_required()
def update_parking_lot(lot_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    data = request.get_json()
    
    if 'name' in data:
        lot.name = data['name']
    if 'address' in data:
        lot.address = data['address']
    if 'latitude' in data:
        lot.latitude = float(data['latitude'])
    if 'longitude' in data:
        lot.longitude = float(data['longitude'])
    if 'base_rate' in data:
        lot.base_rate = float(data['base_rate'])
    if 'peak_multiplier' in data:
        lot.peak_multiplier = float(data['peak_multiplier'])
    if 'is_active' in data:
        lot.is_active = data['is_active']
    if 'description' in data:
        lot.description = data['description']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Parking lot updated successfully',
        'parking_lot': lot.to_dict()
    }), 200

@admin_bp.route('/parking-lots/<int:lot_id>', methods=['DELETE'])
@jwt_required()
def delete_parking_lot(lot_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    active_records = ParkingRecord.query.filter_by(
        parking_lot_id=lot_id, status='active'
    ).count()
    
    if active_records > 0:
        return jsonify({'error': 'Cannot delete parking lot with active parking records'}), 400
    
    active_reservations = Reservation.query.filter_by(
        parking_lot_id=lot_id, status='confirmed'
    ).count()
    
    if active_reservations > 0:
        return jsonify({'error': 'Cannot delete parking lot with active reservations'}), 400
    
    db.session.delete(lot)
    db.session.commit()
    
    return jsonify({'message': 'Parking lot deleted successfully'}), 200

@admin_bp.route('/parking-lots/<int:lot_id>/spots', methods=['GET'])
@jwt_required()
def get_parking_lot_spots(lot_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 50, type=int)
    status = request.args.get('status')
    spot_type = request.args.get('type')
    
    query = ParkingSpot.query.filter_by(parking_lot_id=lot_id)
    
    if status:
        if status == 'occupied':
            query = query.filter_by(is_occupied=True)
        elif status == 'reserved':
            query = query.filter_by(is_reserved=True)
        elif status == 'available':
            query = query.filter_by(is_available=True, is_occupied=False, is_reserved=False)
    
    if spot_type:
        query = query.filter_by(spot_type=spot_type)
    
    pagination = query.order_by(ParkingSpot.spot_number).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'spots': [s.to_dict() for s in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@admin_bp.route('/spots/<int:spot_id>', methods=['PUT'])
@jwt_required()
def update_parking_spot(spot_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    spot = ParkingSpot.query.get(spot_id)
    
    if not spot:
        return jsonify({'error': 'Parking spot not found'}), 404
    
    data = request.get_json()
    
    if 'spot_number' in data:
        spot.spot_number = data['spot_number']
    if 'spot_type' in data:
        spot.spot_type = data['spot_type']
    if 'is_available' in data:
        spot.is_available = data['is_available']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Parking spot updated successfully',
        'spot': spot.to_dict()
    }), 200

@admin_bp.route('/parking-records', methods=['GET'])
@jwt_required()
def get_all_parking_records():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    parking_lot_id = request.args.get('parking_lot_id', type=int)
    user_id = request.args.get('user_id', type=int)
    
    query = ParkingRecord.query
    
    if status:
        query = query.filter_by(status=status)
    if parking_lot_id:
        query = query.filter_by(parking_lot_id=parking_lot_id)
    if user_id:
        query = query.filter_by(user_id=user_id)
    
    pagination = query.order_by(ParkingRecord.entry_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'records': [r.to_dict() for r in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@admin_bp.route('/reservations', methods=['GET'])
@jwt_required()
def get_all_reservations():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    
    query = Reservation.query
    
    if status:
        query = query.filter_by(status=status)
    
    pagination = query.order_by(Reservation.reservation_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'reservations': [r.to_dict() for r in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200
