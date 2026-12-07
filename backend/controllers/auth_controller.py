
from flask import request, jsonify
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from extensions import db
from models.user import User




# LOGIN API


def login():

    data = request.get_json(silent=True) or {}

    # Get email and password
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    # Validate input
    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    # Find user in MySQL
    user = User.query.filter_by(email=email).first()

    # Debugging (password is never printed)
    print("Login Email:", email)
    print("User Found:", user is not None)

    if not user:
        print("Login Failed: User not found")
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    # Verify password
    password_match = user.check_password(password)
    print("Password Match:", password_match)

    if not password_match:
        print("Login Failed: Incorrect password")
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    # Generate JWT token
    token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": user.role,
            "email": user.email
        }
    )

    print("Login Successful:", user.email)

    # Return response
    return jsonify({
        "message": "Login successful",
        "token": token,
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }), 200




# REGISTER API (POSTMAN)


def register():

    data = request.get_json() or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "").strip().lower()

    if not email or "@" not in email:
        return jsonify(message="Valid email is required"), 400

    if len(password) < 6:
        return jsonify(message="Password must be at least 6 characters"), 400

    if role not in ["staff", "hod"]:
        return jsonify(message="Role must be staff or hod"), 400

    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify(message="Email already exists"), 409

    user = User(email=email, role=role)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({
        "message": "User registered successfully",
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }), 201



# UPDATE EMAIL AND PASSWORD


@jwt_required()
def update_user():

    data = request.get_json() or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or "@" not in email:
        return jsonify(message="Valid email is required"), 400

    if len(password) < 6:
        return jsonify(message="Password must be at least 6 characters"), 400

    # Get logged-in user ID from JWT
    user_id = get_jwt_identity()

    user = db.session.get(User, int(user_id))

    if not user:
        return jsonify(message="User not found"), 404

    # Check duplicate email
    existing_user = User.query.filter_by(email=email).first()

    if existing_user and existing_user.id != user.id:
        return jsonify(message="Email already exists"), 409

    # Update email and password
    user.email = email
    user.set_password(password)

    db.session.commit()

    return jsonify({
        "message": "Account updated successfully",
        "user_id": user.id,
        "email": user.email,
        "role": user.role
    }), 200
