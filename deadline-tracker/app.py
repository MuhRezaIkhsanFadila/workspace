from flask import Flask

from extensions import bcrypt, db
from routes import main_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY="change-me-in-production",
        SQLALCHEMY_DATABASE_URI="sqlite:///deadline_tracker.db",
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        SESSION_COOKIE_HTTPONLY=True,
    )

    db.init_app(app)
    bcrypt.init_app(app)

    with app.app_context():
        from models import Task, User  # noqa: F401

        db.create_all()

    app.register_blueprint(main_bp)
    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True)
