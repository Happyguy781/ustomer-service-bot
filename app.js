const STORAGE_KEYS = {
  events: "playroom.events.v1",
  registrations: "playroom.registrations.v1",
  scores: "playroom.scores.v1"
};
const ADMIN_PASSWORD = "12334";
const DEFAULT_EVENTS = [
  { id: "event-neon", name: "Neon Reflex Rally", game: "Click Dash", date: "2026-12-18", prize: "Arcade champion badge" },
  { id: "event-weekend", name: "Weekend Warm-Up", game: "Click Dash", date: "2026-12-20", prize: "Featured on the scoreboard" },
  { id: "event-showdown", name: "Winter Showdown", game: "Click Dash", date: "2026-12-27", prize: "The bragging rights" }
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
let scores = loadData(STORAGE_KEYS.scores, []);
let selectedEventId = null;
let activeEvent = null;
let remainingTime = 20;
let currentScore = 0;
let gameTimer = null;

const contestList = document.querySelector("#contest-list");
const signupDialog = document.querySelector("#signup-dialog");
const adminDialog = document.querySelector("#admin-dialog");
const gameSection = document.querySelector("#game-section");
const target = document.querySelector("#game-target");

function saveAll() {
  localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(registrations));
  localStorage.setItem(STORAGE_KEYS.scores, JSON.stringify(scores));
}

function dateLabel(dateValue) {
  const date = new Date(`${dateValue}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "DATE TBC";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date).toUpperCase();
}

function getRegistration(eventId) {
  return registrations.find((registration) => registration.eventId === eventId);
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
      ? `<button class="button button-dark card-action" type="button" data-play="${event.id}">Play contest <span aria-hidden="true">→</span></button>`
      : `<button class="button button-dark card-action" type="button" data-register="${event.id}">Join contest <span aria-hidden="true">→</span></button>`;
    return `<article class="contest-card">
      <div class="card-top"><div class="card-date"><span>${dateLabel(event.date)}</span><span>OPEN ENTRY</span></div><h3>${escapeHTML(event.name)}</h3></div>
      <div class="card-content"><div class="card-details"><span>GAME<strong>${escapeHTML(event.game)}</strong></span><span>PRIZE<strong>${escapeHTML(event.prize)}</strong></span><span>PLAYERS<strong>${registrations.filter((item) => item.eventId === event.id).length}</strong></span></div>${action}</div>
    </article>`;
  }).join("");
  renderAdminEvents();
}

function renderScores() {
  const scoreboard = document.querySelector("#scoreboard");
  const rankedScores = [...scores].sort((a, b) => b.score - a.score || a.createdAt - b.createdAt).slice(0, 8);
  scoreboard.innerHTML = rankedScores.length
    ? rankedScores.map((entry, index) => `<div class="score-row"><span class="score-rank">${String(index + 1).padStart(2, "0")}</span><span class="score-name">${escapeHTML(entry.name)}<span class="score-game">${escapeHTML(entry.eventName)}</span></span><span class="score-points">${entry.score} HITS</span></div>`).join("")
    : '<p class="score-empty">No scores yet. Register for a contest and claim the first spot.</p>';
}

function renderAdminEvents() {
  const list = document.querySelector("#admin-events");
  if (!list) return;
  list.innerHTML = events.map((event) => `<div class="admin-event-row"><span>${escapeHTML(event.name)}<small>${dateLabel(event.date)} · ${escapeHTML(event.game)}</small></span><button class="delete-event" type="button" data-delete="${event.id}">Remove</button></div>`).join("");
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

function launchGame(eventId) {
  activeEvent = events.find((event) => event.id === eventId);
  const player = getRegistration(eventId);
  if (!activeEvent || !player) return;
  document.querySelector("#game-title").textContent = activeEvent.game;
  gameSection.hidden = false;
  document.querySelector("#game-intro").hidden = false;
  document.querySelector("#game-result").hidden = true;
  target.hidden = true;
  document.querySelector("#game-time").textContent = "20";
  document.querySelector("#game-score").textContent = "0";
  gameSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function moveTarget() {
  const board = document.querySelector("#game-board");
  const bounds = board.getBoundingClientRect();
  const padding = 72;
  target.style.left = `${padding + Math.random() * Math.max(0, bounds.width - padding * 2)}px`;
  target.style.top = `${75 + Math.random() * Math.max(0, bounds.height - 150)}px`;
}

function finishRound() {
  clearInterval(gameTimer);
  gameTimer = null;
  target.hidden = true;
  document.querySelector("#game-result").hidden = false;
  document.querySelector("#result-score").textContent = `${currentScore} ${currentScore === 1 ? "hit" : "hits"}`;
  document.querySelector("#result-copy").textContent = `Nice round, ${getRegistration(activeEvent.id).name}. Your score is on the board.`;
  scores.push({ name: getRegistration(activeEvent.id).name, eventId: activeEvent.id, eventName: activeEvent.name, score: currentScore, createdAt: Date.now() });
  saveAll();
  renderScores();
}

function startRound() {
  clearInterval(gameTimer);
  currentScore = 0;
  remainingTime = 20;
  document.querySelector("#game-score").textContent = currentScore;
  document.querySelector("#game-time").textContent = remainingTime;
  document.querySelector("#game-intro").hidden = true;
  document.querySelector("#game-result").hidden = true;
  target.hidden = false;
  moveTarget();
  gameTimer = setInterval(() => {
    remainingTime -= 1;
    document.querySelector("#game-time").textContent = remainingTime;
    if (remainingTime <= 0) finishRound();
  }, 1000);
}

contestList.addEventListener("click", (event) => {
  const registerButton = event.target.closest("[data-register]");
  const playButton = event.target.closest("[data-play]");
  if (registerButton) openSignup(registerButton.dataset.register);
  if (playButton) launchGame(playButton.dataset.play);
});

document.querySelector("#signup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const name = String(formData.get("name")).trim();
  const email = String(formData.get("email")).trim().toLowerCase();
  if (!selectedEventId || !name || !email) return;
  const existing = registrations.find((registration) => registration.eventId === selectedEventId && registration.email === email);
  if (existing) {
    document.querySelector("#signup-message").textContent = "That email is already registered for this contest.";
    return;
  }
  registrations.push({ eventId: selectedEventId, name, email });
  saveAll();
  renderEvents();
  signupDialog.close();
  launchGame(selectedEventId);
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
  events.push({
    id: `event-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    name: String(formData.get("name") || document.querySelector("#event-name").value).trim(),
    game: document.querySelector("#event-game").value.trim(),
    date: document.querySelector("#event-date").value,
    prize: document.querySelector("#event-prize").value.trim()
  });
  saveAll();
  renderEvents();
  form.reset();
});

document.querySelector("#admin-events").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-delete]");
  if (!removeButton) return;
  const eventId = removeButton.dataset.delete;
  events = events.filter((item) => item.id !== eventId);
  registrations = registrations.filter((item) => item.eventId !== eventId);
  scores = scores.filter((item) => item.eventId !== eventId);
  saveAll();
  renderEvents();
  renderScores();
});

document.querySelector("#start-game").addEventListener("click", startRound);
document.querySelector("#play-again").addEventListener("click", startRound);
target.addEventListener("click", () => {
  currentScore += 1;
  document.querySelector("#game-score").textContent = currentScore;
  moveTarget();
});
document.querySelector("#close-game").addEventListener("click", () => {
  clearInterval(gameTimer);
  gameTimer = null;
  gameSection.hidden = true;
});

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => document.querySelector(`#${button.dataset.close}`).close());
});

renderEvents();
renderScores();