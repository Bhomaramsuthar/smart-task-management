from flask import Blueprint, jsonify, request, session
from flask_socketio import emit, join_room

from . import db, socketio
from .models import Task
from .utils import api_login_required, task_analytics

api_bp = Blueprint("api", __name__, url_prefix="/api")

VALID_PRIORITIES = {"Low", "Medium", "High"}
VALID_STATUSES = {"Pending", "In Progress", "Completed"}


def _task_payload(task):
    return {
        "task": task.to_dict(),
        "analytics": task_analytics(task.user_id),
    }


def _broadcast_refresh(user_id, action, task):
    socketio.emit(
        "task_updated",
        {
            "action": action,
            "task": task.to_dict(),
            "analytics": task_analytics(user_id),
        },
        to=f"user_{user_id}",
    )


@socketio.on("connect")
def handle_connect():
    user_id = session.get("user_id")
    if user_id:
        join_room(f"user_{user_id}")
        emit("notification", {"message": "Live updates connected."})


@api_bp.route("/tasks", methods=["GET"])
@api_login_required
def get_tasks():
    user_id = session["user_id"]
    tasks = Task.query.filter_by(user_id=user_id).order_by(Task.created_date.desc()).all()
    return jsonify(
        {
            "tasks": [task.to_dict() for task in tasks],
            "analytics": task_analytics(user_id),
        }
    )


@api_bp.route("/tasks", methods=["POST"])
@api_login_required
def add_task():
    data = request.get_json() or {}
    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    priority = data.get("priority", "Medium")
    status = data.get("status", "Pending")

    if not title or not description:
        return jsonify({"error": "Title and description are required."}), 400
    if priority not in VALID_PRIORITIES:
        return jsonify({"error": "Invalid priority value."}), 400
    if status not in VALID_STATUSES:
        return jsonify({"error": "Invalid status value."}), 400

    task = Task(
        title=title,
        description=description,
        priority=priority,
        status=status,
        user_id=session["user_id"],
    )
    db.session.add(task)
    db.session.commit()
    _broadcast_refresh(task.user_id, "created", task)
    return jsonify(_task_payload(task)), 201


@api_bp.route("/tasks/<int:task_id>", methods=["PUT"])
@api_login_required
def update_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=session["user_id"]).first_or_404()
    data = request.get_json() or {}

    title = data.get("title", task.title).strip()
    description = data.get("description", task.description).strip()
    priority = data.get("priority", task.priority)
    status = data.get("status", task.status)

    if priority not in VALID_PRIORITIES or status not in VALID_STATUSES:
        return jsonify({"error": "Invalid task data."}), 400

    task.title = title
    task.description = description
    task.priority = priority
    task.status = status
    db.session.commit()
    _broadcast_refresh(task.user_id, "updated", task)
    return jsonify(_task_payload(task))


@api_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@api_login_required
def delete_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=session["user_id"]).first_or_404()
    user_id = task.user_id
    deleted_task = task.to_dict()
    db.session.delete(task)
    db.session.commit()
    socketio.emit(
        "task_updated",
        {
            "action": "deleted",
            "task": deleted_task,
            "analytics": task_analytics(user_id),
        },
        to=f"user_{user_id}",
    )
    return jsonify({"message": "Task deleted successfully."})


@api_bp.route("/analytics", methods=["GET"])
@api_login_required
def analytics():
    return jsonify(task_analytics(session["user_id"]))
