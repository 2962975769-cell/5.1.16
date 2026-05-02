from flask import Blueprint

api_bp = Blueprint('api_v1', __name__)

from app.api.v1 import auth, parking, predictions, payments, users, map_services
