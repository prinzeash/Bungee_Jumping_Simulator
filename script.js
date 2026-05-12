const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const tableBody = document.getElementById("table-body");
const timeDisplay = document.getElementById("time");

const playBtn = document.getElementById("play");
const pauseBtn = document.getElementById("pause");
const resetBtn = document.getElementById("reset");

// safety UI
const maxGEl = document.getElementById("maxG");
const lowestEl = document.getElementById("lowestPoint");
const strainEl = document.getElementById("strain");
const safeStatusEl = document.getElementById("safeStatus");

const dt = 0.1;

let data = [];
let frame = 0;
let running = false;
let anim = null;

let simHeight = 60;

// =====================
// SIMULATION
// =====================
function simulate(p) {
  data = [];

  const m = p.mass;
  const C = p.C;
  const g = p.a;

  const E = p.E;
  const A = p.A;
  const L = p.L;

  const k = (E * A) / L;

  const H = p.height;
  const jumperH = p.jumperHeight;

  simHeight = H + jumperH;

  const transition = H - L;
  const equilibrium = transition - (m * Math.abs(g)) / k;

  let t = 0;
  let x = H + jumperH;
  let v = 0;

  let maxG = 0;
  let lowest = x;
  let maxExt = 0;

  for (let i = 0; i < 2000; i++) {
    let a;

    if (x > transition) {
      a = g - (C / m) * v * Math.abs(v);
    } else {
      a = (-C * v * Math.abs(v) - k * (x - equilibrium)) / m;
    }

    v += a * dt;
    x += v * dt;
    t += dt;

    maxG = Math.max(maxG, Math.abs(a) / 9.81);
    lowest = Math.min(lowest, x);
    maxExt = Math.max(maxExt, transition - x);

    data.push({ t, x, v, a });

    if (x <= 0) break;
  }

  frame = 0;
  running = false;
  playBtn.disabled = false;

  updateSafety(maxG, lowest, maxExt, L);
  renderTable();

  // 🔥 FIX: ALWAYS DRAW FIRST FRAME
  draw(data[0].x, data[0].t);
}

// =====================
// SAFETY
// =====================
function updateSafety(maxG, lowest, maxExt, L) {
  const strain = (maxExt / L) * 100;

  const safe =
    lowest >= 3 &&
    maxG <= 3 &&
    strain <= 400;

  maxGEl.textContent = maxG.toFixed(2) + " g";
  lowestEl.textContent = lowest.toFixed(2) + " m";
  strainEl.textContent = strain.toFixed(1) + "%";

  safeStatusEl.textContent = safe ? "SAFE" : "UNSAFE";
  safeStatusEl.style.color = safe ? "#4caf50" : "#ff5252";
}

// =====================
// DRAW
// =====================
function draw(x, t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const H = canvas.height;
  const drawH = H - 60;

  const norm = x / simHeight;
  const y = 30 + (1 - norm) * drawH;

  // grid
  ctx.strokeStyle = "#2a2f3a";
  ctx.fillStyle = "#8aa0b3";
  ctx.font = "10px Arial";

  for (let i = 0; i <= 10; i++) {
    const gy = 30 + (i / 10) * drawH;

    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(canvas.width, gy);
    ctx.stroke();

    const m = ((1 - i / 10) * simHeight).toFixed(0);
    ctx.fillText(`${m}m`, 4, gy - 2);
  }

  // rope
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 30);
  ctx.lineTo(canvas.width / 2, y);
  ctx.strokeStyle = "#fff";
  ctx.stroke();

  // ball
  ctx.beginPath();
  ctx.arc(canvas.width / 2, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#4fc3f7";
  ctx.fill();

  timeDisplay.textContent = t.toFixed(2);
}

// =====================
// LOOP
// =====================
function loop() {
  if (!running) return;

  if (frame >= data.length) {
    running = false;
    playBtn.disabled = false;
    return;
  }

  const { x, t } = data[frame];

  draw(x, t);

  frame++;
  anim = requestAnimationFrame(loop);
}

// =====================
// TABLE
// =====================
function renderTable() {
  tableBody.innerHTML = "";

  for (let i = 0; i < Math.min(200, data.length); i++) {
    const r = data[i];

    tableBody.innerHTML += `
      <tr>
        <td>${r.t.toFixed(2)}</td>
        <td>${r.x.toFixed(2)}</td>
        <td>${r.v.toFixed(2)}</td>
        <td>${r.a.toFixed(2)}</td>
      </tr>
    `;
  }
}

// =====================
// BUTTONS (FIXED)
// =====================
playBtn.onclick = () => {
  if (running) return;
  running = true;
  playBtn.disabled = true;
  loop();
};

pauseBtn.onclick = () => {
  running = false;
  playBtn.disabled = false;
  cancelAnimationFrame(anim);
};

resetBtn.onclick = () => {
  running = false;
  playBtn.disabled = false;
  cancelAnimationFrame(anim);
  simulate(getParams());
};

// =====================
// PARAMS
// =====================
function getParams() {
  return {
    mass: +document.getElementById("mass").value,
    height: +document.getElementById("height").value,
    jumperHeight: +document.getElementById("jumperHeight").value,

    a: +document.getElementById("a").value,
    C: +document.getElementById("C").value,

    E: +document.getElementById("E").value,
    A: +document.getElementById("A").value,
    L: +document.getElementById("L").value
  };
}

// INIT (IMPORTANT)
simulate(getParams());