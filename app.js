const STORAGE_KEYS = {
  events: "playroom.events.v2",
  registrations: "playroom.registrations.v2",
  playerEmail: "playroom.playerEmail.v1"
};
const ADMIN_PASSWORD = "12334";
const DEFAULT_EVENTS = [
  { id: "event-roblox", name: "Roblox Obby Challenge", game: "Roblox", mode: "Solo speed run", date: "2026-12-18", time: "18:00", prize: "Winner's choice", details: "The host will share the experience link and rules with registered players." },
  { id: "event-minecraft", name: "Minecraft Build Battle", game: "Minecraft", mode: "Solo build", date: "2026-12-20", time: "17:00", prize: "Featured build", details: "The host will send server details before the event." },
  { id: "event-valorant", name: "Valorant 5v5 Scrim", game: "Valorant", mode: "5v5 teams", date: "2026-12-27", time: "19:00", prize: "Community champion", details: "Register with your Riot ID. The host will coordinate teams and lobby details." }
];

const loadData = (key, fallback) => {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    return Array.isArray(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
};

let events = loadData(STORAGE_KEYS.events, DEFAULT_EVENTS);
let registrations = loadData(STORAGE_KEYS.registrations, []);
let currentPlayerEmail = localStorage.getItem(STORAGE_KEYS.playerEmail) || "";
let selectedEventId = null;

const contestList = document.querySelector("#contest-list");
const signupDialog = document.querySelector("#signup-dialog");
const adminDialog = document.querySelector("#admin-dialog");
const eventGameSelect = document.querySelector("#event-game");
const otherGameWrap = document.querySelector("#other-game-wrap");
const otherGameInput = document.querySelector("#event-other-game");

function saveAll() {
  localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(registrations));
  localStorage.setItem(STORAGE_KEYS.playerEmail, currentPlayerEmail);
}

function dateLabel(dateValue, timeValue) {
  const date = new Date(`${dateValue}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "DATE TBC";
  const dateText = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date).toUpperCase();
  if (!timeValue) return dateText;
  const time = new Date(`${dateValue}T${timeValue}`);
  const timeText = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(time);
  return `${dateText} · ${timeText}`;
}

function getRegistration(eventId, email = currentPlayerEmail) {
  return registrations.find((registration) => registration.eventId === eventId && registration.email === email);
}

function renderEvents() {
  document.querySelector("#event-count").textContent = events.length;
  document.querySelector("#heading-count").textContent = `(${events.length})`;
  if (!events.length) {
    contestList.innerHTML = '<div class="empty-state">No contests are open just yet. Check back soon.</div>';
    renderAdminEvents();
    return;
  }

  contestList.innerHTML = events.map((event) => {
    const registration = getRegistration(event.id);
    const action = registration
      ? '<button class="button button-dark card-action" type="button" disabled>You are registered</button>'
      : `<button class="button button-dark card-action" type="button" data-register="${event.id}">Join contest <span aria-hidden="true">→</span></button>`;
    return `<article class="contest-card">
      <div class="card-top"><div class="card-date"><span>${dateLabel(event.date, event.time)}</span><span>OPEN ENTRY</span></div><h3>${escapeHTML(event.name)}</h3></div>
      <div class="card-content"><div class="card-details"><span>GAME<strong>${escapeHTML(event.game)}</strong></span><span>FORMAT<strong>${escapeHTML(event.mode || "Open format")}</strong></span><span>ENTRIES<strong>${registrations.filter((item) => item.eventId === event.id).length}</strong></span></div>${event.details ? `<p class="card-notes">${escapeHTML(event.details)}</p>` : ""}<div class="card-prize">PRIZE <strong>${escapeHTML(event.prize)}</strong></div>${action}</div>
    </article>`;
  }).join("");
  renderAdminEvents();
}

function renderAdminEvents() {
  const list = document.querySelector("#admin-events");
  if (!list) return;
  list.innerHTML = events.length ? events.map((event) => {
    const entrants = registrations.filter((registration) => registration.eventId === event.id);
    const entrantRows = entrants.length
      ? entrants.map((entrant) => `<li>${escapeHTML(entrant.name)} · ${escapeHTML(entrant.gamerTag)} · ${escapeHTML(entrant.email)}</li>`).join("")
      : "<li>No entries yet.</li>";
    return `<article class="admin-event-card"><div class="admin-event-row"><span>${escapeHTML(event.name)}<small>${dateLabel(event.date, event.time)} · ${escapeHTML(event.game)} · ${escapeHTML(event.mode || "Open format")}</small></span><button class="delete-event" type="button" data-delete="${escapeHTML(event.id)}">Remove</button></div><details class="admin-entry-list"><summary>View entrants (${entrants.length})</summary><ul>${entrantRows}</ul></details></article>`;
  }).join("") : '<p class="score-empty">No contests added yet.</p>';
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function openSignup(eventId) {
  selectedEventId = eventId;
  const event = events.find((item) => item.id === eventId);
  if (!event) return;
  document.querySelector("#signup-event-name").textContent = event.name;
  document.querySelector("#signup-message").textContent = "";
  document.querySelector("#signup-form").reset();
  signupDialog.showModal();
  document.querySelector("#player-name").focus();
}

contestList.addEventListener("click", (event) => {
  const registerButton = event.target.closest("[data-register]");
  if (registerButton) openSignup(registerButton.dataset.register);
});

document.querySelector("#signup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const name = String(formData.get("name")).trim();
  const email = String(formData.get("email")).trim().toLowerCase();
  const gamerTag = String(formData.get("gamerTag")).trim();
  if (!selectedEventId || !name || !email || !gamerTag) return;
  if (!email.endsWith("@gmail.com")) {
    document.querySelector("#signup-message").textContent = "Please use a Gmail address ending in @gmail.com.";
    return;
  }
  const existing = registrations.find((registration) => registration.eventId === selectedEventId && registration.email === email);
  if (existing) {
    document.querySelector("#signup-message").textContent = "That email is already registered for this contest.";
    return;
  }
  registrations.push({ eventId: selectedEventId, name, email, gamerTag });
  currentPlayerEmail = email;
  saveAll();
  renderEvents();
  signupDialog.close();
});

document.querySelector("#admin-open").addEventListener("click", () => {
  document.querySelector("#admin-login-view").hidden = false;
  document.querySelector("#admin-manage-view").hidden = true;
  document.querySelector("#admin-message").textContent = "";
  document.querySelector("#admin-login-form").reset();
  adminDialog.showModal();
});

document.querySelector("#admin-login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const password = document.querySelector("#admin-password").value;
  if (password !== ADMIN_PASSWORD) {
    document.querySelector("#admin-message").textContent = "That password doesn't match.";
    return;
  }
  document.querySelector("#admin-login-view").hidden = true;
  document.querySelector("#admin-manage-view").hidden = false;
  renderAdminEvents();
});

document.querySelector("#admin-logout").addEventListener("click", () => {
  document.querySelector("#admin-login-view").hidden = false;
  document.querySelector("#admin-manage-view").hidden = true;
  document.querySelector("#admin-login-form").reset();
});

document.querySelector("#event-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const selectedGame = String(formData.get("game"));
  const otherGame = otherGameInput.value.trim();
  if (selectedGame === "Other" && !otherGame) {
    otherGameInput.focus();
    return;
  }
  events.push({
    id: `event-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    name: String(formData.get("name")).trim(),
    game: selectedGame === "Other" ? otherGame : selectedGame,
    mode: String(formData.get("mode")).trim(),
    date: String(formData.get("date")),
    time: String(formData.get("time")),
    prize: String(formData.get("prize")).trim(),
    details: String(formData.get("details")).trim()
  });
  saveAll();
  renderEvents();
  form.reset();
  updateOtherGameField();
});

function updateOtherGameField() {
  const isOther = eventGameSelect.value === "Other";
  otherGameWrap.hidden = !isOther;
  otherGameInput.required = isOther;
  if (!isOther) otherGameInput.value = "";
}

eventGameSelect.addEventListener("change", updateOtherGameField);

document.querySelector("#admin-events").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-delete]");
  if (!removeButton) return;
  const eventId = removeButton.dataset.delete;
  events = events.filter((item) => item.id !== eventId);
  registrations = registrations.filter((item) => item.eventId !== eventId);
  saveAll();
  renderEvents();
});

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => document.querySelector(`#${button.dataset.close}`).close());
});

updateOtherGameField();
renderEvents();
