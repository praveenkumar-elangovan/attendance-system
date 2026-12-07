from extensions import db


class Attendance(db.Model):
    __tablename__ = "attendance"
    id = db.Column(db.Integer, primary_key=True)
    staff_id = db.Column(db.Integer, db.ForeignKey("staff.id", ondelete="CASCADE"), nullable=False)
    date = db.Column(db.Date, nullable=False)
    status = db.Column(
        db.Enum("present", "absent", "leave", "od", "wellness", name="attendance_status"),
        nullable=False,
    )
    remarks = db.Column(db.String(255))

    staff = db.relationship("Staff", backref=db.backref("attendance", passive_deletes=True))
    __table_args__ = (db.UniqueConstraint("staff_id", "date", name="uq_staff_date"),)

    def to_dict(self):
        return {
            "id": self.id,
            "staff_id": self.staff_id,
            "staff_name": self.staff.name,
            "staff_department": self.staff.department,
            "date": self.date.isoformat(),
            "status": self.status,
            "remarks": self.remarks,
        }
