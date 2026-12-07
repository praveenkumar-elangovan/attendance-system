from flask import Blueprint
from flask_jwt_extended import jwt_required
from utils.decorators import role_required
from controllers import staff_controller as c

staff_bp = Blueprint("staff", __name__)

staff_bp.add_url_rule("", view_func=jwt_required()(c.get_all_staff), methods=["GET"], endpoint="get_all_staff")
staff_bp.add_url_rule("", view_func=role_required("staff")(c.create_staff), methods=["POST"], endpoint="create_staff")
staff_bp.add_url_rule("/<int:staff_id>", view_func=role_required("staff")(c.update_staff), methods=["PUT"], endpoint="update_staff")
staff_bp.add_url_rule("/<int:staff_id>", view_func=role_required("staff")(c.delete_staff), methods=["DELETE"], endpoint="delete_staff")
