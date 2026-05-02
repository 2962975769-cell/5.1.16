from flask import request, jsonify
from flask_jwt_extended import jwt_required
from app import cache
from app.api.v1 import api_bp
from app.services.amap_service import amap_service

@api_bp.route('/map/geocode', methods=['GET'])
@cache.cached(timeout=3600, query_string=True)
def geocode():
    address = request.args.get('address')
    city = request.args.get('city')
    
    if not address:
        return jsonify({'error': 'Address is required'}), 400
    
    result = amap_service.geocode(address, city)
    
    return jsonify(result), 200

@api_bp.route('/map/reverse-geocode', methods=['GET'])
@cache.cached(timeout=3600, query_string=True)
def reverse_geocode():
    longitude = request.args.get('longitude', type=float)
    latitude = request.args.get('latitude', type=float)
    
    if longitude is None or latitude is None:
        return jsonify({'error': 'Longitude and latitude are required'}), 400
    
    result = amap_service.reverse_geocode(longitude, latitude)
    
    return jsonify(result), 200

@api_bp.route('/map/direction', methods=['GET'])
@cache.cached(timeout=300, query_string=True)
def get_direction():
    origin_longitude = request.args.get('origin_lng', type=float)
    origin_latitude = request.args.get('origin_lat', type=float)
    dest_longitude = request.args.get('dest_lng', type=float)
    dest_latitude = request.args.get('dest_lat', type=float)
    strategy = request.args.get('strategy', 0, type=int)
    
    if (origin_longitude is None or origin_latitude is None or
        dest_longitude is None or dest_latitude is None):
        return jsonify({'error': 'Origin and destination coordinates are required'}), 400
    
    result = amap_service.get_direction(
        origin_longitude, origin_latitude,
        dest_longitude, dest_latitude,
        strategy
    )
    
    return jsonify(result), 200

@api_bp.route('/map/traffic', methods=['GET'])
@cache.cached(timeout=60, query_string=True)
def get_traffic():
    longitude = request.args.get('longitude', type=float)
    latitude = request.args.get('latitude', type=float)
    radius = request.args.get('radius', 3000, type=int)
    
    if longitude is None or latitude is None:
        return jsonify({'error': 'Longitude and latitude are required'}), 400
    
    result = amap_service.get_traffic_status(longitude, latitude, radius)
    
    return jsonify(result), 200

@api_bp.route('/map/navigation/<int:lot_id>', methods=['GET'])
@jwt_required(optional=True)
def get_navigation_to_lot(lot_id):
    from app.models import ParkingLot
    
    lot = ParkingLot.query.get(lot_id)
    
    if not lot:
        return jsonify({'error': 'Parking lot not found'}), 404
    
    user_longitude = request.args.get('user_lng', type=float)
    user_latitude = request.args.get('user_lat', type=float)
    
    if user_longitude is None or user_latitude is None:
        return jsonify({
            'parking_lot': lot.to_dict(),
            'navigation_url': f'amapuri://route/plan/?sid=&did=&dlat={lot.latitude}&dlon={lot.longitude}&dname={lot.name}&dev=0&t=0',
            'message': 'No user location provided, returning navigation link'
        }), 200
    
    direction = amap_service.get_direction(
        user_longitude, user_latitude,
        lot.longitude, lot.latitude
    )
    
    return jsonify({
        'parking_lot': lot.to_dict(),
        'direction': direction,
        'navigation_url': f'amapuri://route/plan/?sid=&did=&slat={user_latitude}&slon={user_longitude}&dlat={lot.latitude}&dlon={lot.longitude}&sname=当前位置&dname={lot.name}&dev=0&t=0'
    }), 200

@api_bp.route('/map/config', methods=['GET'])
def get_map_config():
    return jsonify({
        'map_type': 'amap',
        'api_available': True,
        'default_center': {
            'longitude': 116.4074,
            'latitude': 39.9042
        },
        'zoom': 13
    }), 200
