from flask import Blueprint, render_template

from .models import Task
from .utils import current_user, login_required, task_analytics

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def index():
    user = current_user()
    if user:
        return render_template(
            "dashboard.html",
            user=user,
            tasks=Task.query.filter_by(user_id=user.id).order_by(Task.created_date.desc()).all(),
            analytics=task_analytics(user.id),
        )
    return render_template("landing.html")


@main_bp.route("/dashboard")
@login_required
def dashboard():
    user = current_user()
    return render_template(
        "dashboard.html",
        user=user,
        tasks=Task.query.filter_by(user_id=user.id).order_by(Task.created_date.desc()).all(),
        analytics=task_analytics(user.id),
    )
