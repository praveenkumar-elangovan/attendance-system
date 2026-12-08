
from flask import request, jsonify
from extensions import db
from models.staff import Staff


# GET ALL STAFF
def get_all_staff():
    staff_list = Staff.query.order_by(Staff.name.asc()).all()

    return jsonify([
        s.to_dict() for s in staff_list
    ]), 200


# ADD NEW STAFF
def create_staff():
    data = request.get_json() or {}

    name = (data.get("name") or "").strip()

    if not name:
        return jsonify(message="Name is required"), 400

    staff = Staff(
        name=name,
        department=(data.get("department") or "").strip() or None
    )

    db.session.add(staff)
    db.session.commit()

    return jsonify(staff.to_dict()), 201


# UPDATE STAFF
def update_staff(staff_id):
    staff = db.get_or_404(Staff, staff_id)

    data = request.get_json() or {}

    if "name" in data:
        name = (data.get("name") or "").strip()

        if not name:
            return jsonify(message="Name is required"), 400

        staff.name = name

    if "department" in data:
        staff.department = (
            (data.get("department") or "").strip() or None
        )

    db.session.commit()

    return jsonify(staff.to_dict()), 200


# DELETE STAFF
def delete_staff(staff_id):
    staff = db.get_or_404(Staff, staff_id)

    db.session.delete(staff)
    db.session.commit()

    return jsonify(message="Staff deleted"), 200
