from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import User, ParkingRecord, Payment, Reservation
from app.api.admin import admin_bp

def require_admin():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    return user and user.is_admin

@admin_bp.route('/users', methods=['GET'])
@jwt_required()
def get_all_users():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    search = request.args.get('search', '')
    is_admin = request.args.get('is_admin', type=bool)
    
    query = User.query
    
    if search:
        query = query.filter(
            db.or_(
                User.username.ilike(f'%{search}%'),
                User.email.ilike(f'%{search}%'),
                User.phone.ilike(f'%{search}%')
            )
        )
    
    if is_admin is not None:
        query = query.filter_by(is_admin=is_admin)
    
    pagination = query.order_by(User.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    users_data = []
    for user in pagination.items:
        user_dict = user.to_dict()
        user_dict['total_parkings'] = ParkingRecord.query.filter_by(user_id=user.id).count()
        user_dict['total_spent'] = db.session.query(
            db.func.sum(Payment.amount)
        ).filter(
            Payment.user_id == user.id,
            Payment.status == 'completed'
        ).scalar() or 0
        users_data.append(user_dict)
    
    return jsonify({
        'users': users_data,
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@admin_bp.route('/users/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user_detail(user_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    user_dict = user.to_dict()
    
    total_parkings = ParkingRecord.query.filter_by(user_id=user_id).count()
    total_spent = db.session.query(
        db.func.sum(Payment.amount)
    ).filter(
        Payment.user_id == user_id,
        Payment.status == 'completed'
    ).scalar() or 0
    
    active_parking = ParkingRecord.query.filter_by(
        user_id=user_id, status='active'
    ).first()
    
    recent_parkings = ParkingRecord.query.filter_by(
        user_id=user_id
    ).order_by(ParkingRecord.entry_time.desc()).limit(10).all()
    
    user_dict['statistics'] = {
        'total_parkings': total_parkings,
        'total_spent': round(total_spent, 2),
        'has_active_parking': active_parking is not None
    }
    
    user_dict['recent_parkings'] = [p.to_dict() for p in recent_parkings]
    
    return jsonify(user_dict), 200

@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    
    if 'is_admin' in data:
        user.is_admin = data['is_admin']
    
    if 'phone' in data:
        user.phone = data['phone']
    
    if 'password' in data:
        user.set_password(data['password'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'User updated successfully',
        'user': user.to_dict()
    }), 200

@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
def delete_user(user_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    active_records = ParkingRecord.query.filter_by(
        user_id=user_id, status='active'
    ).count()
    
    if active_records > 0:
        return jsonify({'error': 'Cannot delete user with active parking records'}), 400
    
    db.session.delete(user)
    db.session.commit()
    
    return jsonify({'message': 'User deleted successfully'}), 200

@admin_bp.route('/users/<int:user_id>/parkings', methods=['GET'])
@jwt_required()
def get_user_parkings(user_id):
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    
    query = ParkingRecord.query.filter_by(user_id=user_id)
    
    if status:
        query = query.filter_by(status=status)
    
    pagination = query.order_by(ParkingRecord.entry_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'parking_records': [p.to_dict() for p in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@admin_bp.route('/dashboard/users-stats', methods=['GET'])
@jwt_required()
def get_users_stats():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    from datetime import datetime, timedelta
    from sqlalchemy import func
    
    total_users = User.query.count()
    
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())
    today_users = User.query.filter(User.created_at >= today_start).count()
    
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    monthly_users = User.query.filter(User.created_at >= thirty_days_ago).count()
    
    active_users_7days = db.session.query(
        func.count(func.distinct(ParkingRecord.user_id))
    ).filter(
        ParkingRecord.entry_time >= (datetime.utcnow() - timedelta(days=7))
    ).scalar() or 0
    
    admin_users = User.query.filter_by(is_admin=True).count()
    
    return jsonify({
        'total_users': total_users,
        'today_new_users': today_users,
        'last_30_days_new_users': monthly_users,
        'active_users_last_7_days': active_users_7days,
        'admin_users': admin_users
    }), 200
