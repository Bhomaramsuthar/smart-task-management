import psycopg2
from psycopg2 import sql
from sqlalchemy.engine.url import make_url
from sqlalchemy.exc import OperationalError
from flask import Flask
from flask_socketio import SocketIO
from flask_sqlalchemy import SQLAlchemy

from config import Config

db = SQLAlchemy()
socketio = SocketIO()


def ensure_database_exists(database_uri):
    url = make_url(database_uri)
    backend = url.drivername.split("+", 1)[0]

    if backend != "postgresql":
        return

    database_name = url.database
    admin_database = "postgres"

    connection = psycopg2.connect(
        dbname=admin_database,
        user=url.username,
        password=url.password,
        host=url.host or "localhost",
        port=url.port or 5432,
    )
    connection.autocommit = True

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM pg_database WHERE datname = %s", (database_name,))
            exists = cursor.fetchone()
            if not exists:
                cursor.execute(
                    sql.SQL("CREATE DATABASE {}").format(sql.Identifier(database_name))
                )
    finally:
        connection.close()


def create_app():
    app = Flask(
        __name__,
        template_folder="../templates",
        static_folder="../static",
    )
    app.config.from_object(Config)

    db.init_app(app)
    socketio.init_app(app, cors_allowed_origins="*")

    from .auth import auth_bp
    from .main import main_bp
    from .api import api_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp)

    with app.app_context():
        from . import models  # noqa: F401

        if app.config.get("AUTO_CREATE_DATABASE"):
            try:
                ensure_database_exists(app.config["SQLALCHEMY_DATABASE_URI"])
            except psycopg2.Error as exc:
                raise RuntimeError(
                    "Could not create or verify the PostgreSQL database automatically. "
                    "Check that PostgreSQL is running and that your username/password "
                    "has permission to create databases."
                ) from exc

        try:
            db.create_all()
        except OperationalError as exc:
            raise RuntimeError(
                "Database connection failed. Verify your DATABASE_URL, PostgreSQL server, "
                "and database permissions."
            ) from exc

    return app
