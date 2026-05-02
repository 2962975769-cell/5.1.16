from flask import jsonify
from app.main import main_bp

@main_bp.route('/')
def index():
    return jsonify({
        'message': '智享停车API',
        'version': '1.0.0',
        'endpoints': {
            'auth': '/api/v1/auth',
            'parking_lots': '/api/v1/parking-lots',
            'predictions': '/api/v1/predictions',
            'admin': '/api/admin'
        }
    })

@main_bp.route('/health')
def health():
    return jsonify({
        'status': 'healthy',
        'message': 'Service is running normally'
    })
