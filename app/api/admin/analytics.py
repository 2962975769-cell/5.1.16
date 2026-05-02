from datetime import datetime, timedelta
from flask import jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func, and_
from app import db
from app.models import (
    User, ParkingLot, ParkingRecord, Reservation, Payment, ParkingPrediction,
    WeatherData, TrafficData
)
from app.api.admin import admin_bp

def require_admin():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    return user and user.is_admin

@admin_bp.route('/dashboard/overview', methods=['GET'])
@jwt_required()
def get_dashboard_overview():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    total_users = User.query.count()
    today_new_users = User.query.filter(User.created_at >= today_start).count()
    
    active_parkings = ParkingRecord.query.filter_by(status='active').count()
    
    total_spots = db.session.query(func.sum(ParkingLot.total_spots)).scalar() or 0
    occupied_spots = db.session.query(
        func.count(ParkingSpot.id)
    ).filter_by(is_occupied=True).scalar() or 0
    
    today_revenue = db.session.query(
        func.sum(Payment.amount)
    ).filter(
        Payment.status == 'completed',
        Payment.payment_time >= today_start
    ).scalar() or 0
    
    week_revenue = db.session.query(
        func.sum(Payment.amount)
    ).filter(
        Payment.status == 'completed',
        Payment.payment_time >= week_ago
    ).scalar() or 0
    
    month_revenue = db.session.query(
        func.sum(Payment.amount)
    ).filter(
        Payment.status == 'completed',
        Payment.payment_time >= month_ago
    ).scalar() or 0
    
    active_lots = ParkingLot.query.filter_by(is_active=True).count()
    
    return jsonify({
        'users': {
            'total': total_users,
            'today_new': today_new_users
        },
        'parking': {
            'active': active_parkings,
            'total_spots': total_spots,
            'occupied_spots': occupied_spots,
            'occupancy_rate': round(occupied_spots / total_spots, 4) if total_spots > 0 else 0
        },
        'revenue': {
            'today': round(today_revenue, 2),
            'last_7_days': round(week_revenue, 2),
            'last_30_days': round(month_revenue, 2)
        },
        'parking_lots': {
            'active': active_lots
        }
    }), 200

@admin_bp.route('/dashboard/revenue-trend', methods=['GET'])
@jwt_required()
def get_revenue_trend():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    days = request.args.get('days', 7, type=int)
    
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days - 1)
    
    revenue_data = []
    
    current = start_date
    while current <= end_date:
        day_start = datetime.combine(current, datetime.min.time())
        day_end = datetime.combine(current + timedelta(days=1), datetime.min.time())
        
        day_revenue = db.session.query(
            func.sum(Payment.amount)
        ).filter(
            Payment.status == 'completed',
            Payment.payment_time >= day_start,
            Payment.payment_time < day_end
        ).scalar() or 0
        
        revenue_data.append({
            'date': current.isoformat(),
            'revenue': round(day_revenue, 2)
        })
        
        current += timedelta(days=1)
    
    return jsonify({
        'revenue_trend': revenue_data,
        'days': days
    }), 200

@admin_bp.route('/dashboard/parking-trend', methods=['GET'])
@jwt_required()
def get_parking_trend():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    days = request.args.get('days', 7, type=int)
    
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days - 1)
    
    parking_data = []
    
    current = start_date
    while current <= end_date:
        day_start = datetime.combine(current, datetime.min.time())
        day_end = datetime.combine(current + timedelta(days=1), datetime.min.time())
        
        day_parkings = ParkingRecord.query.filter(
            ParkingRecord.entry_time >= day_start,
            ParkingRecord.entry_time < day_end
        ).count()
        
        parking_data.append({
            'date': current.isoformat(),
            'count': day_parkings
        })
        
        current += timedelta(days=1)
    
    return jsonify({
        'parking_trend': parking_data,
        'days': days
    }), 200

@admin_bp.route('/dashboard/hourly-pattern', methods=['GET'])
@jwt_required()
def get_hourly_pattern():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    days = request.args.get('days', 7, type=int)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    hourly_data = db.session.query(
        func.extract('hour', ParkingRecord.entry_time).label('hour'),
        func.count(ParkingRecord.id).label('count')
    ).filter(
        ParkingRecord.entry_time >= start_date
    ).group_by(
        func.extract('hour', ParkingRecord.entry_time)
    ).order_by(
        func.extract('hour', ParkingRecord.entry_time)
    ).all()
    
    result = []
    for hour, count in hourly_data:
        result.append({
            'hour': int(hour),
            'count': count,
            'is_peak': (7 <= int(hour) < 10) or (17 <= int(hour) < 20)
        })
    
    return jsonify({
        'hourly_pattern': result,
        'days_analyzed': days
    }), 200

@admin_bp.route('/dashboard/lot-performance', methods=['GET'])
@jwt_required()
def get_lot_performance():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    days = request.args.get('days', 7, type=int)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    lots = ParkingLot.query.filter_by(is_active=True).all()
    
    lot_performance = []
    
    for lot in lots:
        parking_count = ParkingRecord.query.filter(
            ParkingRecord.parking_lot_id == lot.id,
            ParkingRecord.entry_time >= start_date
        ).count()
        
        revenue = db.session.query(
            func.sum(Payment.amount)
        ).join(
            ParkingRecord, Payment.parking_record_id == ParkingRecord.id
        ).filter(
            ParkingRecord.parking_lot_id == lot.id,
            Payment.status == 'completed',
            Payment.payment_time >= start_date
        ).scalar() or 0
        
        occupied_spots = ParkingSpot.query.filter_by(
            parking_lot_id=lot.id,
            is_occupied=True
        ).count()
        
        occupancy_rate = occupied_spots / lot.total_spots if lot.total_spots > 0 else 0
        
        lot_performance.append({
            'parking_lot_id': lot.id,
            'name': lot.name,
            'total_spots': lot.total_spots,
            'occupied_spots': occupied_spots,
            'occupancy_rate': round(occupancy_rate, 4),
            'parking_count': parking_count,
            'revenue': round(revenue, 2),
            'avg_revenue_per_parking': round(revenue / parking_count, 2) if parking_count > 0 else 0
        })
    
    return jsonify({
        'lot_performance': lot_performance,
        'days_analyzed': days
    }), 200

@admin_bp.route('/dashboard/prediction-accuracy', methods=['GET'])
@jwt_required()
def get_prediction_accuracy():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    days = request.args.get('days', 7, type=int)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    predictions = ParkingPrediction.query.filter(
        ParkingPrediction.prediction_time >= start_date,
        ParkingPrediction.prediction_time <= end_date
    ).order_by(ParkingPrediction.prediction_time.desc()).limit(100).all()
    
    accuracy_data = []
    for pred in predictions:
        actual_occupancy = None
        
        actual_records = ParkingRecord.query.filter(
            ParkingRecord.parking_lot_id == pred.parking_lot_id,
            ParkingRecord.entry_time >= pred.target_time - timedelta(minutes=15),
            ParkingRecord.entry_time <= pred.target_time + timedelta(minutes=15)
        ).count()
        
        lot = ParkingLot.query.get(pred.parking_lot_id)
        if lot and lot.total_spots > 0:
            actual_occupancy = actual_records / lot.total_spots
        
        accuracy_data.append({
            'prediction_id': pred.id,
            'parking_lot_id': pred.parking_lot_id,
            'target_time': pred.target_time.isoformat(),
            'predicted_occupancy': pred.predicted_occupancy_rate,
            'actual_occupancy': actual_occupancy,
            'error': abs(pred.predicted_occupancy_rate - actual_occupancy) if actual_occupancy is not None else None,
            'confidence': pred.confidence
        })
    
    return jsonify({
        'predictions': accuracy_data,
        'days_analyzed': days
    }), 200

@admin_bp.route('/reports/generate', methods=['POST'])
@jwt_required()
def generate_report():
    if not require_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    data = request.get_json()
    report_type = data.get('type', 'daily')
    start_date_str = data.get('start_date')
    end_date_str = data.get('end_date')
    
    try:
        if start_date_str:
            start_date = datetime.fromisoformat(start_date_str.replace('Z', '+00:00'))
        else:
            if report_type == 'daily':
                start_date = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
            elif report_type == 'weekly':
                start_date = datetime.utcnow() - timedelta(days=7)
            else:
                start_date = datetime.utcnow() - timedelta(days=30)
        
        if end_date_str:
            end_date = datetime.fromisoformat(end_date_str.replace('Z', '+00:00'))
        else:
            end_date = datetime.utcnow()
    except:
        return jsonify({'error': 'Invalid date format'}), 400
    
    total_parkings = ParkingRecord.query.filter(
        ParkingRecord.entry_time >= start_date,
        ParkingRecord.entry_time <= end_date
    ).count()
    
    total_revenue = db.session.query(
        func.sum(Payment.amount)
    ).filter(
        Payment.status == 'completed',
        Payment.payment_time >= start_date,
        Payment.payment_time <= end_date
    ).scalar() or 0
    
    active_users = db.session.query(
        func.count(func.distinct(ParkingRecord.user_id))
    ).filter(
        ParkingRecord.entry_time >= start_date,
        ParkingRecord.entry_time <= end_date
    ).scalar() or 0
    
    new_users = User.query.filter(
        User.created_at >= start_date,
        User.created_at <= end_date
    ).count()
    
    lot_stats = []
    lots = ParkingLot.query.filter_by(is_active=True).all()
    
    for lot in lots:
        lot_parkings = ParkingRecord.query.filter(
            ParkingRecord.parking_lot_id == lot.id,
            ParkingRecord.entry_time >= start_date,
            ParkingRecord.entry_time <= end_date
        ).count()
        
        lot_revenue = db.session.query(
            func.sum(Payment.amount)
        ).join(
            ParkingRecord, Payment.parking_record_id == ParkingRecord.id
        ).filter(
            ParkingRecord.parking_lot_id == lot.id,
            Payment.status == 'completed',
            Payment.payment_time >= start_date,
            Payment.payment_time <= end_date
        ).scalar() or 0
        
        lot_stats.append({
            'parking_lot_id': lot.id,
            'name': lot.name,
            'parking_count': lot_parkings,
            'revenue': round(lot_revenue, 2)
        })
    
    report = {
        'report_type': report_type,
        'period': {
            'start': start_date.isoformat(),
            'end': end_date.isoformat()
        },
        'generated_at': datetime.utcnow().isoformat(),
        'summary': {
            'total_parkings': total_parkings,
            'total_revenue': round(total_revenue, 2),
            'active_users': active_users,
            'new_users': new_users,
            'avg_revenue_per_parking': round(total_revenue / total_parkings, 2) if total_parkings > 0 else 0
        },
        'parking_lot_stats': lot_stats
    }
    
    return jsonify(report), 200
