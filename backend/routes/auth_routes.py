
from flask import Blueprint

from controllers.auth_controller import (
    login,
    register,
    update_user
)

auth_bp = Blueprint("auth", __name__)

# Login
auth_bp.add_url_rule(
    "/login",
    view_func=login,
    methods=["POST"]
)

# Register
auth_bp.add_url_rule(
    "/register",
    view_func=register,
    methods=["POST"]
)

# Update logged-in user's email and password
auth_bp.add_url_rule(
    "/update",
    view_func=update_user,
    methods=["PUT"]
)
