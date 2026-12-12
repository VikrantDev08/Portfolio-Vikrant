let currentProjects = [];

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showStatus(message, isError = false) {
  const banner = document.getElementById("status-banner");
  banner.textContent = message;
  banner.classList.toggle("error", isError);
  banner.classList.add("show");
  clearTimeout(window.__statusTimer);
  window.__statusTimer = setTimeout(() => {
    banner.classList.remove("show");
  }, 2600);
}

async function fetchAndRenderAdmin() {
  try {
    const res = await fetch("/api/portfolio");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const profile = data.profile || {};
    document.getElementById("prof-name").value = profile.name || "";
    document.getElementById("prof-title").value = profile.title || "";
    document.getElementById("prof-bio").value = profile.bio || "";
    document.getElementById("prof-achievements").value = (profile.achievements || []).join("\n");

    currentProjects = Array.isArray(data.projects) ? data.projects : [];
    renderProjectsList(currentProjects);

    const skills = Array.isArray(data.skills) ? data.skills : [];
    renderSkillsList(skills);
  } catch (err) {
    showStatus("Failed to load portfolio data.", true);
  }
}

function renderProjectsList(projects) {
  const container = document.getElementById("admin-projects-list");
  if (projects.length === 0) {
    container.innerHTML = `<p style="color:var(--muted);font-size:0.9rem;">No projects yet.</p>`;
    return;
  }

  container.innerHTML = projects
    .map(
      (p) => `
      <div class="item-card">
        <div class="item-info">
          <h3>${escapeHTML(p.title)}</h3>
          <p>${escapeHTML(p.description)}</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-edit" onclick="startEditProject(${p.id})">Edit</button>
          <button type="button" class="btn btn-danger" onclick="deleteProject(${p.id})">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

function renderSkillsList(skills) {
  const container = document.getElementById("admin-skills-list");
  if (skills.length === 0) {
    container.innerHTML = `<p style="color:var(--muted);font-size:0.9rem;">No skills yet.</p>`;
    return;
  }

  container.innerHTML = skills
    .map(
      (s) => `
      <div class="item-card">
        <div class="item-info">
          <h3>${escapeHTML(s.name)}</h3>
          <p>Level: ${escapeHTML(s.level)}</p>
        </div>
        <button type="button" class="btn btn-danger" onclick="deleteSkill(${s.id})">Delete</button>
      </div>
    `
    )
    .join("");
}

function startEditProject(id) {
  const proj = currentProjects.find((p) => p.id === id);
  if (!proj) return;

  document.getElementById("proj-id").value = proj.id;
  document.getElementById("proj-title").value = proj.title;
  document.getElementById("proj-link").value = proj.link === "#" ? "" : proj.link;
  document.getElementById("proj-desc").value = proj.description;

  document.getElementById("project-form-heading").textContent = `Edit Project #${proj.id}`;
  document.getElementById("proj-submit-btn").textContent = "Update Project";
  document.getElementById("proj-cancel-btn").hidden = false;
  document.getElementById("proj-title").focus();
}

function resetProjectForm() {
  document.getElementById("proj-id").value = "";
  document.getElementById("project-form").reset();
  document.getElementById("project-form-heading").textContent = "Add Project";
  document.getElementById("proj-submit-btn").textContent = "Add Project";
  document.getElementById("proj-cancel-btn").hidden = true;
}

async function deleteProject(id) {
  const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
  if (res.ok) {
    if (String(document.getElementById("proj-id").value) === String(id)) {
      resetProjectForm();
    }
    showStatus("Project deleted.");
    fetchAndRenderAdmin();
  } else {
    showStatus("Could not delete project.", true);
  }
}

async function deleteSkill(id) {
  const res = await fetch(`/api/skills/${id}`, { method: "DELETE" });
  if (res.ok) {
    showStatus("Skill deleted.");
    fetchAndRenderAdmin();
  } else {
    showStatus("Could not delete skill.", true);
  }
}

document.getElementById("profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const achievements = document
    .getElementById("prof-achievements")
    .value.split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const payload = {
    name: document.getElementById("prof-name").value.trim(),
    title: document.getElementById("prof-title").value.trim(),
    bio: document.getElementById("prof-bio").value.trim(),
    achievements,
  };

  const res = await fetch("/api/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    showStatus("Profile updated.");
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to update profile.", true);
  }
});

document.getElementById("project-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = document.getElementById("proj-id").value;
  const payload = {
    title: document.getElementById("proj-title").value.trim(),
    link: document.getElementById("proj-link").value.trim() || "#",
    description: document.getElementById("proj-desc").value.trim(),
  };

  const url = editId ? `/api/projects/${editId}` : "/api/projects";
  const method = editId ? "PUT" : "POST";

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    showStatus(editId ? "Project updated." : "Project added.");
    resetProjectForm();
    fetchAndRenderAdmin();
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to save project.", true);
  }
});

document.getElementById("proj-cancel-btn").addEventListener("click", resetProjectForm);

document.getElementById("skill-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById("skill-name").value.trim(),
    level: document.getElementById("skill-level").value,
  };

  const res = await fetch("/api/skills", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    document.getElementById("skill-form").reset();
    showStatus("Skill added.");
    fetchAndRenderAdmin();
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to add skill.", true);
  }
});

document.addEventListener("DOMContentLoaded", fetchAndRenderAdmin);
