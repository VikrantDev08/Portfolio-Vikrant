function escapeHTML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function sanitizeURL(url) {
    const trimmed = String(url || "").trim();
    if (!trimmed) return "#";
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
        return trimmed;
    }
    return "#";
}

async function loadPortfolio() {
    try {
        const response = await fetch("/api/portfolio");
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        const profile = data.profile || {};
        const projects = Array.isArray(data.projects) ? data.projects : [];
        const skills = Array.isArray(data.skills) ? data.skills : [];
        const achievements = Array.isArray(profile.achievements) ? profile.achievements : [];

        document.getElementById("profile-name").textContent = profile.name || "Portfolio";
        document.getElementById("profile-title").textContent = profile.title || "";
        document.getElementById("profile-bio").textContent = profile.bio || "";

        const projectsContainer = document.getElementById("projects-container");
        if (projects.length === 0) {
            projectsContainer.innerHTML = `<div class="card"><p>No projects added yet.</p></div>`;
        } else {
            projectsContainer.innerHTML = projects
                .map(
                    (project) => `
                <article class="card">
                    <h3>${escapeHTML(project.title)}</h3>
                    <p>${escapeHTML(project.description)}</p>
                    <a href="${escapeHTML(sanitizeURL(project.link))}" target="_blank" rel="noopener noreferrer">View Project &rarr;</a>
                </article>
            `
                )
                .join("");
        }

        const skillsContainer = document.getElementById("skills-container");
        if (skills.length === 0) {
            skillsContainer.innerHTML = `<li class="pill">No skills listed yet</li>`;
        } else {
            skillsContainer.innerHTML = skills
                .map(
                    (skill) => `
                <li class="pill">${escapeHTML(skill.name)}<span>${escapeHTML(skill.level)}</span></li>
            `
                )
                .join("");
        }

        const achievementsContainer = document.getElementById("achievements-container");
        if (achievements.length === 0) {
            achievementsContainer.innerHTML = `<li>No achievements listed yet.</li>`;
        } else {
            achievementsContainer.innerHTML = achievements
                .map((item) => `<li>${escapeHTML(item)}</li>`)
                .join("");
        }
    } catch (error) {
        console.error("Failed to load portfolio:", error);
        document.getElementById("profile-bio").textContent =
            "Could not load portfolio data from the API.";
    }
}

document.addEventListener("DOMContentLoaded", loadPortfolio);
