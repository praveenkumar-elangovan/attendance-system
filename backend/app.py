
from flask import Flask
from flask_cors import CORS
from sqlalchemy import text

from config import Config
from extensions import db, jwt, bcrypt

from routes.auth_routes import auth_bp
from routes.staff_routes import staff_bp
from routes.attendance_routes import attendance_bp


def _ensure_attendance_status_enum():
    """Ensure attendance.status contains all 5 statuses."""

    if db.engine.dialect.name != "mysql":
        return

    row = db.session.execute(
        text("SHOW COLUMNS FROM attendance LIKE 'status'")
    ).fetchone()

    if row:
        col_type = str(row[1]).lower()

        if "absent" not in col_type or "wellness" not in col_type:
            db.session.execute(
                text(
                    "ALTER TABLE attendance MODIFY COLUMN status "
                    "ENUM('present', 'absent', 'leave', 'od', 'wellness') "
                    "NOT NULL"
                )
            )
            db.session.commit()


def create_app():

    app = Flask(__name__)
    app.url_map.strict_slashes = False

    # Configuration
    app.config.from_object(Config)

    # CORS
    CORS(app)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)

    # Home API
    @app.route("/", methods=["GET"])
    def home():
        return {
            "message": "Attendance Management API is running",
            "status": "success"
        }, 200

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(staff_bp, url_prefix="/api/staff")
    app.register_blueprint(attendance_bp, url_prefix="/api/attendance")

    # Database initialization
    with app.app_context():
        db.create_all()
        _ensure_attendance_status_enum()

    return app


# Vercel WSGI entry point
app = create_app()


# Local development
if __name__ == "__main__":
    app.run(debug=True, port=5000)
