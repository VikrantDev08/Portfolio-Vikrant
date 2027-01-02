let currentProjects = [];
let currentSkills = [];
let currentAchievements = [];
let currentCertificates = [];

let editingProjectId = null;
let editingSkillId = null;
let editingAchievementIndex = null;
let editingCertificateId = null;

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showStatus(message, isError = false) {
  const banner = document.getElementById("admin-status") || document.getElementById("status-banner");
  if (!banner) return;
  banner.textContent = message;
  banner.style.color = isError ? "#fca5a5" : "#a7f3d0";
  banner.classList.toggle("error", isError);
  banner.classList.add("show");
  clearTimeout(window.__statusTimer);
  window.__statusTimer = setTimeout(() => {
    banner.classList.remove("show");
  }, 3200);
}

function handleUnauthorized(res) {
  if (res.status === 401) {
    window.location.href = "/admin/login";
    return true;
  }
  return false;
}

function ensureCancelButton(afterBtnId, cancelId, onClick) {
  const anchor = document.getElementById(afterBtnId);
  if (!anchor || !anchor.parentElement) return null;
  let btn = document.getElementById(cancelId);
  if (!btn) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = cancelId;
    btn.className = "btn";
    btn.textContent = "Cancel";
    btn.addEventListener("click", onClick);
    anchor.insertAdjacentElement("afterend", btn);
  }
  return btn;
}

function syncFormModes() {
  const projBtn = document.getElementById("add-project-btn");
  const projCancel = ensureCancelButton("add-project-btn", "cancel-project-btn", resetProjectEdit);
  if (projBtn) projBtn.textContent = editingProjectId ? "Update Project" : "+ Add Project";
  if (projCancel) projCancel.hidden = !editingProjectId;

  const skillBtn = document.getElementById("add-skill-btn");
  const skillCancel = ensureCancelButton("add-skill-btn", "cancel-skill-btn", resetSkillEdit);
  if (skillBtn) skillBtn.textContent = editingSkillId ? "Update Skill" : "+ Add Skill";
  if (skillCancel) skillCancel.hidden = !editingSkillId;

  const achBtn = document.getElementById("add-ach-btn");
  const achCancel = ensureCancelButton("add-ach-btn", "cancel-ach-btn", resetAchievementEdit);
  if (achBtn) achBtn.textContent = editingAchievementIndex !== null ? "Update Achievement" : "+ Add Achievement";
  if (achCancel) achCancel.hidden = editingAchievementIndex === null;

  const certBtn = document.getElementById("add-cert-btn");
  const certCancel = ensureCancelButton("add-cert-btn", "cancel-cert-btn", resetCertificateEdit);
  if (certBtn) certBtn.textContent = editingCertificateId ? "Update Certificate" : "+ Add Certificate";
  if (certCancel) certCancel.hidden = !editingCertificateId;
}

function resetProjectEdit() {
  editingProjectId = null;
  const titleEl = document.getElementById("proj-title");
  const descEl = document.getElementById("proj-desc");
  const linkEl = document.getElementById("proj-link");
  if (titleEl) titleEl.value = "";
  if (descEl) descEl.value = "";
  if (linkEl) linkEl.value = "";
  syncFormModes();
}

function resetSkillEdit() {
  editingSkillId = null;
  const nameEl = document.getElementById("skill-name");
  const iconEl = document.getElementById("skill-icon");
  if (nameEl) nameEl.value = "";
  if (iconEl) iconEl.value = "c";
  syncFormModes();
}

function resetAchievementEdit() {
  editingAchievementIndex = null;
  const input = document.getElementById("ach-text");
  if (input) input.value = "";
  syncFormModes();
}

function resetCertificateEdit() {
  editingCertificateId = null;
  const titleEl = document.getElementById("cert-title");
  const issuerEl = document.getElementById("cert-issuer");
  const urlEl = document.getElementById("cert-url");
  if (titleEl) titleEl.value = "";
  if (issuerEl) issuerEl.value = "";
  if (urlEl) urlEl.value = "";
  syncFormModes();
}

async function fetchAndRenderAdmin() {
  try {
    const res = await fetch("/api/portfolio");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const profile = data.profile || {};
    const nameEl = document.getElementById("admin-name");
    const titleEl = document.getElementById("admin-title");
    const bioEl = document.getElementById("admin-bio");

    if (nameEl) nameEl.value = profile.name || "";
    if (titleEl) titleEl.value = profile.title || "";
    if (bioEl) bioEl.value = profile.bio || "";

    currentAchievements = Array.isArray(profile.achievements) ? [...profile.achievements] : [];
    currentProjects = Array.isArray(data.projects) ? data.projects : [];
    currentSkills = Array.isArray(data.skills) ? data.skills : [];
    currentCertificates = Array.isArray(data.certificates) ? data.certificates : [];

    renderProjectsList(currentProjects);
    renderSkillsList(currentSkills);
    renderAchievementsList(currentAchievements);
    renderCertificatesList(currentCertificates);
    syncFormModes();
    showStatus("Loaded from database.");
  } catch (err) {
    showStatus("Failed to load portfolio data.", true);
  }
}

function renderProjectsList(projects) {
  const container = document.getElementById("admin-projects-list");
  if (!container) return;
  if (projects.length === 0) {
    container.innerHTML = `<div class="item-row"><span>No projects yet.</span></div>`;
    return;
  }

  container.innerHTML = projects
    .map(
      (p) => `
      <div class="item-row">
        <div>
          <strong>${escapeHTML(p.title)}</strong>
          <div style="font-size:0.85rem;opacity:0.75;">${escapeHTML(p.description)}</div>
        </div>
        <div class="btn-row" style="margin:0;">
          <button type="button" class="btn" data-edit-project="${escapeHTML(p.id)}">Edit</button>
          <button type="button" class="btn" data-delete-project="${escapeHTML(p.id)}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

function renderSkillsList(skills) {
  const container = document.getElementById("admin-skills-list");
  if (!container) return;
  if (skills.length === 0) {
    container.innerHTML = `<div class="item-row"><span>No skills yet.</span></div>`;
    return;
  }

  container.innerHTML = skills
    .map(
      (s) => `
      <div class="item-row">
        <div>
          <strong>${escapeHTML(s.name)}</strong>
          <div style="font-size:0.82rem;opacity:0.72;">Icon: ${escapeHTML(s.icon_key || "c")}</div>
        </div>
        <div class="btn-row" style="margin:0;">
          <button type="button" class="btn" data-edit-skill="${escapeHTML(s.id)}">Edit</button>
          <button type="button" class="btn" data-delete-skill="${escapeHTML(s.id)}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

function renderAchievementsList(achievements) {
  const container = document.getElementById("admin-achievements-list");
  if (!container) return;
  if (achievements.length === 0) {
    container.innerHTML = `<div class="item-row"><span>No achievements yet.</span></div>`;
    return;
  }

  container.innerHTML = achievements
    .map(
      (text, idx) => `
      <div class="item-row">
        <span>${escapeHTML(text)}</span>
        <div class="btn-row" style="margin:0;">
          <button type="button" class="btn" data-edit-achievement="${idx}">Edit</button>
          <button type="button" class="btn" data-delete-achievement="${idx}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

function renderCertificatesList(certs) {
  const container = document.getElementById("admin-certificates-list");
  if (!container) return;
  if (certs.length === 0) {
    container.innerHTML = `<div class="item-row"><span>No certificates yet.</span></div>`;
    return;
  }

  container.innerHTML = certs
    .map(
      (c) => `
      <div class="item-row">
        <div>
          <strong>${escapeHTML(c.title)}</strong>
          <div style="font-size:0.85rem;opacity:0.75;">${escapeHTML(c.issuer || "")}</div>
        </div>
        <div class="btn-row" style="margin:0;">
          <button type="button" class="btn" data-edit-cert="${escapeHTML(c.id)}">Edit</button>
          <button type="button" class="btn" data-delete-cert="${escapeHTML(c.id)}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

async function saveProfileAndAchievements() {
  const name = (document.getElementById("admin-name")?.value || "").trim();
  const title = (document.getElementById("admin-title")?.value || "").trim();
  const bio = (document.getElementById("admin-bio")?.value || "").trim();

  if (!name || !bio) {
    showStatus("Name and bio are required.", true);
    return;
  }

  const res = await fetch("/api/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      title,
      bio,
      achievements: currentAchievements,
    }),
  });
  if (handleUnauthorized(res)) return;

  if (res.ok) {
    showStatus("Profile & achievements saved.");
    fetchAndRenderAdmin();
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to save profile.", true);
  }
}

async function submitProject() {
  const titleEl = document.getElementById("proj-title");
  const descEl = document.getElementById("proj-desc");
  const linkEl = document.getElementById("proj-link");

  const title = (titleEl?.value || "").trim();
  const description = (descEl?.value || "").trim();
  const link = (linkEl?.value || "").trim() || "#";

  if (!title || !description) {
    showStatus("Project title and description are required.", true);
    return;
  }

  const isUpdate = editingProjectId !== null;
  const url = isUpdate ? `/api/projects/${editingProjectId}` : "/api/projects";
  const method = isUpdate ? "PUT" : "POST";

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, description, link }),
  });
  if (handleUnauthorized(res)) return;

  if (res.ok) {
    resetProjectEdit();
    showStatus(isUpdate ? "Project updated." : "Project added.");
    fetchAndRenderAdmin();
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to save project.", true);
  }
}

async function submitSkill() {
  const nameEl = document.getElementById("skill-name");
  const iconEl = document.getElementById("skill-icon");
  const name = (nameEl?.value || "").trim();
  const icon_key = iconEl?.value || "c";

  if (!name) {
    showStatus("Skill name is required.", true);
    return;
  }

  const isUpdate = editingSkillId !== null;
  const url = isUpdate ? `/api/skills/${editingSkillId}` : "/api/skills";
  const method = isUpdate ? "PUT" : "POST";

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, icon_key }),
  });
  if (handleUnauthorized(res)) return;

  if (res.ok) {
    resetSkillEdit();
    showStatus(isUpdate ? "Skill updated." : "Skill added.");
    fetchAndRenderAdmin();
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to save skill.", true);
  }
}

async function submitAchievement() {
  const input = document.getElementById("ach-text");
  const text = (input?.value || "").trim();
  if (!text) {
    showStatus("Enter an achievement first.", true);
    return;
  }

  const isUpdate = editingAchievementIndex !== null;
  if (isUpdate) {
    currentAchievements[editingAchievementIndex] = text;
  } else {
    currentAchievements.push(text);
  }

  resetAchievementEdit();
  renderAchievementsList(currentAchievements);
  await saveProfileAndAchievements();
}

async function submitCertificate() {
  const titleEl = document.getElementById("cert-title");
  const issuerEl = document.getElementById("cert-issuer");
  const urlEl = document.getElementById("cert-url");

  const title = (titleEl?.value || "").trim();
  const issuer = (issuerEl?.value || "").trim();
  const url = (urlEl?.value || "").trim();

  if (!title) {
    showStatus("Certificate title is required.", true);
    return;
  }

  const isUpdate = editingCertificateId !== null;
  const endpoint = isUpdate ? `/api/certificates/${editingCertificateId}` : "/api/certificates";
  const method = isUpdate ? "PUT" : "POST";

  const res = await fetch(endpoint, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, issuer, url }),
  });
  if (handleUnauthorized(res)) return;

  if (res.ok) {
    resetCertificateEdit();
    showStatus(isUpdate ? "Certificate updated." : "Certificate added.");
    fetchAndRenderAdmin();
  } else {
    const err = await res.json().catch(() => ({}));
    showStatus(err.error || "Failed to save certificate.", true);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  syncFormModes();
  fetchAndRenderAdmin();

  document.getElementById("save-all-btn")?.addEventListener("click", saveProfileAndAchievements);
  document.getElementById("add-project-btn")?.addEventListener("click", submitProject);
  document.getElementById("add-skill-btn")?.addEventListener("click", submitSkill);
  document.getElementById("add-ach-btn")?.addEventListener("click", submitAchievement);
  document.getElementById("add-cert-btn")?.addEventListener("click", submitCertificate);

  document.addEventListener("click", async (e) => {
    const editProjId = e.target.closest("[data-edit-project]")?.dataset.editProject;
    if (editProjId) {
      const proj = currentProjects.find((p) => String(p.id) === String(editProjId));
      if (!proj) return;
      editingProjectId = proj.id;
      document.getElementById("proj-title").value = proj.title || "";
      document.getElementById("proj-desc").value = proj.description || "";
      document.getElementById("proj-link").value = proj.link === "#" ? "" : proj.link || "";
      syncFormModes();
      document.getElementById("proj-title")?.focus();
      return;
    }

    const editSkillId = e.target.closest("[data-edit-skill]")?.dataset.editSkill;
    if (editSkillId) {
      const skill = currentSkills.find((s) => String(s.id) === String(editSkillId));
      if (!skill) return;
      editingSkillId = skill.id;
      document.getElementById("skill-name").value = skill.name || "";
      document.getElementById("skill-icon").value = skill.icon_key || "c";
      syncFormModes();
      document.getElementById("skill-name")?.focus();
      return;
    }

    const editAchIdx = e.target.closest("[data-edit-achievement]")?.dataset.editAchievement;
    if (editAchIdx !== undefined) {
      const idx = Number(editAchIdx);
      if (Number.isNaN(idx) || currentAchievements[idx] === undefined) return;
      editingAchievementIndex = idx;
      document.getElementById("ach-text").value = currentAchievements[idx];
      syncFormModes();
      document.getElementById("ach-text")?.focus();
      return;
    }

    const editCertId = e.target.closest("[data-edit-cert]")?.dataset.editCert;
    if (editCertId) {
      const cert = currentCertificates.find((c) => String(c.id) === String(editCertId));
      if (!cert) return;
      editingCertificateId = cert.id;
      document.getElementById("cert-title").value = cert.title || "";
      document.getElementById("cert-issuer").value = cert.issuer || "";
      document.getElementById("cert-url").value = cert.url || "";
      syncFormModes();
      document.getElementById("cert-title")?.focus();
      return;
    }

    const projId = e.target.closest("[data-delete-project]")?.dataset.deleteProject;
    if (projId) {
      const res = await fetch(`/api/projects/${projId}`, { method: "DELETE" });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        if (String(editingProjectId) === String(projId)) resetProjectEdit();
        showStatus("Project deleted.");
        fetchAndRenderAdmin();
      } else {
        showStatus("Could not delete project.", true);
      }
      return;
    }

    const skillId = e.target.closest("[data-delete-skill]")?.dataset.deleteSkill;
    if (skillId) {
      const res = await fetch(`/api/skills/${skillId}`, { method: "DELETE" });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        if (String(editingSkillId) === String(skillId)) resetSkillEdit();
        showStatus("Skill deleted.");
        fetchAndRenderAdmin();
      } else {
        showStatus("Could not delete skill.", true);
      }
      return;
    }

    const achIdx = e.target.closest("[data-delete-achievement]")?.dataset.deleteAchievement;
    if (achIdx !== undefined) {
      const idx = Number(achIdx);
      currentAchievements.splice(idx, 1);
      if (editingAchievementIndex === idx) resetAchievementEdit();
      renderAchievementsList(currentAchievements);
      await saveProfileAndAchievements();
      return;
    }

    const certId = e.target.closest("[data-delete-cert]")?.dataset.deleteCert;
    if (certId) {
      const res = await fetch(`/api/certificates/${certId}`, { method: "DELETE" });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        if (String(editingCertificateId) === String(certId)) resetCertificateEdit();
        showStatus("Certificate deleted.");
        fetchAndRenderAdmin();
      } else {
        showStatus("Could not delete certificate.", true);
      }
    }
  });
});