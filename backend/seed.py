from app import create_app
from extensions import db
from models.user import User

app = create_app()
with app.app_context():
    # change these emails and passwords before you run!
    for email, password, role in [
        ("you@example.com", "ChangeThis123", "staff"),
        ("hod@example.com", "ChangeThis456", "hod"),
    ]:
        if not User.query.filter_by(email=email).first():
            u = User(email=email, role=role)
            u.set_password(password)
            db.session.add(u)
    db.session.commit()
    print("Users created")
