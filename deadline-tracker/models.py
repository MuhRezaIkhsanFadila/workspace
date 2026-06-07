from datetime import datetime

from extensions import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    tasks = db.relationship("Task", backref="owner", lazy=True)

    def set_password(self, bcrypt, password: str) -> None:
        self.password_hash = bcrypt.generate_password_hash(password).decode()

    def check_password(self, bcrypt, password: str) -> bool:
        return bcrypt.check_password_hash(self.password_hash, password)


class Task(db.Model):
    __tablename__ = "tasks"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    course = db.Column(db.String(120), nullable=False)
    deadline = db.Column(db.DateTime, nullable=False)
    progress = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default="belum")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def is_overdue(self) -> bool:
        return datetime.utcnow() > self.deadline

    def hours_to_deadline(self) -> float:
        diff = self.deadline - datetime.utcnow()
        return diff.total_seconds() / 3600
