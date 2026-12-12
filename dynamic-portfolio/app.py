from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

portfolio_data = {
    "profile": {
        "name": "Vikrant",
        "title": "CSE Undergrad & Developer",
        "bio": "Building software, hardware models, and web tools from first principles.",
        "achievements": [
            "Built and deployed full-stack web applications",
            "Active contributor to technical club projects",
        ],
    },
    "skills": [
        {"id": 1, "name": "Python", "level": "Intermediate"},
        {"id": 2, "name": "C Programming", "level": "Intermediate"},
        {"id": 3, "name": "HTML / CSS / JS", "level": "Intermediate"},
    ],
    "projects": [
        {
            "id": 1,
            "title": "Dynamic Portfolio & Admin Dashboard",
            "description": "A RESTful web application allowing live content updates without modifying source code.",
            "link": "https://github.com/VikrantDev08/Portfolio-Vikrant",
        }
    ],
}

next_skill_id = 4
next_project_id = 2


# --- HTML Page Routes ---
@app.route("/")
def home():
    return render_template("index.html")


@app.route("/admin")
def admin():
    return render_template("admin.html")


# --- Portfolio & Profile Endpoints ---
@app.route("/api/portfolio", methods=["GET"])
def get_portfolio():
    return jsonify(portfolio_data), 200


@app.route("/api/profile", methods=["PUT"])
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

    portfolio_data["profile"]["name"] = name
    portfolio_data["profile"]["title"] = title
    portfolio_data["profile"]["bio"] = bio
    portfolio_data["profile"]["achievements"] = [
        str(item).strip() for item in achievements if str(item).strip()
    ]

    return jsonify(portfolio_data["profile"]), 200


# --- Skills CRUD Endpoints ---
@app.route("/api/skills", methods=["POST"])
def add_skill():
    global next_skill_id

    if not request.is_json:
        return jsonify({"error": "Request body must be valid JSON"}), 400

    data = request.get_json()
    name = str(data.get("name", "")).strip()
    level = str(data.get("level", "Beginner")).strip()

    if not name:
        return jsonify({"error": "Skill name is required"}), 400

    skill = {
        "id": next_skill_id,
        "name": name,
        "level": level or "Beginner",
    }
    portfolio_data["skills"].append(skill)
    next_skill_id += 1

    return jsonify(skill), 201


@app.route("/api/skills/<int:skill_id>", methods=["DELETE"])
def delete_skill(skill_id):
    original_count = len(portfolio_data["skills"])
    portfolio_data["skills"] = [
        skill for skill in portfolio_data["skills"] if skill["id"] != skill_id
    ]

    if len(portfolio_data["skills"]) == original_count:
        return jsonify({"error": "Skill not found"}), 404

    return jsonify({"message": "Skill deleted", "id": skill_id}), 200


# --- Projects CRUD Endpoints ---
@app.route("/api/projects", methods=["POST"])
def add_project():
    global next_project_id

    if not request.is_json:
        return jsonify({"error": "Request body must be valid JSON"}), 400

    data = request.get_json()
    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()
    link = str(data.get("link", "#")).strip()

    if not title or not description:
        return jsonify({"error": "Project title and description are required"}), 400

    project = {
        "id": next_project_id,
        "title": title,
        "description": description,
        "link": link or "#",
    }
    portfolio_data["projects"].append(project)
    next_project_id += 1

    return jsonify(project), 201


@app.route("/api/projects/<int:project_id>", methods=["PUT"])
def update_project(project_id):
    if not request.is_json:
        return jsonify({"error": "Request body must be valid JSON"}), 400

    data = request.get_json()
    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()
    link = str(data.get("link", "#")).strip()

    if not title or not description:
        return jsonify({"error": "Project title and description are required"}), 400

    for project in portfolio_data["projects"]:
        if project["id"] == project_id:
            project["title"] = title
            project["description"] = description
            project["link"] = link or "#"
            return jsonify(project), 200

    return jsonify({"error": "Project not found"}), 404


@app.route("/api/projects/<int:project_id>", methods=["DELETE"])
def delete_project(project_id):
    original_count = len(portfolio_data["projects"])
    portfolio_data["projects"] = [
        project for project in portfolio_data["projects"] if project["id"] != project_id
    ]

    if len(portfolio_data["projects"]) == original_count:
        return jsonify({"error": "Project not found"}), 404

    return jsonify({"message": "Project deleted", "id": project_id}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
