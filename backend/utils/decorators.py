from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt


def role_required(role):
    def wrapper(fn):
        @wraps(fn)
        def decorated(*args, **kwargs):
            verify_jwt_in_request()
            if get_jwt().get("role") != role:
                return jsonify(message="Access denied"), 403
            return fn(*args, **kwargs)
        return decorated
    return wrapper
