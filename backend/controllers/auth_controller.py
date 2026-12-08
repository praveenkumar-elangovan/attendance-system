
from flask import request, jsonify
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)
import os
from extensions import db
from models.user import User


# LOGIN API

def login():
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    # Generate token only on first login
    if not user.jwt_token:
        user.jwt_token = create_access_token(
            identity=str(user.id),
            additional_claims={
                "role": user.role
            }
        )

        db.session.commit()

    # Return the same saved token on every login
    return jsonify({
        "message": "Login successful",
        "token": user.jwt_token,
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }), 200


# STAFF REGISTER API




def register():

    # Registration authorization check
    secret = request.headers.get("X-Registration-Key")
    expected_secret = os.getenv("REGISTRATION_SECRET")

    if not secret or not expected_secret or secret != expected_secret:
        return jsonify({
            "message": "Unauthorized registration"
        }), 403

    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "staff").strip().lower()

    if not email or "@" not in email:
        return jsonify({
            "message": "Valid email is required"
        }), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must be at least 6 characters"
        }), 400

    if role not in ("staff", "hod"):
        return jsonify({
            "message": "Invalid role"
        }), 400

    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify({
            "message": "Email already exists"
        }), 409

    user = User(email=email, role=role)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({
        "message": f"{role.capitalize()} registered successfully",
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }), 201



# UPDATE EMAIL AND PASSWORD

@jwt_required()
def update_user():
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or "@" not in email:
        return jsonify({
            "message": "Valid email is required"
        }), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must be at least 6 characters"
        }), 400

    user_id = get_jwt_identity()
    user = db.session.get(User, int(user_id))

    if not user:
        return jsonify({
            "message": "User not found"
        }), 404

    existing_user = User.query.filter_by(email=email).first()

    if existing_user and existing_user.id != user.id:
        return jsonify({
            "message": "Email already exists"
        }), 409

    user.email = email
    user.set_password(password)

    db.session.commit()

    return jsonify({
        "message": "Account updated successfully",
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }), 200
