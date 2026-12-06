// --- Settings (in minutes) ---
let workMins = 25;
let breakMins = 5;
let longBreakMins = 15;

// --- State ---
let mode = "work";          // "work" | "break"
let session = 1;
let remaining = workMins * 60;   // seconds left
let timerId = null;
let endTime = null;

// --- DOM ---
const timeEl = document.getElementById("time");
const modeEl = document.getElementById("mode");
const sessionEl = document.getElementById("session");

function formatTime(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function render() {
  const label = mode === "work" ? "Focus" : "Break";
  timeEl.textContent = formatTime(remaining);
  modeEl.textContent = label;
  sessionEl.textContent = `Session ${session}`;
  document.title = `(${formatTime(remaining)}) ${label}`;   // stretch: tab title
  document.body.classList.toggle("break", mode === "break");
}

render();

function tick() {
  remaining = Math.round((endTime - Date.now()) / 1000);

  if (remaining <= 0) {
    switchMode();
    return;
  }
  render();
}

function start() {
  if (timerId) return;                       // already running, ignore extra clicks
  initAudio();                               // see step 7; needs a user click
  endTime = Date.now() + remaining * 1000;
  timerId = setInterval(tick, 250);          // check often so display stays accurate
}

function pause() {
  clearInterval(timerId);
  timerId = null;
}

function reset() {
  pause();
  mode = "work";
  session = 1;
  remaining = workMins * 60;
  render();
}

document.getElementById("start").addEventListener("click", start);
document.getElementById("pause").addEventListener("click", pause);
document.getElementById("reset").addEventListener("click", reset);

function durationFor(m) {
  if (m === "work") return workMins * 60;
  // Stretch: long break after every 4th session
  return (session % 4 === 0 ? longBreakMins : breakMins) * 60;
}

function switchMode() {
  playBeep();

  if (mode === "work") {
    mode = "break";
  } else {
    mode = "work";
    session++;          // a new session begins when a break ends
  }

  remaining = durationFor(mode);
  endTime = Date.now() + remaining * 1000;   // keep the interval running
  render();
}

let audioCtx = null;

function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playBeep() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.6);
}

function readSettings() {
  workMins = Math.max(1, Number(document.getElementById("workInput").value) || 25);
  breakMins = Math.max(1, Number(document.getElementById("breakInput").value) || 5);
  longBreakMins = Math.max(1, Number(document.getElementById("longInput").value) || 15);

  if (!timerId) {                 // don't yank time away mid-session
    remaining = durationFor(mode);
    render();
  }
}

["workInput", "breakInput", "longInput"].forEach(id =>
  document.getElementById(id).addEventListener("change", readSettings)
);