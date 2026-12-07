from flask import Blueprint
from flask_jwt_extended import jwt_required
from utils.decorators import role_required
from controllers import attendance_controller as c

attendance_bp = Blueprint("attendance", __name__)

attendance_bp.add_url_rule("", view_func=jwt_required()(c.get_attendance_by_date), methods=["GET"], endpoint="get_attendance")
attendance_bp.add_url_rule("/range", view_func=jwt_required()(c.get_attendance_range), methods=["GET"], endpoint="get_attendance_range")
attendance_bp.add_url_rule("/summary", view_func=jwt_required()(c.get_daily_summary), methods=["GET"], endpoint="get_daily_summary")
attendance_bp.add_url_rule("/month", view_func=jwt_required()(c.get_monthly_summary), methods=["GET"], endpoint="get_monthly_summary")
attendance_bp.add_url_rule("", view_func=role_required("staff")(c.mark_attendance), methods=["POST"], endpoint="mark_attendance")
attendance_bp.add_url_rule("/<int:att_id>", view_func=role_required("staff")(c.update_attendance), methods=["PUT"], endpoint="update_attendance")
attendance_bp.add_url_rule("/<int:att_id>", view_func=role_required("staff")(c.delete_attendance), methods=["DELETE"], endpoint="delete_attendance")