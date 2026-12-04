"use strict";
// LIVE / EVIL — every shown word reverses into a different real word.
// The clue always describes the reversed answer, never the shown word.
const ROUNDS = [
  ["GOD", "a loyal pet that fetches"],
  ["WAR", "uncooked, like sushi-grade tuna"],
  ["MUG", "chewing gum's whole job"],
  ["NAP", "where soup gets served"],
  ["TAP", "a gentle touch on the shoulder"],
  ["STAR", "rodents a cat dreams about"],
  ["STOP", "cooking vessels on a stove"],
  ["LOOP", "where you swim laps"],
  ["MOOD", "the fate of a cursed pirate"],
  ["KEEP", "a quick look through a keyhole"],
  ["TIME", "to give off, like a smell"],
  ["PART", "a snare that catches mice"],
  ["FLOW", "it howls at the moon"],
  ["EDIT", "the ocean coming in"],
  ["LIAR", "a train runs on it"],
  ["LAGER", "fit for a king or queen"],
  ["SMART", "streetcars in old cities"],
  ["DRAWER", "what the winner takes home"],
  ["REPAID", "a baby wears one"],
  ["STRESSED", "cake, pie and ice cream"],
];
// Difficulty curve: early flips are 3-letter gifts (GOD/DOG), the finale
// is the 8-letter STRESSED/DESSERTS pair the whole game is named around.
const $ = (id) => document.getElementById(id);
const state = {
  round: 0, score: 0, streak: 0, bestStreak: 0, lives: 3,
  correct: 0, timer: null, deadline: 0, locked: false, history: [],
};

function reverse(word) { return word.split("").reverse().join(""); }
function timeFor(round) { return Math.max(9000, 20000 - round * 550); }

function renderHud() {
  $("hud-round").textContent = Math.min(state.round + 1, 20) + "/20";
  $("hud-score").textContent = state.score;
  $("hud-streak").textContent = state.streak;
  $("hud-lives").textContent = "♥".repeat(Math.max(0, state.lives)) || "—";
  const bar = $("progress");
  bar.innerHTML = "";
  ROUNDS.forEach((_, i) => {
    const cell = document.createElement("i");
    if (i < state.history.length) cell.className = state.history[i] ? "done" : "missed";
    else if (i === state.round) cell.className = "now";
    bar.appendChild(cell);
  });
}

function showRound() {
  state.locked = false;
  const [word, clue] = ROUNDS[state.round];
  $("tiles").innerHTML = word.split("").map((c) => `<span>${c}</span>`).join("");
  $("clue").innerHTML = `Backwards, it means: <b>${clue}</b> (${word.length} letters)`;
  $("feedback").textContent = "";
  $("feedback").className = "feedback";
  $("answer").value = "";
  $("answer").focus();
  renderHud();
  const total = timeFor(state.round);
  state.deadline = Date.now() + total;
  clearInterval(state.timer);
  state.timer = setInterval(() => {
    const left = state.deadline - Date.now();
    const pct = Math.max(0, (left / total) * 100);
    $("timer-bar").style.width = pct + "%";
    $("timer-bar").className = pct < 30 ? "low" : "";
    if (left <= 0) settle(false, "Time! ");
  }, 100);
}

function settle(ok, prefix) {
  if (state.locked) return;
  state.locked = true;
  clearInterval(state.timer);
  const [word] = ROUNDS[state.round];
  const answer = reverse(word);
  state.history.push(ok);
  if (ok) {
    state.correct += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const speedBonus = Math.round(Math.max(0, state.deadline - Date.now()) / 200);
    const gained = 100 + speedBonus + (state.streak - 1) * 25;
    state.score += gained;
    $("feedback").textContent = `${prefix}${word} ⇄ ${answer} — +${gained} points`;
    $("feedback").className = "feedback good";
  } else {
    state.streak = 0;
    state.lives -= 1;
    $("feedback").textContent = `${prefix}It was ${word} ⇄ ${answer}.`;
    $("feedback").className = "feedback bad";
  }
  $("tiles").innerHTML = answer.split("")
    .map((c) => `<span class="revealed">${c}</span>`).join("");
  renderHud();
  setTimeout(() => {
    state.round += 1;
    if (state.lives <= 0 || state.round >= ROUNDS.length) showFinal();
    else showRound();
  }, 1500);
}

function showFinal() {
  clearInterval(state.timer);
  $("play").classList.add("hidden");
  $("final").classList.remove("hidden");
  const won = state.correct >= 14;
  $("final-title").textContent = won
    ? "You read the world backwards — and it made sense."
    : "The words flipped you this time.";
  $("final-stats").innerHTML =
    `<div><b>${state.score}</b><span>SCORE</span></div>` +
    `<div><b>${state.correct}/20</b><span>FLIPPED</span></div>` +
    `<div><b>${state.bestStreak}</b><span>BEST STREAK</span></div>` +
    `<div><b>${Math.max(0, state.lives)}</b><span>LIVES LEFT</span></div>`;
  $("final-flips").innerHTML = ROUNDS
    .map(([w], i) => state.history[i] ? `${w} ⇄ <b>${reverse(w)}</b>` : "")
    .filter(Boolean).join(" · ");
  renderHud();
}

function startGame() {
  Object.assign(state, {
    round: 0, score: 0, streak: 0, bestStreak: 0,
    lives: 3, correct: 0, history: [], locked: false,
  });
  $("howto").classList.add("hidden");
  $("final").classList.add("hidden");
  $("play").classList.remove("hidden");
  showRound();
}

$("start-btn").addEventListener("click", startGame);
$("again-btn").addEventListener("click", startGame);
$("answer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.locked) return;
  const guess = $("answer").value.trim().toUpperCase();
  const answer = reverse(ROUNDS[state.round][0]);
  if (guess === answer) settle(true, "Flipped! ");
  else {
    state.score = Math.max(0, state.score - 20);
    $("feedback").textContent = guess
      ? `“${guess}” is not the flip. −20, try again.`
      : "Type the backwards word first.";
    $("feedback").className = "feedback bad";
    renderHud();
  }
});
$("hint-btn").addEventListener("click", () => {
  if (state.locked) return;
  const answer = reverse(ROUNDS[state.round][0]);
  state.score = Math.max(0, state.score - 30);
  $("feedback").textContent = `Hint: it starts with ${answer[0]} and ends with ${answer[answer.length - 1]}.`;
  $("feedback").className = "feedback";
  renderHud();
  $("answer").focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "h" && document.activeElement !== $("answer")) {
    $("hint-btn").click();
  }
});
renderHud();
