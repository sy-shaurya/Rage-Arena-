
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");
const timerEl = document.getElementById("timer");
const playerHealthEl = document.getElementById("playerHealth");
const enemyHealthEl = document.getElementById("enemyHealth");
const statusEl = document.getElementById("status");
const messageEl = document.getElementById("fightMessage");
const roundLabel = document.getElementById("roundLabel");

let running = false;
let gameOver = false;
let round = 1;
let timeLeft = 99;
let lastTime = 0;
let shake = 0;
let particles = [];
let keys = {};
let mobile = {};
let messageTime = 0;
let aiCooldown = 0;
let audioContext = null;

function fighter(x, color, accent, facing) {
  return {
    x, y: 390, vx: 0,
    health: 100,
    color, accent, facing,
    attack: "",
    attackTime: 0,
    cooldown: 0,
    block: false,
    stun: 0,
    walk: 0,
    hitDone: false
  };
}

let player = fighter(260, "#171c28", "#d51d39", 1);
let enemy = fighter(700, "#22202b", "#a34aff", -1);

function resetRound() {
  player = fighter(260, "#171c28", "#d51d39", 1);
  enemy = fighter(700, "#22202b", "#a34aff", -1);

  timeLeft = 99;
  gameOver = false;
  particles = [];
  shake = 0;
  aiCooldown = 0;

  updateUI();
}

function startGame() {
  if (running) return;

  resetRound();
  running = true;

  overlay.classList.add("hidden");
  document.querySelector(".eyebrow").textContent =
    "WELCOME TO THE ARENA";
  document.querySelector(".overlay-content h1").innerHTML =
    'RAGE <span>ARENA</span>';
  document.querySelector(".overlay-content p").textContent =
    "ONLY THE STRONGEST SURVIVE.";
  startBtn.textContent = "ENTER THE ARENA";

  message("FIGHT!", 1.2);
  statusEl.textContent = "FIGHT IN PROGRESS";
}

startBtn.addEventListener("click", startGame);

function message(text, duration = 1) {
  messageEl.textContent = text;
  messageTime = duration;
}

function sound(frequency = 150, duration = 0.08) {
  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext || window.webkitAudioContext
      )();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.type = "sawtooth";
    osc.frequency.value = frequency;

    gain.gain.setValueAtTime(0.07, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.start();
    osc.stop(audioContext.currentTime + duration);
  } catch (e) {}
}

function updateUI() {
  playerHealthEl.style.width = player.health + "%";
  enemyHealthEl.style.width = enemy.health + "%";
  timerEl.textContent = Math.max(0, Math.ceil(timeLeft));
  roundLabel.textContent = "ROUND " + round;
}

function particlesAt(x, y, color, amount = 12) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 280;

    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.25 + Math.random() * 0.4,
      maxLife: 0.65,
      size: 2 + Math.random() * 5,
      color
    });
  }
}

function attack(f, type, target) {
  if (!running || gameOver) return;
  if (f.cooldown > 0 || f.stun > 0 || f.attackTime > 0) return;

  f.block = false;
  f.attack = type;
  f.hitDone = false;

  const data = {
    punch: {
      duration: 0.28,
      cooldown: 0.38,
      damage: 8,
      reach: 105
    },
    kick: {
      duration: 0.42,
      cooldown: 0.55,
      damage: 13,
      reach: 125
    },
    special: {
      duration: 0.62,
      cooldown: 1.2,
      damage: 21,
      reach: 175
    }
  }[type];

  f.attackTime = data.duration;
  f.cooldown = data.cooldown;

  sound(type === "special" ? 100 : 210);

  setTimeout(() => {
    if (!running || gameOver || f.hitDone) return;

    f.hitDone = true;

    const distance = Math.abs(target.x - f.x);

    if (distance < data.reach && target.health > 0) {
      let damage = data.damage;

      if (target.block) damage *= 0.2;

      target.health = Math.max(0, target.health - damage);
      target.stun = target.block ? 0.1 : 0.22;
      target.vx += f.facing * (target.block ? 60 : 180);

      particlesAt(
        (f.x + target.x) / 2,
        280,
        type === "special" ? "#ffb02e" : "#ff4555",
        type === "special" ? 28 : 15
      );

      shake = type === "special" ? 13 : 7;
      sound(target.block ? 90 : 65, 0.12);

      if (type === "special") {
        message("RAGE STRIKE!", 0.5);
      }

      updateUI();

      if (target.health <= 0) {
        endRound(f);
      }
    }
  }, data.duration * 350);
}

function endRound(winner) {
  if (gameOver) return;

  gameOver = true;
  running = false;

  const won = winner === player;

  message(won ? "K.O. — VICTORY!" : "K.O. — DEFEAT!", 5);

  statusEl.textContent = won
    ? "YOU WON THE ROUND!"
    : "CPU WON THE ROUND!";

  setTimeout(() => {
    overlay.classList.remove("hidden");

    document.querySelector(".eyebrow").textContent =
      won ? "CHAMPION OF THE ARENA" : "THE FIGHT IS OVER";

    document.querySelector(".overlay-content h1").innerHTML =
      won ? "YOU <span>WIN</span>" : "YOU <span>LOSE</span>";

    document.querySelector(".overlay-content p").textContent =
      "ROUND " + round + " COMPLETE";

    startBtn.textContent = "FIGHT AGAIN";
  }, 900);
}

function updateFighter(f, dt) {
  f.cooldown = Math.max(0, f.cooldown - dt);
  f.attackTime = Math.max(0, f.attackTime - dt);
  f.stun = Math.max(0, f.stun - dt);

  f.x += f.vx * dt;
  f.vx *= Math.pow(0.04, dt);

  f.x = Math.max(65, Math.min(W - 65, f.x));
}

function playerUpdate(dt) {
  if (!running || gameOver) return;

  const left = keys["a"] || keys["arrowleft"] || mobile.left;
  const right = keys["d"] || keys["arrowright"] || mobile.right;

  player.block = !!(
    keys["s"] || keys["arrowdown"] || mobile.block
  );

  if (player.stun <= 0 && player.attackTime <= 0) {
    if (left) {
      player.x -= 260 * dt;
      player.walk += dt * 12;
      player.facing = -1;
    }

    if (right) {
      player.x += 260 * dt;
      player.walk += dt * 12;
      player.facing = 1;
    }
  }

  if (player.attackTime > 0) {
    player.block = false;
  }

  updateFighter(player, dt);
}

function enemyUpdate(dt) {
  if (!running || gameOver) return;

  const distance = player.x - enemy.x;
  const absDistance = Math.abs(distance);

  enemy.facing = distance < 0 ? -1 : 1;
  aiCooldown -= dt;

  if (enemy.stun <= 0 && enemy.attackTime <= 0) {
    if (absDistance > 125) {
      enemy.x += Math.sign(distance) * 125 * dt;
      enemy.walk += dt * 9;
      enemy.block = false;
    } else {
      enemy.block = player.attackTime > 0 && Math.random() > 0.4;

      if (aiCooldown <= 0) {
        const roll = Math.random();

        if (roll < 0.55) {
          attack(enemy, "punch", player);
        } else if (roll < 0.85) {
          attack(enemy, "kick", player);
        } else {
          attack(enemy, "special", player);
        }

        aiCooldown = 0.65 + Math.random() * 0.7;
      }
    }
  }

  updateFighter(enemy, dt);
}

function update(dt) {
  if (messageTime > 0) {
    messageTime -= dt;
    if (messageTime <= 0) messageEl.textContent = "";
  }

  if (!running || gameOver) return;

  timeLeft -= dt;

  if (timeLeft <= 0) {
    timeLeft = 0;

    endRound(
      player.health >= enemy.health ? player : enemy
    );

    return;
  }

  playerUpdate(dt);
  enemyUpdate(dt);

  const distance = enemy.x - player.x;

  if (distance < 65 && distance > 0) {
    player.x -= 2;
    enemy.x += 2;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 400 * dt;
    p.life -= dt;

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  shake = Math.max(0, shake - dt * 35);

  updateUI();
}

// ======================================
// GRAPHICS
// ======================================

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);

  gradient.addColorStop(0, "#1d1421");
  gradient.addColorStop(0.55, "#38212a");
  gradient.addColorStop(1, "#100d12");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Arena spotlights
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 195;

    const light = ctx.createRadialGradient(
      x, 60, 5, x, 60, 230
    );

    light.addColorStop(0, "rgba(255,65,83,0.17)");
    light.addColorStop(1, "rgba(255,65,83,0)");

    ctx.fillStyle = light;
    ctx.fillRect(x - 230, 0, 460, 430);
  }

  // Industrial windows
  for (let i = 0; i < 10; i++) {
    const x = i * 105;

    ctx.fillStyle = "#100d15";
    ctx.fillRect(x, 95, 72, 205);

    ctx.strokeStyle = "#542c3d";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 95, 72, 205);

    ctx.fillStyle = "rgba(255,35,62,0.12)";
    ctx.fillRect(x + 5, 100, 62, 195);
  }

  // Spectator silhouettes
  for (let i = 0; i < 34; i++) {
    const x = i * 30;

    ctx.fillStyle = "#08080d";
    ctx.beginPath();
    ctx.arc(
      x + 10,
      300 + Math.sin(i) * 5,
      9, 0, Math.PI * 2
    );
    ctx.fill();

    ctx.fillRect(x + 2, 309, 17, 45);
  }

  // Arena floor
  const floor = ctx.createLinearGradient(0, 375, 0, 540);

  floor.addColorStop(0, "#291b25");
  floor.addColorStop(1, "#09080d");

  ctx.fillStyle = floor;
  ctx.fillRect(0, 375, W, 165);

  ctx.strokeStyle = "rgba(255,60,85,0.2)";
  ctx.lineWidth = 2;

  for (let i = -5; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(480 + i * 110, 375);
    ctx.lineTo(480 + i * 180, 540);
    ctx.stroke();
  }

  for (let y = 405; y < 540; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#e32842";
  ctx.fillRect(0, 375, W, 2);
}

function drawFighter(f) {
  const attacking = f.attackTime > 0;
  const facing = f.facing;

  const walk = attacking
    ? 0
    : Math.sin(f.walk) * 8;

  const bob = attacking
    ? 0
    : Math.abs(Math.sin(f.walk * 2)) * 4;

  ctx.save();
  ctx.translate(f.x, f.y - bob);
  ctx.scale(facing, 1);

  // Ground shadow
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.beginPath();
  ctx.ellipse(0, 5, 48, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const kick = attacking && f.attack === "kick";

  ctx.lineCap = "round";
  ctx.strokeStyle = "#101018";
  ctx.lineWidth = 21;

  ctx.beginPath();
  ctx.moveTo(-13, -78);
  ctx.lineTo(-22 + walk, -36);
  ctx.lineTo(-25 + walk, -7);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(13, -78);
  ctx.lineTo(22 - walk, -40);
  ctx.lineTo(28 - walk, -7);
  ctx.stroke();

  if (kick) {
    ctx.beginPath();
    ctx.moveTo(12, -77);
    ctx.lineTo(52, -60);
    ctx.lineTo(83, -66);
    ctx.stroke();
  }

  // Boots
  ctx.fillStyle = "#090b11";
  ctx.fillRect(-39 + walk, -12, 25, 10);
  ctx.fillRect(15 - walk, -12, 27, 10);

  // Torso
  const body = ctx.createLinearGradient(-30, -170, 35, -80);

  body.addColorStop(0, f.color);
  body.addColorStop(0.5, "#34313b");
  body.addColorStop(1, "#101019");

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-24, -160);
  ctx.lineTo(24, -160);
  ctx.lineTo(31, -85);
  ctx.lineTo(-30, -85);
  ctx.closePath();
  ctx.fill();

  // Chest armour
  ctx.fillStyle = f.accent;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(-18, -145, 36, 5);
  ctx.globalAlpha = 1;

  // Belt
  ctx.fillStyle = "#090910";
  ctx.fillRect(-29, -91, 58, 9);

  ctx.fillStyle = f.accent;
  ctx.fillRect(-4, -91, 9, 9);

  // Arms
  ctx.strokeStyle = "#252530";
  ctx.lineWidth = 18;

  ctx.beginPath();
  ctx.moveTo(-21, -148);
  ctx.lineTo(-35, -120);
  ctx.lineTo(-20, -105);
  ctx.stroke();

  ctx.beginPath();

  if (f.block) {
    ctx.moveTo(20, -148);
    ctx.lineTo(30, -179);
    ctx.lineTo(5, -187);
  } else if (attacking && f.attack === "punch") {
    ctx.moveTo(20, -148);
    ctx.lineTo(47, -140);
    ctx.lineTo(83, -137);
  } else if (attacking && f.attack === "special") {
    ctx.moveTo(20, -148);
    ctx.lineTo(45, -170);
    ctx.lineTo(72, -160);
  } else {
    ctx.moveTo(20, -148);
    ctx.lineTo(35, -120);
    ctx.lineTo(24, -103);
  }

  ctx.stroke();

  // Gloves
  ctx.fillStyle = f.accent;

  if (f.block) {
    ctx.beginPath();
    ctx.arc(5, -187, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (attacking && f.attack === "punch") {
    ctx.beginPath();
    ctx.arc(83, -137, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(24, -103, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = "#aa7771";
  ctx.fillRect(-8, -173, 17, 19);

  // Head
  ctx.fillStyle = "#bd8c7b";
  ctx.beginPath();
  ctx.ellipse(0, -192, 19, 25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = "#101019";
  ctx.beginPath();
  ctx.arc(0, -204, 20, Math.PI, Math.PI * 2);
  ctx.lineTo(20, -190);
  ctx.lineTo(-20, -190);
  ctx.fill();

  ctx.fillStyle = f.accent;
  ctx.fillRect(5, -197, 11, 3);

  // Face mask
  ctx.fillStyle = "#15141d";
  ctx.fillRect(-14, -188, 29, 13);

  // Armour highlight
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-17, -151);
  ctx.lineTo(-5, -143);
  ctx.stroke();

  // Special attack glow
  if (attacking && f.attack === "special") {
    ctx.shadowColor = "#ff3c38";
    ctx.shadowBlur = 25;
    ctx.strokeStyle = "#ff4a32";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(0, -120, 43, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Block shield
  if (f.block) {
    ctx.strokeStyle = "#ffcc42";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(0, -120, 48, -1.5, 1.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;

    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function render() {
  ctx.save();

  if (shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake
    );
  }

  drawBackground();
  drawFighter(player);
  drawFighter(enemy);
  drawParticles();

  // Arena vignette
  const vignette = ctx.createRadialGradient(
    480, 260, 100,
    480, 260, 600
  );

  vignette.addColorStop(0, "transparent");
  vignette.addColorStop(1, "rgba(0,0,0,0.5)");

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  ctx.restore();
}

// ======================================
// CONTROLS
// ======================================

window.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();

  keys[key] = true;

  if (
    ["arrowleft", "arrowright", "arrowdown", " "]
    .includes(key)
  ) {
    e.preventDefault();
  }

  if (key === "enter" && !running) {
    startGame();
  }

  if (e.repeat || !running) return;

  if (key === "j") attack(player, "punch", enemy);
  if (key === "k") attack(player, "kick", enemy);
  if (key === "l") attack(player, "special", enemy);
});

window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

document.querySelectorAll("[data-action]").forEach(button => {
  const action = button.dataset.action;

  const down = e => {
    e.preventDefault();

    if (!running) return;

    if (
      action === "left" ||
      action === "right" ||
      action === "block"
    ) {
      mobile[action] = true;
    }

    if (action === "punch") {
      attack(player, "punch", enemy);
    }

    if (action === "kick") {
      attack(player, "kick", enemy);
    }

    if (action === "special") {
      attack(player, "special", enemy);
    }
  };

  const up = e => {
    e.preventDefault();
    mobile[action] = false;
  };

  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointerleave", up);
  button.addEventListener("pointercancel", up);
});

// ======================================
// GAME LOOP
// ======================================

function gameLoop(timestamp) {
  const dt = Math.min(
    (timestamp - lastTime) / 1000 || 0,
    0.04
  );

  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

render();

requestAnimationFrame(timestamp => {
  lastTime = timestamp;
  gameLoop(timestamp);
});
    
