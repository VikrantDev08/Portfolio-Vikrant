function escapeHTML(value) {
    return String(value ?? "")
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

function getSkillIcon(name) {
    const key = String(name || "").toLowerCase();
    if (key.includes("python")) {
        return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity="0.22"/><path d="M12 5a4 4 0 0 0-4 4v2h7v1.5H7.5A2.5 2.5 0 0 0 5 15v1a3 3 0 0 0 3 3h1v-2.5A2.5 2.5 0 0 1 11.5 14H15a3 3 0 0 0 3-3V9a4 4 0 0 0-4-4h-2Z"/></svg>`;
    }
    if (key.includes("html") || key.includes("css") || key.includes("js") || key.includes("javascript")) {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M15 9.5a4 4 0 1 0 0 5"/></svg>`;
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) {
        el.textContent = value;
    }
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
        const certificates = Array.isArray(data.certificates) ? data.certificates : [];

        setText("profile-name", profile.name || "Building from first principles");
        setText("profile-title", profile.title || "CSE Undergrad & Developer");
        setText("profile-bio", profile.bio || "");
        if (profile.bio) {
            setText("about-copy", profile.bio);
        }

        const projectsContainer = document.getElementById("projects-container");
        if (projectsContainer) {
            if (projects.length === 0) {
                projectsContainer.innerHTML = `<article class="card"><p>No projects added yet.</p></article>`;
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
        }

        const skillsContainer = document.getElementById("skills-container");
        if (skillsContainer) {
            if (skills.length === 0) {
                skillsContainer.innerHTML = `<li class="pill-item"><span class="skill-label">No skills listed yet</span></li>`;
            } else {
                skillsContainer.innerHTML = skills
                    .map((skill) => {
                        const cleanName = String(skill.name || "").replace(/\bintermediate\b/gi, "").trim();
                        return `
                    <li class="pill-item">
                        <span class="skill-logo">${getSkillIcon(cleanName)}</span>
                        <span class="skill-label">${escapeHTML(cleanName)}</span>
                    </li>
                `;
                    })
                    .join("");
            }
        }

        const achievementsContainer = document.getElementById("achievements-container");
        if (achievementsContainer) {
            if (achievements.length === 0) {
                achievementsContainer.innerHTML = `<li>No achievements listed yet.</li>`;
            } else {
                achievementsContainer.innerHTML = achievements
                    .map((item) => `<li>${escapeHTML(item)}</li>`)
                    .join("");
            }
        }

        const certsContainer = document.getElementById("certificates-container");
        if (certsContainer && certificates.length > 0) {
            certsContainer.innerHTML = certificates
                .map(
                    (cert) => `
                <article class="cert-card">
                    <h3>${escapeHTML(cert.title)}</h3>
                    <p>${escapeHTML(cert.issuer || "")}</p>
                    ${cert.url ? `<a href="${escapeHTML(sanitizeURL(cert.url))}" target="_blank" rel="noopener noreferrer">View Certificate &rarr;</a>` : ""}
                </article>
            `
                )
                .join("");
        }
    } catch (error) {
        console.error("Failed to load portfolio:", error);
        setText("profile-bio", "Could not load portfolio data from the API.");
    }
}

document.addEventListener("DOMContentLoaded", loadPortfolio);