
from flask import Blueprint
from controllers import attendance_controller as c
from utils.decorators import role_required

attendance_bp = Blueprint("attendance", __name__)

# VIEW ATTENDANCE - STAFF + HOD

attendance_bp.add_url_rule(
    "",
    view_func=role_required("staff", "hod")(c.get_attendance_by_date),
    methods=["GET"],
    endpoint="get_attendance"
)

attendance_bp.add_url_rule(
    "/range",
    view_func=role_required("staff", "hod")(c.get_attendance_range),
    methods=["GET"],
    endpoint="get_attendance_range"
)

attendance_bp.add_url_rule(
    "/summary",
    view_func=role_required("staff", "hod")(c.get_daily_summary),
    methods=["GET"],
    endpoint="get_daily_summary"
)

attendance_bp.add_url_rule(
    "/month",
    view_func=role_required("staff", "hod")(c.get_monthly_summary),
    methods=["GET"],
    endpoint="get_monthly_summary"
)


# ADD ATTENDANCE - STAFF ONLY

attendance_bp.add_url_rule(
    "",
    view_func=role_required("staff")(c.mark_attendance),
    methods=["POST"],
    endpoint="mark_attendance"
)


# UPDATE ATTENDANCE - STAFF ONLY

attendance_bp.add_url_rule(
    "/<int:att_id>",
    view_func=role_required("staff")(c.update_attendance),
    methods=["PUT"],
    endpoint="update_attendance"
)


# DELETE ATTENDANCE - STAFF ONLY

attendance_bp.add_url_rule(
    "/<int:att_id>",
    view_func=role_required("staff")(c.delete_attendance),
    methods=["DELETE"],
    endpoint="delete_attendance"
)
