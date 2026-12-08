
import calendar
from datetime import date

from flask import request, jsonify
from sqlalchemy import func

from extensions import db
from models.attendance import Attendance
from models.staff import Staff


VALID_STATUS = ("present", "absent", "leave", "od", "wellness")


# =====================================
# DATE VALIDATION
# =====================================

def _parse_date(date_str):
    try:
        return date.fromisoformat(date_str), None
    except (TypeError, ValueError):
        return None, (
            jsonify(message="Date format must be YYYY-MM-DD"),
            400
        )


# =====================================
# VIEW ATTENDANCE BY DATE
# STAFF + HOD
# =====================================

def get_attendance_by_date():

    date_str = request.args.get(
        "date",
        date.today().isoformat()
    )

    day, err = _parse_date(date_str)

    if err:
        return err

    records = (
        Attendance.query
        .join(Staff)
        .filter(Attendance.date == day)
        .order_by(Staff.name.asc())
        .all()
    )

    return jsonify([
        r.to_dict() for r in records
    ]), 200


# =====================================
# VIEW ATTENDANCE BY DATE RANGE
# STAFF + HOD
# =====================================

def get_attendance_range():

    start_str = request.args.get("from")
    end_str = request.args.get("to")

    if not start_str or not end_str:
        return jsonify(
            message="from and to dates are required"
        ), 400

    start_day, err = _parse_date(start_str)

    if err:
        return err

    end_day, err = _parse_date(end_str)

    if err:
        return err

    if start_day > end_day:
        return jsonify(
            message="From date cannot be after to date"
        ), 400

    records = (
        Attendance.query
        .join(Staff)
        .filter(
            Attendance.date >= start_day,
            Attendance.date <= end_day
        )
        .order_by(
            Attendance.date.asc(),
            Staff.name.asc()
        )
        .all()
    )

    return jsonify([
        {
            "id": r.id,
            "staff_id": r.staff_id,
            "date": r.date.isoformat(),
            "status": r.status,
            "remarks": r.remarks,
        }
        for r in records
    ]), 200


# =====================================
# DAILY ATTENDANCE SUMMARY
# STAFF + HOD
# =====================================

def get_daily_summary():

    date_str = request.args.get(
        "date",
        date.today().isoformat()
    )

    day, err = _parse_date(date_str)

    if err:
        return err

    total_staff = Staff.query.count()

    rows = (
        db.session.query(
            Attendance.status,
            func.count(Attendance.id)
        )
        .filter(Attendance.date == day)
        .group_by(Attendance.status)
        .all()
    )

    counts = {
        status: 0
        for status in VALID_STATUS
    }

    for status, cnt in rows:
        if status in counts:
            counts[status] = int(cnt)

    total_marked = sum(counts.values())

    not_marked = max(
        total_staff - total_marked,
        0
    )

    return jsonify({
        "date": day.isoformat(),
        "total_staff": total_staff,
        "total_marked": total_marked,
        "not_marked": not_marked,
        "counts": counts
    }), 200


# =====================================
# MONTHLY ATTENDANCE SUMMARY
# STAFF + HOD
# =====================================

def get_monthly_summary():

    today = date.today()

    try:
        year = int(
            request.args.get("year", today.year)
        )

        month = int(
            request.args.get("month", today.month)
        )

        if year < 1 or not 1 <= month <= 12:
            raise ValueError

        _, last_day = calendar.monthrange(
            year,
            month
        )

    except (TypeError, ValueError):
        return jsonify(
            message="Invalid year or month"
        ), 400

    start_day = date(year, month, 1)

    end_day = date(
        year,
        month,
        last_day
    )

    rows = (
        db.session.query(
            Attendance.date,
            Attendance.status,
            func.count(Attendance.id)
        )
        .filter(
            Attendance.date >= start_day,
            Attendance.date <= end_day
        )
        .group_by(
            Attendance.date,
            Attendance.status
        )
        .all()
    )

    days = {}

    for day_val, status, cnt in rows:

        key = day_val.isoformat()

        if key not in days:
            days[key] = {
                s: 0 for s in VALID_STATUS
            }

            days[key]["total"] = 0

        if status in days[key]:
            days[key][status] = int(cnt)
            days[key]["total"] += int(cnt)

    return jsonify({
        "year": year,
        "month": month,
        "days": days
    }), 200


# =====================================
# MARK ATTENDANCE
# STAFF ONLY
# =====================================

def mark_attendance():

    data = request.get_json(silent=True) or {}

    staff_id = data.get("staff_id")

    if not staff_id:
        return jsonify(
            message="Staff is required"
        ), 400

    staff = db.session.get(Staff, staff_id)

    if not staff:
        return jsonify(
            message="Staff not found"
        ), 404

    status = data.get("status")

    if status not in VALID_STATUS:
        return jsonify(
            message="Status must be present, absent, leave, od, or wellness"
        ), 400

    day, err = _parse_date(data.get("date"))

    if err:
        return err

    remarks = (
        data.get("remarks") or ""
    ).strip() or None

    # Check existing attendance
    record = Attendance.query.filter_by(
        staff_id=staff.id,
        date=day
    ).first()

    if record:

        # Update existing record
        record.status = status
        record.remarks = remarks

    else:

        # Create new attendance
        record = Attendance(
            staff_id=staff.id,
            date=day,
            status=status,
            remarks=remarks
        )

        db.session.add(record)

    db.session.commit()

    return jsonify({
        "message": "Attendance saved successfully",
        "attendance": record.to_dict()
    }), 201


# =====================================
# UPDATE ATTENDANCE
# STAFF ONLY
# =====================================

def update_attendance(att_id):

    record = db.session.get(
        Attendance,
        att_id
    )

    if not record:
        return jsonify(
            message="Attendance record not found"
        ), 404

    data = request.get_json(silent=True) or {}

    if "status" in data:

        if data["status"] not in VALID_STATUS:
            return jsonify(
                message="Invalid attendance status"
            ), 400

        record.status = data["status"]

    if "remarks" in data:

        record.remarks = (
            data.get("remarks") or ""
        ).strip() or None

    if "date" in data:

        day, err = _parse_date(data["date"])

        if err:
            return err

        record.date = day

    db.session.commit()

    return jsonify({
        "message": "Attendance updated successfully",
        "attendance": record.to_dict()
    }), 200


# =====================================
# DELETE ATTENDANCE
# STAFF ONLY
# =====================================

def delete_attendance(att_id):

    record = db.session.get(
        Attendance,
        att_id
    )

    if not record:
        return jsonify(
            message="Attendance record not found"
        ), 404

    db.session.delete(record)

    db.session.commit()

    return jsonify({
        "message": "Attendance deleted successfully"
    }), 200
