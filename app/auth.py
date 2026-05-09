import re

from flask import Blueprint, flash, redirect, render_template, request, session, url_for
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from . import db
from .models import User
from .utils import current_user

auth_bp = Blueprint("auth", __name__)

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
USERNAME_REGEX = re.compile(r"^[A-Za-z0-9_]{3,30}$")


def validate_registration_form(username, email, password, confirm_password):
    if not username:
        return "Username is required."
    if len(username) < 3 or len(username) > 30:
        return "Username must be between 3 and 30 characters."

    if not email:
        return "Email is required."
    if not EMAIL_REGEX.fullmatch(email):
        return "Please enter a valid email address."

    if not password:
        return "Password is required."
    if len(password) < 4:
        return "Password must be at least 4 characters long."
    if confirm_password and password != confirm_password:
        return "Password and confirm password do not match."

    return None


def validate_login_form(identifier, password):
    if not identifier:
        return "Email or username is required."
    if not password:
        return "Password is required."

    return None


def find_user_by_identifier(identifier):
    normalized_identifier = identifier.strip().lower()
    if EMAIL_REGEX.fullmatch(normalized_identifier):
        return User.query.filter(func.lower(User.email) == normalized_identifier).first()

    return User.query.filter(func.lower(User.username) == normalized_identifier).first()


@auth_bp.route("/register", methods=["GET", "POST"])
def register():
    if current_user():
        return redirect(url_for("main.dashboard"))

    if request.method == "POST":
        username = request.form["username"].strip()
        email = request.form["email"].strip().lower()
        password = request.form["password"]
        confirm_password = request.form.get("confirm_password", "")

        validation_error = validate_registration_form(username, email, password, confirm_password)
        if validation_error:
            flash(validation_error, "error")
            return redirect(url_for("auth.register"))

        existing_user = User.query.filter(
            (func.lower(User.username) == username.lower()) | (func.lower(User.email) == email)
        ).first()
        if existing_user:
            flash("Username or email already exists.", "error")
            return redirect(url_for("auth.register"))

        user = User(
            username=username,
            email=email,
            password_hash=generate_password_hash(password),
        )
        db.session.add(user)
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            flash("Username or email already exists.", "error")
            return redirect(url_for("auth.register"))

        flash("Registration successful. Please log in.", "success")
        return redirect(url_for("auth.login"))

    return render_template("register.html")


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if current_user():
        return redirect(url_for("main.dashboard"))

    if request.method == "POST":
        identifier = request.form["email"].strip()
        password = request.form["password"]

        validation_error = validate_login_form(identifier, password)
        if validation_error:
            flash(validation_error, "error")
            return redirect(url_for("auth.login"))

        user = find_user_by_identifier(identifier)

        if not user or not check_password_hash(user.password_hash, password):
            flash("Invalid username/email or password.", "error")
            return redirect(url_for("auth.login"))

        session["user_id"] = user.id
        session["username"] = user.username
        flash("Welcome back!", "success")
        return redirect(url_for("main.dashboard"))

    return render_template("login.html")


@auth_bp.route("/logout")
def logout():
    session.clear()
    flash("You have been logged out.", "success")
    return redirect(url_for("auth.login"))
