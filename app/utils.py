from functools import wraps

import numpy as np
import pandas as pd
from flask import jsonify, redirect, session, url_for

from .models import Task, User


def login_required(view):
    @wraps(view)
    def wrapped_view(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("auth.login"))
        return view(*args, **kwargs)

    return wrapped_view


def api_login_required(view):
    @wraps(view)
    def wrapped_view(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"error": "Authentication required"}), 401
        return view(*args, **kwargs)

    return wrapped_view


def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    return User.query.get(user_id)


def task_analytics(user_id):
    tasks = Task.query.filter_by(user_id=user_id).all()
    rows = [task.to_dict() for task in tasks]

    if not rows:
        return {
            "total_tasks": 0,
            "completed_tasks": 0,
            "pending_tasks": 0,
            "completion_percentage": 0.0,
        }

    frame = pd.DataFrame(rows)
    total_tasks = int(frame.shape[0])
    completed_array = np.where(frame["status"] == "Completed", 1, 0)
    completed_tasks = int(completed_array.sum())
    pending_tasks = int(total_tasks - completed_tasks)
    completion_percentage = round(float((completed_tasks / max(total_tasks, 1)) * 100), 2)

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "completion_percentage": completion_percentage,
    }
