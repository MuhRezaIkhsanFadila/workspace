from datetime import datetime
from typing import Optional

from flask import (
    Blueprint,
    flash,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
from sqlalchemy import or_

from extensions import bcrypt, db
from models import Task, User

main_bp = Blueprint("main", __name__)

STATUS_CHOICES = ["belum", "proses", "selesai"]


def login_required(view):
    from functools import wraps

    @wraps(view)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            flash("Silakan login terlebih dahulu", "warning")
            return redirect(url_for("main.login"))
        return view(*args, **kwargs)

    return wrapper


def sanitize(text: Optional[str]) -> str:
    if not text:
        return ""
    return " ".join(text.strip().split())


@main_bp.route("/")
def home():
    if session.get("user_id"):
        return redirect(url_for("main.dashboard"))
    return redirect(url_for("main.login"))


@main_bp.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = sanitize(request.form.get("username"))
        password = request.form.get("password", "")
        confirm = request.form.get("confirm", "")

        if len(username) < 3:
            flash("Username minimal 3 karakter", "danger")
        elif len(password) < 6:
            flash("Password minimal 6 karakter", "danger")
        elif password != confirm:
            flash("Konfirmasi password tidak cocok", "danger")
        elif User.query.filter_by(username=username).first():
            flash("Username sudah dipakai", "danger")
        else:
            user = User(username=username)
            user.set_password(bcrypt, password)
            db.session.add(user)
            db.session.commit()
            flash("Akun berhasil dibuat, silakan login", "success")
            return redirect(url_for("main.login"))

    return render_template("register.html")


@main_bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = sanitize(request.form.get("username"))
        password = request.form.get("password", "")
        user = User.query.filter_by(username=username).first()

        if user and user.check_password(bcrypt, password):
            session["user_id"] = user.id
            session["username"] = user.username
            flash("Selamat datang kembali!", "success")
            return redirect(url_for("main.dashboard"))

        flash("Username atau password salah", "danger")

    return render_template("login.html")


@main_bp.route("/logout", methods=["POST"])
@login_required
def logout():
    session.clear()
    flash("Anda telah keluar", "info")
    return redirect(url_for("main.login"))


@main_bp.route("/dashboard")
@login_required
def dashboard():
    user_id = session["user_id"]
    status_filter = request.args.get("status", "all")
    search = sanitize(request.args.get("q"))

    query = Task.query.filter_by(user_id=user_id)

    if status_filter in STATUS_CHOICES:
        query = query.filter(Task.status == status_filter)

    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Task.title.ilike(like), Task.course.ilike(like)))

    tasks = query.order_by(Task.deadline.asc()).all()

    stats = {
        "total": Task.query.filter_by(user_id=user_id).count(),
        "done": Task.query.filter_by(user_id=user_id, status="selesai").count(),
        "pending": Task.query.filter(Task.user_id == user_id, Task.status != "selesai").count(),
    }

    return render_template(
        "dashboard.html",
        tasks=tasks,
        status_filter=status_filter,
        search=search,
        stats=stats,
    )


@main_bp.route("/tasks/new", methods=["GET", "POST"])
@login_required
def create_task():
    if request.method == "POST":
        valid, result = validate_task_form(request.form)
        if valid:
            task = Task(**result, user_id=session["user_id"])
            db.session.add(task)
            db.session.commit()
            flash("Tugas berhasil ditambahkan", "success")
            return redirect(url_for("main.dashboard"))
        flash(result, "danger")

    return render_template("task_form.html", action="create", statuses=STATUS_CHOICES)


@main_bp.route("/tasks/<int:task_id>/edit", methods=["GET", "POST"])
@login_required
def edit_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=session["user_id"]).first_or_404()

    if request.method == "POST":
        valid, result = validate_task_form(request.form)
        if valid:
            for field, value in result.items():
                setattr(task, field, value)
            db.session.commit()
            flash("Perubahan tersimpan", "success")
            return redirect(url_for("main.dashboard"))
        flash(result, "danger")

    return render_template(
        "task_form.html",
        action="edit",
        task=task,
        statuses=STATUS_CHOICES,
    )


@main_bp.route("/tasks/<int:task_id>/delete", methods=["POST"])
@login_required
def delete_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=session["user_id"]).first_or_404()
    db.session.delete(task)
    db.session.commit()
    flash("Tugas dihapus", "info")
    return redirect(url_for("main.dashboard"))


def validate_task_form(form):
    title = sanitize(form.get("title"))
    course = sanitize(form.get("course"))
    deadline_raw = form.get("deadline")
    progress_raw = form.get("progress", "0")
    status = form.get("status", "belum")

    if len(title) < 3:
        return False, "Nama tugas minimal 3 karakter"
    if len(course) < 3:
        return False, "Nama matkul minimal 3 karakter"
    if status not in STATUS_CHOICES:
        return False, "Status tidak valid"
    try:
        progress = max(0, min(int(progress_raw), 100))
    except ValueError:
        return False, "Progress harus angka"
    try:
        deadline = datetime.fromisoformat(deadline_raw)
    except (TypeError, ValueError):
        return False, "Deadline tidak valid"

    return True, {
        "title": title,
        "course": course,
        "deadline": deadline,
        "progress": progress,
        "status": status,
    }
