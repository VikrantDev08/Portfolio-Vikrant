from functools import wraps
import os
from flask import Flask, jsonify, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash
from models import Achievement, Certificate, Profile, Project, Skill, db


def create_app():
    app = Flask(__name__)

    # --- Security & Session Config ---
    app.secret_key = os.environ.get("SECRET_KEY", "dev-only-change-in-prod")
    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config["SESSION_COOKIE_SECURE"] = (
        os.environ.get("FLASK_ENV") == "production"
        or os.environ.get("RENDER") == "true"
    )

    _raw_hash = os.environ.get("ADMIN_PASSWORD_HASH", "").strip()
    _raw_password = os.environ.get("ADMIN_PASSWORD", "")
    admin_password_hash = _raw_hash or (
        generate_password_hash(_raw_password) if _raw_password else ""
    )
    app.config["ADMIN_PASSWORD_HASH"] = admin_password_hash

    # --- Database Config ---
    database_url = os.environ.get("DATABASE_URL", "sqlite:///orbit.db")
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql://", 1)

    app.config["SQLALCHEMY_DATABASE_URI"] = database_url
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)

    def is_admin_authenticated() -> bool:
        return bool(session.get("admin_authenticated"))

    def admin_required(api_route=False):
        def decorator(fn):
            @wraps(fn)
            def wrapper(*args, **kwargs):
                if is_admin_authenticated():
                    return fn(*args, **kwargs)
                if api_route:
                    return jsonify({"error": "Authentication required"}), 401
                return redirect(url_for("admin_login", next=request.path))

            return wrapper

        return decorator

    def seed_if_empty():
        if Profile.query.first() is not None:
            return

        db.session.add(
            Profile(
                name="Vikrant",
                title="CSE Undergrad & Developer",
                bio="Building software, hardware models, and web tools from first principles.",
            )
        )

        db.session.add_all(
            [
                Achievement(text="Built and deployed full-stack web applications"),
                Achievement(text="Active contributor to technical club projects"),
            ]
        )

        db.session.add_all(
            [
                Skill(name="Python", icon_key="python"),
                Skill(name="C Programming", icon_key="c"),
                Skill(name="HTML / CSS / JS", icon_key="web"),
            ]
        )

        db.session.add(
            Project(
                title="Dynamic Portfolio & Admin Dashboard",
                description="A RESTful web application allowing live content updates without modifying source code.",
                link="https://github.com/VikrantDev08/Portfolio-Vikrant",
            )
        )

        db.session.commit()

    def build_portfolio_payload():
        profile = Profile.query.order_by(Profile.id).first()
        achievements = [a.text for a in Achievement.query.order_by(Achievement.id).all()]
        projects = [p.to_dict() for p in Project.query.order_by(Project.id).all()]
        skills = [s.to_dict() for s in Skill.query.order_by(Skill.id).all()]
        certificates = [c.to_dict() for c in Certificate.query.order_by(Certificate.id).all()]

        return {
            "profile": {
                "name": profile.name if profile else "Vikrant",
                "title": profile.title if profile else "CSE Undergrad & Developer",
                "bio": profile.bio if profile else "",
                "achievements": achievements,
            },
            "skills": skills,
            "projects": projects,
            "certificates": certificates,
        }

    with app.app_context():
        db.create_all()
        seed_if_empty()

    # --- HTML Page Routes ---
    @app.route("/")
    def home():
        return render_template("index.html")

    @app.route("/admin/login", methods=["GET", "POST"])
    def admin_login():
        if request.method == "POST":
            password = (
                (request.get_json(silent=True) or {}).get("password")
                if request.is_json
                else request.form.get("password", "")
            )
            password_hash = app.config.get("ADMIN_PASSWORD_HASH", "")
            if not password_hash:
                return (
                    render_template(
                        "admin_login.html",
                        error="Set ADMIN_PASSWORD_HASH or ADMIN_PASSWORD in your environment.",
                    ),
                    503,
                )

            if check_password_hash(password_hash, str(password or "")):
                session.clear()
                session["admin_authenticated"] = True
                next_url = request.args.get("next") or url_for("admin")
                if not next_url.startswith("/"):
                    next_url = url_for("admin")
                return redirect(next_url)

            return render_template("admin_login.html", error="Invalid password."), 401

        return render_template("admin_login.html", error=None)

    @app.route("/admin/logout", methods=["POST"])
    def admin_logout():
        session.clear()
        return redirect(url_for("admin_login"))

    @app.route("/admin")
    @admin_required(api_route=False)
    def admin():
        return render_template("admin.html")

    # --- Portfolio & Profile Endpoints ---
    @app.route("/api/portfolio", methods=["GET"])
    def get_portfolio():
        return jsonify(build_portfolio_payload()), 200

    @app.route("/api/profile", methods=["PUT"])
    @admin_required(api_route=True)
    def update_profile():
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        name = str(data.get("name", "")).strip()
        title = str(data.get("title", "")).strip()
        bio = str(data.get("bio", "")).strip()
        achievements = data.get("achievements", [])

        if not name or not bio:
            return jsonify({"error": "Name and bio are required"}), 400

        if not isinstance(achievements, list):
            return jsonify({"error": "Achievements must be a list"}), 400

        profile = Profile.query.order_by(Profile.id).first()
        if not profile:
            profile = Profile()
            db.session.add(profile)

        profile.name = name
        profile.title = title
        profile.bio = bio

        Achievement.query.delete()
        cleaned_achievements = []
        for item in achievements:
            text = str(item).strip()
            if text:
                db.session.add(Achievement(text=text))
                cleaned_achievements.append(text)

        db.session.commit()

        return (
            jsonify(
                {
                    "name": profile.name,
                    "title": profile.title,
                    "bio": profile.bio,
                    "achievements": cleaned_achievements,
                }
            ),
            200,
        )

    # --- Skills CRUD Endpoints ---
    @app.route("/api/skills", methods=["POST"])
    @admin_required(api_route=True)
    def add_skill():
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        name = str(data.get("name", "")).strip()
        icon_key = str(data.get("icon_key", "c")).strip() or "c"

        if not name:
            return jsonify({"error": "Skill name is required"}), 400

        skill = Skill(name=name, icon_key=icon_key)
        db.session.add(skill)
        db.session.commit()

        return jsonify(skill.to_dict()), 201

    @app.route("/api/skills/<int:skill_id>", methods=["PUT"])
    @admin_required(api_route=True)
    def update_skill(skill_id):
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        name = str(data.get("name", "")).strip()
        icon_key = str(data.get("icon_key", "c")).strip() or "c"

        if not name:
            return jsonify({"error": "Skill name is required"}), 400

        skill = Skill.query.get(skill_id)
        if not skill:
            return jsonify({"error": "Skill not found"}), 404

        skill.name = name
        skill.icon_key = icon_key
        db.session.commit()

        return jsonify(skill.to_dict()), 200

    @app.route("/api/skills/<int:skill_id>", methods=["DELETE"])
    @admin_required(api_route=True)
    def delete_skill(skill_id):
        skill = Skill.query.get(skill_id)
        if not skill:
            return jsonify({"error": "Skill not found"}), 404

        db.session.delete(skill)
        db.session.commit()
        return jsonify({"message": "Skill deleted", "id": skill_id}), 200

    # --- Projects CRUD Endpoints ---
    @app.route("/api/projects", methods=["POST"])
    @admin_required(api_route=True)
    def add_project():
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        title = str(data.get("title", "")).strip()
        description = str(data.get("description", "")).strip()
        link = str(data.get("link", "#")).strip() or "#"

        if not title or not description:
            return jsonify({"error": "Project title and description are required"}), 400

        project = Project(title=title, description=description, link=link)
        db.session.add(project)
        db.session.commit()

        return jsonify(project.to_dict()), 201

    @app.route("/api/projects/<int:project_id>", methods=["PUT"])
    @admin_required(api_route=True)
    def update_project(project_id):
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        title = str(data.get("title", "")).strip()
        description = str(data.get("description", "")).strip()
        link = str(data.get("link", "#")).strip() or "#"

        if not title or not description:
            return jsonify({"error": "Project title and description are required"}), 400

        project = Project.query.get(project_id)
        if not project:
            return jsonify({"error": "Project not found"}), 404

        project.title = title
        project.description = description
        project.link = link
        db.session.commit()

        return jsonify(project.to_dict()), 200

    @app.route("/api/projects/<int:project_id>", methods=["DELETE"])
    @admin_required(api_route=True)
    def delete_project(project_id):
        project = Project.query.get(project_id)
        if not project:
            return jsonify({"error": "Project not found"}), 404

        db.session.delete(project)
        db.session.commit()
        return jsonify({"message": "Project deleted", "id": project_id}), 200

    # --- Certificates CRUD Endpoints ---
    @app.route("/api/certificates", methods=["GET"])
    def list_certificates():
        certs = [c.to_dict() for c in Certificate.query.order_by(Certificate.id).all()]
        return jsonify(certs), 200

    @app.route("/api/certificates", methods=["POST"])
    @admin_required(api_route=True)
    def add_certificate():
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        title = str(data.get("title", "")).strip()
        issuer = str(data.get("issuer", "")).strip()
        credential_url = str(data.get("url", data.get("credential_url", ""))).strip()

        if not title:
            return jsonify({"error": "Certificate title is required"}), 400

        cert = Certificate(title=title, issuer=issuer, credential_url=credential_url)
        db.session.add(cert)
        db.session.commit()

        return jsonify(cert.to_dict()), 201

    @app.route("/api/certificates/<int:cert_id>", methods=["PUT"])
    @admin_required(api_route=True)
    def update_certificate(cert_id):
        if not request.is_json:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        data = request.get_json()
        title = str(data.get("title", "")).strip()
        issuer = str(data.get("issuer", "")).strip()
        credential_url = str(data.get("url", data.get("credential_url", ""))).strip()

        if not title:
            return jsonify({"error": "Certificate title is required"}), 400

        cert = Certificate.query.get(cert_id)
        if not cert:
            return jsonify({"error": "Certificate not found"}), 404

        cert.title = title
        cert.issuer = issuer
        cert.credential_url = credential_url
        db.session.commit()

        return jsonify(cert.to_dict()), 200

    @app.route("/api/certificates/<int:cert_id>", methods=["DELETE"])
    @admin_required(api_route=True)
    def delete_certificate(cert_id):
        cert = Certificate.query.get(cert_id)
        if not cert:
            return jsonify({"error": "Certificate not found"}), 404

        db.session.delete(cert)
        db.session.commit()
        return jsonify({"message": "Certificate deleted", "id": cert_id}), 200

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)