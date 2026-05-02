from datetime import datetime
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import uuid
from app import db
from app.models import Payment, ParkingRecord, Reservation, User
from app.api.v1 import api_bp

@api_bp.route('/payments', methods=['POST'])
@jwt_required()
def create_payment():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    parking_record_id = data.get('parking_record_id')
    reservation_id = data.get('reservation_id')
    payment_method = data.get('payment_method', 'wechat')
    
    amount = data.get('amount')
    
    if not amount and parking_record_id:
        record = ParkingRecord.query.get(parking_record_id)
        if record:
            amount = record.total_cost
    
    if not amount:
        return jsonify({'error': 'Payment amount is required'}), 400
    
    transaction_id = f'TXN' + uuid.uuid4().hex[:12].upper()
    
    payment = Payment(
        user_id=user_id,
        parking_record_id=parking_record_id,
        reservation_id=reservation_id,
        amount=float(amount),
        payment_method=payment_method,
        transaction_id=transaction_id,
        status='pending'
    )
    
    db.session.add(payment)
    db.session.commit()
    
    payment.status = 'completed'
    payment.payment_time = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'message': 'Payment processed successfully',
        'payment': payment.to_dict()
    }), 201

@api_bp.route('/payments/<int:payment_id>', methods=['GET'])
@jwt_required()
def get_payment(payment_id):
    user_id = get_jwt_identity()
    
    payment = Payment.query.get(payment_id)
    
    if not payment:
        return jsonify({'error': 'Payment not found'}), 404
    
    if payment.user_id != user_id:
        from app.models import User
        requesting_user = User.query.get(user_id)
        if not requesting_user or not requesting_user.is_admin:
            return jsonify({'error': 'Unauthorized'}), 403
    
    return jsonify(payment.to_dict()), 200

@api_bp.route('/payments/history', methods=['GET'])
@jwt_required()
def get_payment_history():
    user_id = get_jwt_identity()
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    status = request.args.get('status')
    
    query = Payment.query.filter_by(user_id=user_id)
    
    if status:
        query = query.filter_by(status=status)
    
    pagination = query.order_by(Payment.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'payments': [p.to_dict() for p in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@api_bp.route('/payments/unpaid', methods=['GET'])
@jwt_required()
def get_unpaid_payments():
    user_id = get_jwt_identity()
    
    unpaid_records = ParkingRecord.query.filter_by(
        user_id=user_id,
        status='completed'
    ).outerjoin(
        Payment, Payment.parking_record_id == ParkingRecord.id
    ).filter(
        Payment.id.is_(None) | (Payment.status != 'completed')
    ).all()
    
    unpaid_reservations = Reservation.query.filter_by(
        user_id=user_id,
        status='confirmed'
    ).outerjoin(
        Payment, Payment.reservation_id == Reservation.id
    ).filter(
        Payment.id.is_(None) | (Payment.status != 'completed')
    ).all()
    
    return jsonify({
        'unpaid_parking_records': [r.to_dict() for r in unpaid_records],
        'unpaid_reservations': [r.to_dict() for r in unpaid_reservations],
        'total_unpaid': len(unpaid_records) + len(unpaid_reservations)
    }), 200

@api_bp.route('/payments/process/<int:record_id>', methods=['POST'])
@jwt_required()
def process_record_payment(record_id):
    user_id = get_jwt_identity()
    data = request.get_json()
    
    payment_method = data.get('payment_method', 'wechat')
    
    record = ParkingRecord.query.get(record_id)
    
    if not record:
        reservation = Reservation.query.get(record_id)
        if reservation:
            return process_reservation_payment_internal(reservation, user_id, payment_method)
        return jsonify({'error': 'Record not found'}), 404
    
    if record.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    if record.status != 'completed':
        return jsonify({'error': 'Cannot pay for active parking record'}), 400
    
    existing_payment = Payment.query.filter_by(
        parking_record_id=record_id,
        status='completed'
    ).first()
    
    if existing_payment:
        return jsonify({
            'message': 'Payment already completed',
            'payment': existing_payment.to_dict()
        }), 200
    
    transaction_id = f'TXN' + uuid.uuid4().hex[:12].upper()
    
    payment = Payment(
        user_id=user_id,
        parking_record_id=record_id,
        amount=record.total_cost,
        payment_method=payment_method,
        transaction_id=transaction_id,
        status='completed',
        payment_time=datetime.utcnow()
    )
    
    db.session.add(payment)
    db.session.commit()
    
    return jsonify({
        'message': 'Payment processed successfully',
        'payment': payment.to_dict()
    }), 200

def process_reservation_payment_internal(reservation, user_id, payment_method):
    if reservation.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    existing_payment = Payment.query.filter_by(
        reservation_id=reservation.id,
        status='completed'
    ).first()
    
    if existing_payment:
        return jsonify({
            'message': 'Payment already completed',
            'payment': existing_payment.to_dict()
        }), 200
    
    transaction_id = f'TXN' + uuid.uuid4().hex[:12].upper()
    
    payment = Payment(
        user_id=user_id,
        reservation_id=reservation.id,
        amount=reservation.estimated_cost,
        payment_method=payment_method,
        transaction_id=transaction_id,
        status='completed',
        payment_time=datetime.utcnow()
    )
    
    db.session.add(payment)
    db.session.commit()
    
    return jsonify({
        'message': 'Payment processed successfully',
        'payment': payment.to_dict()
    }), 200
