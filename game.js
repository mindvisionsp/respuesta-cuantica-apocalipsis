(() => {
  "use strict";

  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const W = canvas.width;
  const H = canvas.height;
  const GROUND_TOP = 285;
  const GROUND_BOTTOM = 472;
  const keys = Object.create(null);
  const pressed = Object.create(null);
  const touch = Object.create(null);
  const joystickAxis = { x: 0, y: 0, active: false, pointerId: null };
  const joystick = document.querySelector("#joystick");
  const joystickKnob = document.querySelector("#joystick-knob");
  const specialButton = document.querySelector("#special-button");
  const tapHint = document.querySelector("#tap-hint");
  const gameShell = document.querySelector("#game-shell");
  const fullscreenButton = document.querySelector("#fullscreen-button");

  let mobileMode = false;
  let fullscreenFallbackAccepted = false;
  let wasLandscape = matchMedia("(orientation: landscape)").matches;
  const localMobileTest = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) &&
    new URLSearchParams(location.search).has("mobile-test");

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function isStandaloneDisplay() {
    return matchMedia("(display-mode: fullscreen)").matches ||
      matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone === true;
  }

  function updateFullscreenPrompt() {
    const landscape = matchMedia("(orientation: landscape)").matches;
    if (landscape && !wasLandscape) fullscreenFallbackAccepted = false;
    wasLandscape = landscape;
    const needsFullscreen = mobileMode && landscape && !fullscreenElement() &&
      !isStandaloneDisplay() && !fullscreenFallbackAccepted;
    document.body.classList.toggle("fullscreen-prompt", needsFullscreen);
  }

  function detectMobileMode() {
    const userAgentMobile = navigator.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    const touchSizedScreen = (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width, screen.height) <= 1024;
    mobileMode = localMobileTest || userAgentMobile || touchSizedScreen;
    document.body.classList.toggle("mobile-mode", mobileMode);
    updateFullscreenPrompt();
  }

  async function enterMobileFullscreen() {
    if (!mobileMode) return;
    initAudio();
    const target = document.documentElement;
    const requestFullscreen = target.requestFullscreen || target.webkitRequestFullscreen ||
      gameShell.requestFullscreen || gameShell.webkitRequestFullscreen;
    try {
      if (requestFullscreen) {
        await requestFullscreen.call(
          target.requestFullscreen || target.webkitRequestFullscreen ? target : gameShell,
          { navigationUI: "hide" }
        );
        if (screen.orientation?.lock && matchMedia("(orientation: landscape)").matches) {
          screen.orientation.lock("landscape").catch(() => {});
        }
      } else {
        fullscreenFallbackAccepted = true;
      }
    } catch {
      // iPhone Safari may not expose fullscreen for regular page elements.
      // Dynamic viewport units and this fallback still maximize the visible game.
      fullscreenFallbackAccepted = true;
    }
    scrollTo(0, 1);
    updateFullscreenPrompt();
  }

  detectMobileMode();
  addEventListener("resize", detectMobileMode, { passive: true });
  addEventListener("orientationchange", () => {
    setTimeout(() => {
      detectMobileMode();
      scrollTo(0, 1);
    }, 120);
  }, { passive: true });
  document.addEventListener("fullscreenchange", updateFullscreenPrompt);
  document.addEventListener("webkitfullscreenchange", updateFullscreenPrompt);
  fullscreenButton.addEventListener("click", enterMobileFullscreen);

  const CHARACTERS = [
    { name: "VÍCTOR", role: "EL CANTANTE", weapon: "PIE DE MICRO", special: "FEEDBACK SÓNICO", color: "#e9edf5", accent: "#38f6ff", speed: 185, power: 18, range: 74 },
    { name: "PABLO", role: "EL GUITARRISTA", weapon: "GUITARRA-HACHA", special: "POWER CHORD", color: "#777c8d", accent: "#c5ff44", speed: 220, power: 14, range: 58 },
    { name: "DANI", role: "EL BAJISTA", weapon: "BAJO-ARIETE", special: "SLAPQUAKE", color: "#181b28", accent: "#ff416d", speed: 155, power: 25, range: 66 },
    { name: "ABEL", role: "EL BATERÍA", weapon: "BAQUETAS + PLATO", special: "REDOBLE MORTAL", color: "#334761", accent: "#ffab3d", speed: 235, power: 13, range: 54 },
  ];
  // Orden real de izquierda a derecha en la ilustración de selección.
  const SELECT_ORDER = [1, 0, 3, 2];

  const bandArt = new Image();
  bandArt.src = "assets/reference/banda-personajes.png";
  const bandLogo = new Image();
  bandLogo.src = "assets/reference/transparent/logo-respuesta-cuantica.png";
  const titleArt = new Image();
  titleArt.src = "assets/title/respuesta-cuantica-title.png";
  const dialogueArtFiles = [
    "01-victor-filosofico", "02-pablo-riff", "03-dani-bajo", "04-abel-hora",
    null,
    "05-pablo-susto", "06-dani-bomba", "07-abel-concierto", "08-victor-bolo",
  ];
  const dialogueArt = dialogueArtFiles.map(file => {
    if (!file) return null;
    const image = new Image(); image.src = `assets/dialogue/${file}.png`; return image;
  });
  const explosionArt = new Image(); explosionArt.src = "assets/dialogue/explosion-nuclear.png";

  const atlasKeys = ["victor", "pablo", "dani", "abel"];
  const characterAtlases = atlasKeys.map(name => {
    const image = new Image();
    image.src = `assets/sprites/atlases/clean/${name}-atlas.png`;
    return image;
  });

  const enemyAtlasFiles = {
    "punky-mutante": "punky-mutante",
    "fan-zombie": "fan-zombie",
    "portero-mutante": "portero-mutante",
    "camarero-zombie": "camarero-zombie",
    "punky-elite": "punky-elite",
    "tecnico-sonido-zombie": "tecnico-sonido-zombie",
  };
  const enemyAtlases = Object.fromEntries(Object.entries(enemyAtlasFiles).map(([key, file]) => {
    const image = new Image(); image.src = `assets/enemies/atlases/clean/${file}.png`; return [key, image];
  }));
  const bossAtlasFiles = ["don-rafael", "fans-fusionadas", "aaron-promotor", "oppenheimer-cuantico"];
  const bossAtlases = bossAtlasFiles.map(file => {
    const image = new Image(); image.src = `assets/bosses/atlases/clean/${file}.png`; return image;
  });
  const bossFrontals = bossAtlasFiles.map(file => {
    const image = new Image(); image.src = `assets/bosses/frontals/transparent/${file}.png`; return image;
  });
  const radioactiveOrb = new Image();
  radioactiveOrb.src = "assets/projectiles/transparent/radioactive-orb-grid.png";
  const backgroundFiles = ["nivel-1-afueras", "nivel-2-parque", "nivel-3-comercial", "nivel-4-sala-exterior"];
  const levelBackgrounds = backgroundFiles.map(file => {
    const image = new Image(); image.src = `assets/backgrounds/${file}.png`; return image;
  });
  const rehearsalBackground = new Image(); rehearsalBackground.src = "assets/backgrounds/local-ensayo.png";
  const endingBackground = new Image(); endingBackground.src = "assets/backgrounds/sala-interior-final.png";
  const endingConcert = new Image(); endingConcert.src = "assets/ending/concert-crowd.png";
  const endingPortraits = ["01-abel-stage", "02-dani-stage", "03-pablo-stage", "04-victor-stage"].map(file => {
    const image = new Image(); image.src = `assets/ending/${file}.png`; return image;
  });

  const LEVELS = [
    {
      name: "NIVEL 1 — LAS AFUERAS", subtitle: "ZONA RESIDENCIAL", sky: ["#15122a", "#37652c"], ground: "#25282f", neon: "#a7ff32",
      enemy: "PUNKY MUTANTE", enemyColor: "#d73a81", waves: [3, 4, 5], hazard: "fire",
      boss: { name: "DON RAFAEL", color: "#df8138", hp: 320, bio: "El dueño del local de ensayos. Aficionado a las motos y a los coches.", power: "MOTOR MUTANTE: embestida atómica y paquetes radiactivos.", quote: "¡ME HABÉIS RAYADO LA CARROCERÍA CON VUESTRO ROLLO INDIE!", reply: "¡DON RAFAEL, QUE TENEMOS PRISA!" },
    },
    {
      name: "NIVEL 2 — EL PARQUE MUNICIPAL", subtitle: "AGUA TÓXICA Y MALAS CRÍTICAS", sky: ["#101c2e", "#19593a"], ground: "#1e322c", neon: "#3fffe2",
      enemy: "FAN ZOMBIE", enemyColor: "#6d55c7", waves: [4, 5, 6], hazard: "acid",
      boss: { name: "LAS FANS FUSIONADAS", color: "#cb3fa1", hp: 390, bio: "Un grupo de fans abrazadas para un selfie cuando cayó la bomba.", power: "TOXICIDAD VIRAL: pelo-látigo, ácido e invocación de trolls.", quote: "¡QUEREMOS UN AUTÓGRAFO! ¡Y VUESTROS ÓRGANOS VITALES!", reply: "ESTO YA ES PASARSE." },
    },
    {
      name: "NIVEL 3 — CALLE COMERCIAL", subtitle: "CAMINO A LA SALA", sky: ["#170e25", "#53234b"], ground: "#28232e", neon: "#ff3fba",
      enemy: "CAMARERO ZOMBIE", enemyColor: "#4aa1b8", waves: [5, 6, 7], hazard: "bottle",
      boss: { name: "AARON «EL PROMOTOR»", color: "#d24f37", hp: 470, bio: "El promotor de la sala. Siempre paga en consumiciones y hace cargar el equipo.", power: "CONTRATO RADIACTIVO: fuerza brutal, botellas bomba y robo de vida.", quote: "¡LLEGÁIS TARDE, MELENUDOS! ¡OS LO DESCUENTO DE TAQUILLA!", reply: "AARON, EL MUNDO SE HA ACABADO." },
    },
    {
      name: "NIVEL 4 — SALA TORRELLANO", subtitle: "ANOMALÍA CUÁNTICA", sky: ["#080c24", "#164f68"], ground: "#22243a", neon: "#53e8ff",
      enemy: "TÉCNICO ZOMBIE", enemyColor: "#4b66bf", waves: [6, 7, 8], hazard: "cable",
      boss: { name: "J. ROBERT OPPENHEIMER", color: "#4ef2cd", hp: 600, bio: "El padre de la bomba, traído por un agujero de gusano cuántico.", power: "ANIQUILACIÓN CUÁNTICA: misiles, lluvia radiactiva y teleportación.", quote: "AHORA ME HE CONVERTIDO EN LA MUERTE, EL DESTRUCTOR DE MUNDOS...", reply: "¡SI NO NOS DEJAS TOCAR, TE DESTRUIREMOS A TI!" },
    },
  ];

  const INTRO = [
    ["VÍCTOR", "No sé, chicos... a «Entrelazamiento Cuántico» le falta profundidad filosófica."],
    ["PABLO", "El riff del puente es demasiado complejo. Nos falta mainstream."],
    ["DANI", "El problema es el bajo. Soy el pegamento de la banda y nadie me valora."],
    ["ABEL", "Llevamos tres horas. Tocamos en Torrellano dentro de una hora."],
    ["SFX", "KRRRRAAA—BOOOOM"],
    ["PABLO", "Eh... chicos. ¿Eso ha sido un petardo?"],
    ["DANI", "Eso ha sido una bomba atómica. Torrellano está en llamas."],
    ["ABEL", "Son las 20:00. Tocamos a las 21:00."],
    ["VÍCTOR", "¡Nadie nos quita el bolo! ¡Coged los instrumentos!"],
  ];

  const ENDING = [
    ["ABEL", "Bueno... hemos llegado. Y el equipo sigue enchufado."],
    ["DANI", "Acabo de salvar el mundo a base de slap. Me merezco cobrar el doble."],
    ["PABLO", "Chavales... mirad el público."],
    ["VÍCTOR", "La música une a las personas. Incluso a las muertas y radiactivas."],
    ["TODOS", "¡FIN DEL MUNDO! ¡PERO NO DEL CONCIERTO!"],
  ];

  const CREDITS = [
    { line: "RESPUESTA CUÁNTICA", size: 38, color: "#a7ff32", gap: 62 },
    { line: "EL CONCIERTO DEL APOCALIPSIS", size: 18, color: "#fff", gap: 90 },
    { line: "CREADOR", size: 16, color: "#38f6ff", gap: 34 },
    { line: "Respuesta Cuántica producciones", size: 21, color: "#fff", gap: 76 },
    { line: "PROTAGONISTAS", size: 16, color: "#38f6ff", gap: 38 },
    { line: "Víctor Fernández", size: 20, color: "#fff", gap: 31 },
    { line: "Pablo Sempere", size: 20, color: "#fff", gap: 31 },
    { line: "Daniel Garrigós", size: 20, color: "#fff", gap: 31 },
    { line: "Abel Martínez", size: 20, color: "#fff", gap: 76 },
    { line: "PROGRAMADOR", size: 16, color: "#38f6ff", gap: 36 },
    { line: "Atenea Codex", size: 22, color: "#fff", gap: 76 },
    { line: "MÚSICA ORIGINAL", size: 16, color: "#38f6ff", gap: 36 },
    { line: "Respuesta Cuántica", size: 22, color: "#fff", gap: 76 },
    { line: "AGRADECIMIENTOS", size: 16, color: "#38f6ff", gap: 38 },
    { line: "Oppenheimer · Don Rafael · Aaron", size: 19, color: "#fff", gap: 34 },
    { line: "Nuestro club de fans de la Escuela de Rock", size: 18, color: "#fff", gap: 34 },
    { line: "Torrellano City", size: 19, color: "#fff", gap: 90 },
    { line: "ESCÚCHANOS EN SPOTIFY, APPLE MUSIC", size: 20, color: "#a7ff32", gap: 34 },
    { line: "Y EN TODAS LAS PLATAFORMAS", size: 20, color: "#a7ff32", gap: 90 },
    { line: "¡GRACIAS POR JUGAR!", size: 26, color: "#fff", gap: 80 },
  ];

  function savedHighScore() {
    try { return Number(localStorage.getItem("rc-high-score")) || 0; } catch { return 0; }
  }

  const state = {
    scene: "title", selected: 0, dialogue: 0, level: 0, wave: 0, score: 0,
    camera: 0, shake: 0, flash: 0, muted: false, time: 0, transition: 0,
    highScore: savedHighScore(), helpTime: 0, lives: 1, creditsTime: 0,
    player: null, allies: [], enemies: [], particles: [], projectiles: [], pickups: [], boss: null,
  };

  let audio = null;
  const MENU_MUSIC = "assets/audio/8bit-theme.mp3";
  const LEVEL_MUSIC = [
    "assets/audio/level-1-que-le-voy-a-hacer.mp3",
    "assets/audio/level-2-confesion.mp3",
    "assets/audio/level-3-poder-de-la-tierra.mp3",
    "assets/audio/level-4-sin-frenos.mp3",
  ];
  const music = new Audio(MENU_MUSIC);
  let currentMusic = MENU_MUSIC;
  music.loop = true; music.preload = "auto"; music.volume = .48;
  function setMusic(source) {
    if (currentMusic === source) return;
    const shouldPlay = !music.paused;
    music.pause(); currentMusic = source; music.src = source; music.load();
    if (shouldPlay || audio) music.play().catch(() => {});
  }
  function initAudio() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    if (music.paused) music.play().catch(() => {});
  }

  function tone(freq = 220, duration = .08, type = "square", volume = .04, bend = 0) {
    if (state.muted) return;
    initAudio();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    osc.frequency.linearRampToValueAtTime(freq + bend, audio.currentTime + duration);
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + duration);
  }

  function chord(root = 110) {
    [1, 1.5, 2, 3].forEach((m, i) => setTimeout(() => tone(root * m, .28, "sawtooth", .025, -18), i * 32));
  }

  function input(name) { return !!(keys[name] || touch[name]); }
  function tap(name) { const v = !!pressed[name]; pressed[name] = false; return v; }
  function setTap(name) { if (!keys[name]) pressed[name] = true; keys[name] = true; }

  const map = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", KeyJ: "attack", KeyZ: "attack", Space: "attack", KeyK: "special", KeyX: "special", Enter: "start", Escape: "pause" };
  addEventListener("keydown", e => { const k = map[e.code]; if (k) { e.preventDefault(); setTap(k); initAudio(); } });
  addEventListener("keyup", e => { const k = map[e.code]; if (k) keys[k] = false; });

  document.querySelectorAll("[data-key]").forEach(btn => {
    const k = btn.dataset.key;
    const down = e => {
      e.preventDefault(); e.stopPropagation(); touch[k] = true; pressed[k] = true;
      btn.classList.add("active"); initAudio();
      if (k === "special") navigator.vibrate?.(28);
    };
    const up = e => { e.preventDefault(); touch[k] = false; btn.classList.remove("active"); };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("pointerleave", up);
  });

  function setTouchDirection(name, enabled) {
    if (enabled && !touch[name]) pressed[name] = true;
    touch[name] = enabled;
  }

  function updateJoystick(clientX, clientY) {
    const bounds = joystick.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const radius = bounds.width * .31;
    let dx = clientX - centerX, dy = clientY - centerY;
    const distance = Math.hypot(dx, dy);
    if (distance > radius) { dx = dx / distance * radius; dy = dy / distance * radius; }
    else if (distance < radius * .14) { dx = 0; dy = 0; }
    joystickAxis.x = dx / radius; joystickAxis.y = dy / radius; joystickAxis.active = true;
    joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const threshold = .24;
    setTouchDirection("left", joystickAxis.x < -threshold);
    setTouchDirection("right", joystickAxis.x > threshold);
    setTouchDirection("up", joystickAxis.y < -threshold);
    setTouchDirection("down", joystickAxis.y > threshold);
  }

  function releaseJoystick(event = null) {
    if (event && joystickAxis.pointerId !== event.pointerId) return;
    joystickAxis.x = 0; joystickAxis.y = 0; joystickAxis.active = false; joystickAxis.pointerId = null;
    ["left", "right", "up", "down"].forEach(direction => { touch[direction] = false; });
    joystickKnob.style.transform = "translate(-50%, -50%)";
    joystick.classList.remove("active");
  }

  joystick.addEventListener("pointerdown", event => {
    event.preventDefault(); event.stopPropagation(); initAudio();
    joystickAxis.pointerId = event.pointerId; joystick.setPointerCapture?.(event.pointerId);
    joystick.classList.add("active"); updateJoystick(event.clientX, event.clientY);
  });
  joystick.addEventListener("pointermove", event => {
    if (joystickAxis.pointerId !== event.pointerId) return;
    event.preventDefault(); updateJoystick(event.clientX, event.clientY);
  });
  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);
  addEventListener("blur", () => releaseJoystick());

  canvas.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault(); initAudio();
    if (mobileMode && state.scene === "playing") {
      pressed.attack = true;
      navigator.vibrate?.(12);
    } else pressed.start = true;
  });
  document.querySelector("#mute").addEventListener("click", e => {
    state.muted = !state.muted;
    music.muted = state.muted;
    e.currentTarget.textContent = `SONIDO: ${state.muted ? "NO" : "SÍ"}`;
  });

  function moveSelection(direction) {
    const position = SELECT_ORDER.indexOf(state.selected);
    state.selected = SELECT_ORDER[(position + direction + SELECT_ORDER.length) % SELECT_ORDER.length];
  }

  function addScore(points) {
    state.score += points;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      try { localStorage.setItem("rc-high-score", String(state.highScore)); } catch {}
    }
  }

  function resetPlayer() {
    const c = CHARACTERS[state.selected];
    state.player = { x: 160, y: 385, vx: 0, vy: 0, hp: 100, maxHp: 100, adrenaline: 50, facing: 1, attack: 0, special: 0, inv: 0, combo: 0, comboTimer: 0, color: c.color };
    state.allies = CHARACTERS.map((character, characterIndex) => ({
      x: 235 + characterIndex * 54, y: 350 + (characterIndex % 2) * 78,
      vx: 0, hp: 100, maxHp: 100, facing: 1, attack: 0, special: 0,
      hurt: 0, inv: 0, moving: false, cooldown: .3 + characterIndex * .22,
      color: character.color, characterIndex, support: true,
    })).filter(ally => ally.characterIndex !== state.selected);
  }

  function startLevel(index) {
    state.level = index; state.wave = 0; state.camera = 0; state.enemies.length = 0;
    state.projectiles.length = 0; state.particles.length = 0; state.pickups.length = 0; state.boss = null;
    resetPlayer(); setMusic(LEVEL_MUSIC[index]); state.helpTime = index === 0 ? 8 : 0;
    state.scene = "levelCard"; state.transition = 5; chord(82 + index * 14);
  }

  function spawnWave() {
    const count = LEVELS[state.level].waves[state.wave];
    for (let i = 0; i < count; i++) {
      const side = i % 3 === 0 ? -1 : 1;
      state.enemies.push(makeEnemy(side < 0 ? -60 - i * 22 : W + 50 + i * 34, GROUND_TOP + 35 + Math.random() * 135, i));
    }
  }

  function makeEnemy(x, y, variant = 0) {
    const scale = 1 + Math.min(.25, state.level * .05);
    const types = [
      ["punky-mutante"], ["fan-zombie"],
      ["portero-mutante", "camarero-zombie"],
      ["punky-elite", "tecnico-sonido-zombie"],
    ];
    return { x, y, vx: 0, hp: (42 + state.level * 10) * scale, maxHp: (42 + state.level * 10) * scale, speed: 55 + Math.random() * 28 + state.level * 5, attack: 0, special: 0, hurt: 0, cooldown: Math.random(), facing: x > W / 2 ? -1 : 1, variant: variant % 3, atlasKey: types[state.level][variant % types[state.level].length], moving: false, dead: false, color: LEVELS[state.level].enemyColor };
  }

  function spawnBoss() {
    const b = LEVELS[state.level].boss;
    state.boss = { x: W + 130, y: 365, hp: b.hp, maxHp: b.hp, speed: 72, attack: 0, special: 0, cooldown: 1.4, hurt: 0, phase: 1, facing: -1, moving: false, color: b.color };
    state.scene = "bossReveal"; state.dialogue = 0; state.transition = 5; chord(58);
  }

  function particle(x, y, color, amount = 7) {
    for (let i = 0; i < amount; i++) state.particles.push({ x, y, vx: (Math.random() - .5) * 210, vy: -40 - Math.random() * 170, life: .35 + Math.random() * .35, color, size: 3 + Math.random() * 7 });
  }

  function hit(target, damage, direction, force = 110) {
    if (target.hurt > 0 || target.inv > 0 || target.dead) return false;
    target.hp -= damage; target.hurt = .18; target.vx = direction * force;
    particle(target.x, target.y - 42, target.color || "#9dff00", 8);
    state.shake = Math.min(12, state.shake + damage * .18);
    tone(80 + Math.random() * 50, .07, "square", .05, -45);
    if (target.hp <= 0) {
      target.dead = true; particle(target.x, target.y - 40, "#c7ff2d", 20); tone(55, .32, "sawtooth", .05, -35);
      if (target.atlasKey && Math.random() < .22) state.pickups.push({ x: target.x, y: target.y - 28, life: 12, phase: Math.random() * 7 });
    }
    return true;
  }

  function updatePlayer(dt) {
    const p = state.player, c = CHARACTERS[state.selected];
    p.inv = Math.max(0, p.inv - dt); p.attack = Math.max(0, p.attack - dt); p.special = Math.max(0, p.special - dt);
    p.comboTimer -= dt; if (p.comboTimer <= 0) p.combo = 0;
    let dx = joystickAxis.active ? joystickAxis.x : (input("right") ? 1 : 0) - (input("left") ? 1 : 0);
    let dy = joystickAxis.active ? joystickAxis.y : (input("down") ? 1 : 0) - (input("up") ? 1 : 0);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    if (p.attack <= 0 && p.special <= 0) {
      p.x += dx * c.speed * dt; p.y += dy * c.speed * .68 * dt;
      if (dx) p.facing = Math.sign(dx);
    }
    p.moving = Math.abs(dx) + Math.abs(dy) > 0;
    p.x = Math.max(55, Math.min(W - 55, p.x)); p.y = Math.max(GROUND_TOP + 35, Math.min(GROUND_BOTTOM, p.y));

    if (tap("attack") && p.attack <= 0 && p.special <= 0) {
      p.attack = .26; p.combo = p.combo % 3 + 1; p.comboTimer = .55; tone(160 + p.combo * 38, .06, "square", .035, 70);
      setTimeout(() => meleeStrike(c.power + p.combo * 2, c.range + p.combo * 5), 65);
    }
    if (tap("special") && p.adrenaline >= 35 && p.special <= 0) {
      p.adrenaline -= 35; p.special = .72; p.inv = .85; state.flash = .2; state.shake = 15; chord(95 + state.selected * 18);
      setTimeout(() => specialStrike(), 160);
    }
    p.adrenaline = Math.min(100, p.adrenaline + dt * 3.2);
  }

  function meleeStrike(damage, range) {
    if (state.scene !== "playing") return;
    const p = state.player;
    const targets = [...state.enemies, ...(state.boss ? [state.boss] : [])];
    targets.forEach(e => {
      const ahead = (e.x - p.x) * p.facing;
      if (ahead > -12 && ahead < range && Math.abs(e.y - p.y) < 48 && hit(e, damage, p.facing, 135)) {
        p.adrenaline = Math.min(100, p.adrenaline + 7); addScore(100);
      }
    });
  }

  function specialStrike() {
    const p = state.player, c = CHARACTERS[state.selected];
    const targets = [...state.enemies, ...(state.boss ? [state.boss] : [])];
    if (state.selected === 1) {
      state.projectiles.push({ x: p.x + p.facing * 30, y: p.y - 38, vx: p.facing * 520, life: 1.5, friendly: true, damage: 52, color: c.accent, type: "chord" });
    } else {
      targets.forEach(e => {
        const radius = state.selected === 0 ? 310 : state.selected === 2 ? 220 : 180;
        if (Math.hypot(e.x - p.x, (e.y - p.y) * 1.4) < radius) hit(e, state.selected === 2 ? 62 : 46, Math.sign(e.x - p.x) || 1, 240);
      });
    }
  }

  function updateEnemies(dt) {
    const p = state.player;
    for (const e of state.enemies) {
      e.hurt = Math.max(0, e.hurt - dt); e.special = Math.max(0, e.special - dt); e.cooldown -= dt; e.moving = false;
      if (e.dead) { e.y += 25 * dt; continue; }
      if (e.hurt > 0) { e.x += e.vx * dt; e.vx *= .88; continue; }
      const dx = p.x - e.x, dy = p.y - e.y; e.facing = Math.sign(dx) || e.facing;
      const ranged = e.atlasKey !== "portero-mutante";
      if (ranged && e.cooldown <= 0 && Math.abs(dx) > 145 && Math.abs(dx) < 340 && Math.abs(dy) < 62) {
        e.special = .65; e.cooldown = 1.8 + Math.random() * .9;
        state.projectiles.push({ x: e.x + e.facing * 28, y: e.y - 58, vx: e.facing * (190 + state.level * 25), life: 2.2, damage: 5 + state.level, color: state.level === 2 ? "#c8ff42" : "#75ff4a", type: "enemy" });
      } else if (Math.abs(dx) > 54 || Math.abs(dy) > 34) {
        const d = Math.hypot(dx, dy) || 1; e.x += dx / d * e.speed * dt; e.y += dy / d * e.speed * .65 * dt;
        e.moving = true;
      } else if (e.cooldown <= 0) {
        e.attack = .35; e.cooldown = 1.15 + Math.random() * .75;
        if (p.inv <= 0) { p.hp -= 4 + state.level; p.inv = .82; p.x += e.facing * 20; state.shake = 6; tone(66, .12, "sawtooth", .045, -22); }
      }
      e.attack = Math.max(0, e.attack - dt);
    }
    state.enemies = state.enemies.filter(e => !(e.dead && e.hurt <= 0));
  }

  function updateAllies(dt) {
    const targets = [...state.enemies, ...(state.boss && !state.boss.dead ? [state.boss] : [])].filter(target => !target.dead);
    state.allies.forEach((ally, position) => {
      const character = CHARACTERS[ally.characterIndex];
      ally.attack = Math.max(0, ally.attack - dt); ally.special = 0;
      ally.cooldown -= dt; ally.moving = false;
      let target = null;
      let bestDistance = Infinity;
      for (const candidate of targets) {
        const distance = Math.hypot(candidate.x - ally.x, (candidate.y - ally.y) * 1.35);
        if (distance < bestDistance) { bestDistance = distance; target = candidate; }
      }

      let destinationX, destinationY;
      if (target) {
        destinationX = target.x - Math.sign(target.x - ally.x || 1) * (48 + position * 5);
        destinationY = target.y + (position - 1) * 24;
        ally.facing = Math.sign(target.x - ally.x) || ally.facing;
      } else {
        destinationX = state.player.x - state.player.facing * (62 + position * 48);
        destinationY = state.player.y + (position - 1) * 42;
        ally.facing = state.player.facing;
      }

      const dx = destinationX - ally.x, dy = destinationY - ally.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance > (target ? 24 : 18) && ally.attack <= 0) {
        const speed = Math.min(165, character.speed * .76);
        ally.x += dx / distance * speed * dt;
        ally.y += dy / distance * speed * .72 * dt;
        ally.moving = true;
      } else if (target && ally.cooldown <= 0 && bestDistance < character.range + 24) {
        ally.attack = .3; ally.cooldown = 1.15 + position * .18 + Math.random() * .45;
        // Su apoyo se nota, pero el jugador sigue llevando el peso del combate.
        hit(target, 4, ally.facing, 65);
      }
      ally.x = Math.max(52, Math.min(W - 52, ally.x));
      ally.y = Math.max(GROUND_TOP + 35, Math.min(GROUND_BOTTOM, ally.y));
    });
  }

  function updateBoss(dt) {
    const b = state.boss, p = state.player;
    if (!b || b.dead) return;
    b.hurt = Math.max(0, b.hurt - dt); b.special = Math.max(0, b.special - dt); b.cooldown -= dt; b.moving = false;
    b.phase = b.hp < b.maxHp * .34 ? 3 : b.hp < b.maxHp * .68 ? 2 : 1;
    if (b.hurt > 0) { b.x += b.vx * dt; b.vx *= .9; return; }
    const dx = p.x - b.x, dy = p.y - b.y; b.facing = Math.sign(dx) || b.facing;
    if (b.cooldown <= 0) {
      b.attack = .65;
      if (state.level === 0 || (state.level === 3 && b.phase === 3)) {
        const speed = state.level === 0 ? 440 : 570;
        b.vx = b.facing * speed; b.cooldown = 1.7;
      } else {
        b.special = .7;
        state.projectiles.push({ x: b.x, y: b.y - 58, vx: b.facing * (210 + b.phase * 35), vy: (Math.random() - .5) * 55, life: 3, damage: 12 + state.level * 2, color: b.color, type: "enemy", bossShot: true });
        b.cooldown = Math.max(.55, 1.35 - b.phase * .18);
      }
    }
    if (Math.abs(b.vx) > 30) {
      b.x += b.vx * dt; b.vx *= Math.pow(.15, dt);
      if (Math.abs(dx) < 72 && Math.abs(dy) < 52 && p.inv <= 0) { p.hp -= 11; p.inv = 1.05; p.x += b.facing * 55; state.shake = 12; }
    } else if (Math.abs(dx) > 92 || Math.abs(dy) > 48) {
      const d = Math.hypot(dx, dy) || 1; b.x += dx / d * b.speed * dt; b.y += dy / d * b.speed * .45 * dt;
      b.moving = true;
    } else if (b.attack <= 0 && p.inv <= 0) {
      p.hp -= 8; p.inv = .95; p.x += b.facing * 32; state.shake = 9;
    }
    b.x = Math.max(70, Math.min(W - 70, b.x)); b.y = Math.max(GROUND_TOP + 50, Math.min(GROUND_BOTTOM - 10, b.y));
    b.attack = Math.max(0, b.attack - dt);
  }

  function updateProjectiles(dt) {
    const p = state.player;
    for (const q of state.projectiles) {
      q.x += q.vx * dt; q.y += (q.vy || 0) * dt; q.life -= dt;
      if (q.friendly) {
        [...state.enemies, ...(state.boss ? [state.boss] : [])].forEach(e => {
          if (!e.dead && Math.abs(q.x - e.x) < 38 && Math.abs(q.y - (e.y - 35)) < 60) { if (hit(e, q.damage, Math.sign(q.vx), 180)) q.life = 0; }
        });
      } else if (p.inv <= 0 && Math.abs(q.x - p.x) < 30 && Math.abs(q.y - (p.y - 35)) < 45) {
        p.hp -= q.damage; p.inv = .85; q.life = 0; state.shake = 8;
      }
    }
    state.projectiles = state.projectiles.filter(q => q.life > 0 && q.x > -100 && q.x < W + 100);
  }

  function updatePickups(dt) {
    const p = state.player;
    for (const item of state.pickups) {
      item.life -= dt; item.phase += dt * 5;
      if (p && Math.abs(item.x - p.x) < 34 && Math.abs(item.y - (p.y - 32)) < 52) {
        item.life = 0; state.lives = Math.min(9, state.lives + 1); addScore(500);
        particle(item.x, item.y, "#a7ff32", 22); chord(220);
      }
    }
    state.pickups = state.pickups.filter(item => item.life > 0);
  }

  function updateParticles(dt) {
    state.particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 430 * dt; p.life -= dt; });
    state.particles = state.particles.filter(p => p.life > 0);
  }

  function updateMobileControls() {
    if (!mobileMode || !specialButton) return;
    const adrenaline = state.player?.adrenaline || 0;
    const ready = state.scene === "playing" && adrenaline >= 100 && (state.player?.special || 0) <= 0;
    specialButton.style.setProperty("--charge", `${Math.round(adrenaline)}%`);
    specialButton.classList.toggle("ready", ready);
    specialButton.disabled = !ready;
    if (!ready) { specialButton.classList.remove("active"); touch.special = false; }
    specialButton.setAttribute("aria-label", ready ? "Ataque especial listo" : `Ataque especial cargando: ${Math.round(adrenaline)} por ciento`);
    tapHint?.classList.toggle("visible", state.scene === "playing" && state.helpTime > 0);
  }

  function update(dt) {
    state.time += dt; state.shake *= Math.pow(.02, dt); state.flash = Math.max(0, state.flash - dt); updateParticles(dt);
    if (state.scene === "title") {
      if (tap("start") || tap("attack")) { setMusic(MENU_MUSIC); state.scene = "select"; state.lives = 1; state.score = 0; chord(110); }
    } else if (state.scene === "select") {
      if (tap("left") || tap("up")) { moveSelection(-1); tone(220); }
      if (tap("right") || tap("down")) { moveSelection(1); tone(270); }
      if (tap("start") || tap("attack")) { state.scene = "intro"; state.dialogue = 0; tone(440, .15); }
    } else if (state.scene === "intro") {
      if (tap("start") || tap("attack")) { state.dialogue++; tone(180 + state.dialogue * 12, .04); if (state.dialogue >= INTRO.length) startLevel(0); }
    } else if (state.scene === "levelCard") {
      state.transition -= dt;
      if (state.transition <= 0 && (tap("start") || tap("attack"))) { state.scene = "playing"; spawnWave(); }
    } else if (state.scene === "bossReveal") {
      state.transition -= dt;
      if (state.transition <= 0 && (tap("start") || tap("attack"))) { state.scene = "bossIntro"; state.dialogue = 0; tone(92, .25, "sawtooth", .05, -30); }
    } else if (state.scene === "bossIntro") {
      if (tap("start") || tap("attack")) { state.dialogue++; if (state.dialogue > 1) state.scene = "playing"; }
    } else if (state.scene === "playing") {
      state.helpTime = Math.max(0, state.helpTime - dt);
      updatePlayer(dt); updateAllies(dt); updateEnemies(dt); updateBoss(dt); updateProjectiles(dt); updatePickups(dt);
      if (state.player.hp <= 0) {
        state.lives--;
        if (state.lives > 0) { state.scene = "lifeLost"; state.transition = 1.6; chord(55); }
        else { state.scene = "gameover"; state.transition = 1; chord(45); }
      }
      if (state.scene === "playing" && state.boss && state.boss.dead) { addScore(5000); state.scene = "victory"; state.transition = 5; chord(147); }
      else if (state.scene === "playing" && !state.boss && state.enemies.length === 0) {
        state.wave++;
        if (state.wave < LEVELS[state.level].waves.length) { state.player.hp = Math.min(100, state.player.hp + 12); spawnWave(); }
        else spawnBoss();
      }
    } else if (state.scene === "victory") {
      state.transition -= dt;
      if (state.transition <= 0 && (tap("start") || tap("attack"))) {
        if (state.level < LEVELS.length - 1) startLevel(state.level + 1); else { setMusic(MENU_MUSIC); state.scene = "ending"; state.dialogue = 0; chord(196); }
      }
    } else if (state.scene === "lifeLost") {
      state.transition -= dt;
      if (state.transition <= 0 || tap("start") || tap("attack")) { resetPlayer(); state.player.inv = 2; state.scene = "playing"; }
    } else if (state.scene === "gameover") {
      if (tap("start") || tap("attack")) { state.score = 0; state.lives = 1; startLevel(state.level); }
    } else if (state.scene === "ending") {
      if (tap("start") || tap("attack")) {
        state.dialogue++;
        if (state.dialogue > 4) { state.scene = "credits"; state.creditsTime = 0; chord(196); }
      }
    } else if (state.scene === "credits") {
      state.creditsTime += dt;
      const skipCredits = tap("start") || tap("attack");
      if ((state.creditsTime > 2.5 && skipCredits) || state.creditsTime > 45) {
        state.scene = "title"; state.score = 0; setMusic(MENU_MUSIC);
      }
    }
    updateMobileControls();
  }

  function rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function text(str, x, y, size = 20, color = "#fff", align = "left", shadow = true) {
    ctx.font = `900 ${size}px "Courier New", monospace`; ctx.textAlign = align; ctx.textBaseline = "middle";
    if (shadow) { ctx.fillStyle = "#000"; ctx.fillText(str, x + 3, y + 3); }
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }
  function wrap(str, x, y, max, size = 20, color = "#fff", align = "left", shadow = true) {
    const words = str.split(" "); let line = "", yy = y;
    ctx.font = `900 ${size}px "Courier New", monospace`;
    for (const word of words) {
      const test = line + word + " ";
      if (ctx.measureText(test).width > max && line) { text(line.trim(), x, yy, size, color, align, shadow); line = word + " "; yy += size * 1.35; } else line = test;
    }
    text(line.trim(), x, yy, size, color, align, shadow);
  }

  function roundedBox(x, y, w, h, radius, fill, stroke = null, lineWidth = 0) {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke && lineWidth) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  function drawImageCover(image, x, y, w, h, focusY = .5) {
    if (!image?.complete || !image.naturalWidth) return false;
    const sourceRatio = image.naturalWidth / image.naturalHeight;
    const targetRatio = w / h;
    let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;
    if (sourceRatio > targetRatio) { sw = sh * targetRatio; sx = (image.naturalWidth - sw) / 2; }
    else { sh = sw / targetRatio; sy = (image.naturalHeight - sh) * focusY; }
    ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
    return true;
  }

  function drawBackground(level = 0, rehearsal = false) {
    const l = LEVELS[level];
    const generatedBackground = rehearsal ? rehearsalBackground : levelBackgrounds[level];
    if (generatedBackground?.complete && generatedBackground.naturalWidth) {
      ctx.drawImage(generatedBackground, 0, 0, generatedBackground.naturalWidth, generatedBackground.naturalHeight, 0, 0, W, H);
      return;
    }
    const grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, rehearsal ? "#17101d" : l.sky[0]); grad.addColorStop(1, rehearsal ? "#6b4521" : l.sky[1]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    rect(0, 0, W, 55, "#05060b44");
    if (rehearsal) {
      rect(0, 90, W, 230, "#312531");
      for (let x = 20; x < W; x += 42) for (let y = 105; y < 285; y += 32) { rect(x, y, 28, 19, "#7c674d"); rect(x + 5, y + 4, 6, 6, "#3e342b"); rect(x + 17, y + 4, 6, 6, "#3e342b"); }
      rect(0, 320, W, 220, "#17131c");
      for (let x = 70; x < 900; x += 180) { rect(x, 355, 105, 85, "#08090d"); rect(x + 12, 368, 80, 46, "#252a32"); }
      return;
    }
    const pulse = Math.sin(state.time * 2) * 8;
    rect(0, 240, W, 85, "#11151b");
    if (level === 0) {
      for (let x = -40; x < W + 100; x += 180) { rect(x, 155, 145, 125, "#26232e"); rect(x + 24, 178, 34, 42, "#b8ff5b44"); rect(x + 82, 178, 34, 42, "#b8ff5b44"); }
      drawCar(690, 347, true); drawCar(100, 330, false);
    } else if (level === 1) {
      for (let x = 60; x < W; x += 190) { rect(x, 120, 22, 170, "#382820"); ctx.fillStyle = "#214f33"; ctx.beginPath(); ctx.arc(x + 10, 122, 70, 0, 7); ctx.fill(); }
      rect(365, 205, 230, 80, "#243a44"); rect(382, 220, 195, 56, "#47ffbd33");
    } else if (level === 2) {
      for (let x = 15; x < W; x += 165) { rect(x, 117, 140, 165, "#201c28"); rect(x + 14, 138, 112, 86, "#ff3e9d22"); text(["BAR", "ROCK", "24H"][Math.floor(x / 165) % 3], x + 70, 183, 19, l.neon, "center"); }
    } else {
      rect(175, 100, 610, 205, "#151727"); rect(220, 134, 520, 62, "#091019");
      text("SALA TORRELLANO", 480, 165 + pulse * .15, 37, l.neon, "center");
      ctx.strokeStyle = "#59f5ff66"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(480, 118, 125 + pulse, 0, Math.PI * 2); ctx.stroke();
    }
    rect(0, 315, W, H - 315, l.ground);
    for (let y = 330; y < H; y += 38) { ctx.strokeStyle = "#ffffff0b"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let x = 0; x < W; x += 96) { ctx.strokeStyle = "#0003"; ctx.beginPath(); ctx.moveTo(x, 315); ctx.lineTo(x - 70, H); ctx.stroke(); }
    rect(0, 305, W, 10, l.neon + "55");
  }

  function drawCar(x, y, flipped) {
    ctx.save(); ctx.translate(x, y); if (flipped) ctx.rotate(.13);
    rect(-65, -35, 130, 38, "#4b3549"); rect(-35, -62, 68, 30, "#292a38"); rect(-28, -56, 24, 18, "#70c2bd66"); rect(3, -56, 24, 18, "#70c2bd66");
    rect(-55, -2, 28, 18, "#08090c"); rect(30, -2, 28, 18, "#08090c"); ctx.restore();
  }

  function drawFighter(e, character = null, boss = false) {
    const hurt = e.hurt > 0; const s = boss ? 1.65 : 1; const c = character || { color: e.color, accent: "#b7ff38" };
    ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.scale(e.facing || 1, 1);
    ctx.fillStyle = "#0005"; ctx.beginPath(); ctx.ellipse(0, 3, 26 * s, 8 * s, 0, 0, 7); ctx.fill();
    const bob = Math.sin(state.time * 10 + e.x) * (Math.abs(e.vx || 0) > 2 ? 3 : 1);
    ctx.translate(hurt ? -6 : 0, bob);
    rect(-15 * s, -63 * s, 13 * s, 34 * s, "#191b27"); rect(5 * s, -63 * s, 13 * s, 34 * s, "#191b27");
    rect(-19 * s, -32 * s, 17 * s, 32 * s, "#11131d"); rect(4 * s, -32 * s, 17 * s, 32 * s, "#11131d");
    rect(-25 * s, -96 * s, 50 * s, 58 * s, c.color); rect(-19 * s, -90 * s, 38 * s, 12 * s, c.accent || "#d4ff3f");
    rect(-19 * s, -124 * s, 38 * s, 32 * s, boss ? "#75d9b1" : "#e3a878"); rect(-14 * s, -130 * s, 31 * s, 12 * s, boss ? c.color : "#25202b");
    if (!character) { rect(-5 * s, -135 * s, 10 * s, 20 * s, "#baff32"); rect(6 * s, -112 * s, 5 * s, 4 * s, "#d7ff3f"); }
    const attacking = e.attack > .12 || e.special > .18;
    rect(attacking ? 18 * s : -35 * s, -91 * s, 34 * s, 10 * s, "#d99b71");
    if (character) {
      ctx.strokeStyle = character.accent; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.moveTo(attacking ? 30 * s : -25 * s, -88 * s); ctx.lineTo(attacking ? 72 * s : -45 * s, -55 * s); ctx.stroke();
    }
    ctx.restore();
    if (!boss && !character && e.hp < e.maxHp) { rect(e.x - 24, e.y - 145, 48, 5, "#24090c"); rect(e.x - 24, e.y - 145, 48 * Math.max(0, e.hp / e.maxHp), 5, "#c9ff35"); }
  }

  function drawCharacterSprite(e, characterIndex) {
    const image = characterAtlases[characterIndex];
    if (!image || !image.complete || !image.naturalWidth) {
      drawFighter(e, CHARACTERS[characterIndex]);
      return;
    }
    let row = 0, speed = 3.5, animation = "idle", loop = true;
    if (e.dead || e.hp <= 0) { row = 5; speed = 5; animation = "knockout"; loop = false; }
    else if (e.special > 0) { row = 3; speed = 10; animation = "special"; loop = false; }
    else if (e.hurt > 0 || e.inv > .35) { row = 4; speed = 7; animation = "hurt"; loop = false; }
    else if (e.attack > 0) { row = 2; speed = 12; animation = "attack"; loop = false; }
    else if (e.moving) { row = 1; speed = 9; animation = "walk"; }
    const frame = animationFrame(e, animation, speed, 8, loop);
    const cellW = Math.floor(image.naturalWidth / 8);
    const cellH = Math.floor(image.naturalHeight / 6);
    const drawW = characterIndex === 3 ? 190 : 176;
    const drawH = 176;
    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.scale(e.facing || 1, 1);
    // La invulnerabilidad es únicamente lógica: no altera la opacidad ni
    // dibuja marcos sobre el personaje.
    ctx.fillStyle = "#0005";
    ctx.beginPath(); ctx.ellipse(0, 2, 27, 8, 0, 0, Math.PI * 2); ctx.fill();
    drawAtlasCell(image, frame, row, cellW, cellH, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  function animationFrame(e, name, fps, frames = 8, loop = true) {
    if (e._animation !== name) {
      e._animation = name;
      e._animationTime = 0;
      e._animationStamp = state.time;
    } else {
      const elapsed = Math.max(0, Math.min(.05, state.time - (e._animationStamp ?? state.time)));
      e._animationTime = (e._animationTime || 0) + elapsed;
      e._animationStamp = state.time;
    }
    const index = Math.floor((e._animationTime || 0) * fps);
    return loop ? index % frames : Math.min(frames - 1, index);
  }

  function drawAtlasCell(image, frame, row, cellW, cellH, dx, dy, dw, dh) {
    // Las copias saneadas ya contienen una sola pose centrada y anclada por celda.
    ctx.drawImage(image, frame * cellW, row * cellH, cellW, cellH, dx, dy, dw, dh);
  }

  function drawAtlasSprite(e, image, drawW, drawH) {
    if (!image || !image.complete || !image.naturalWidth) return false;
    let row = 0, speed = 3.5, animation = "idle", loop = true;
    if (e.dead || e.hp <= 0) { row = 5; speed = 5; animation = "knockout"; loop = false; }
    else if (e.special > 0) { row = 3; speed = 10; animation = "special"; loop = false; }
    else if (e.attack > 0) { row = 2; speed = 11; animation = "attack"; loop = false; }
    else if (e.hurt > 0) { row = 4; speed = 7; animation = "hurt"; loop = false; }
    else if (e.moving) { row = 1; speed = 8; animation = "walk"; }
    const frame = animationFrame(e, animation, speed, 8, loop);
    const cellW = Math.floor(image.naturalWidth / 8), cellH = Math.floor(image.naturalHeight / 6);
    ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.scale(e.facing || 1, 1);
    ctx.fillStyle = "#0005"; ctx.beginPath(); ctx.ellipse(0, 3, drawW * .2, 9, 0, 0, Math.PI * 2); ctx.fill();
    drawAtlasCell(image, frame, row, cellW, cellH, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore(); return true;
  }

  function drawEnemySprite(e) {
    if (!drawAtlasSprite(e, enemyAtlases[e.atlasKey], 172, 172)) drawFighter(e);
    if (e.hp < e.maxHp) { rect(e.x - 24, e.y - 148, 48, 5, "#24090c"); rect(e.x - 24, e.y - 148, 48 * Math.max(0, e.hp / e.maxHp), 5, "#c9ff35"); }
  }

  function drawBoss() {
    const b = state.boss; if (!b) return;
    const widths = [255, 275, 205, 205];
    const heights = [190, 195, 190, 195];
    if (drawAtlasSprite(b, bossAtlases[state.level], widths[state.level], heights[state.level])) return;
    if (state.level === 0) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.facing, 1); rect(-62, -45, 120, 42, "#7b552f"); rect(-70, -8, 32, 28, "#111"); rect(35, -8, 32, 28, "#111"); rect(48, -62, 45, 62, "#945d29"); ctx.restore();
    }
    drawFighter(b, null, true);
  }

  function drawPickup(item) {
    const pulse = 1 + Math.sin(item.phase) * .12;
    ctx.save(); ctx.translate(Math.round(item.x), Math.round(item.y)); ctx.scale(pulse, pulse);
    ctx.fillStyle = "#a7ff3233"; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#05060b"; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#a7ff32"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
    if (bandLogo.complete && bandLogo.naturalWidth) ctx.drawImage(bandLogo, -18, -18, 36, 36);
    else { rect(-15, -15, 30, 30, "#05060b"); text("RQ", 0, 0, 12, "#fff", "center"); }
    ctx.restore();
  }

  function drawRadioactiveProjectile(q) {
    if (!radioactiveOrb.complete || !radioactiveOrb.naturalWidth) return false;
    const frame = Math.floor(state.time * 12) % 8;
    const col = frame % 4, row = Math.floor(frame / 4);
    const cellW = radioactiveOrb.naturalWidth / 4, cellH = radioactiveOrb.naturalHeight / 2;
    const size = q.bossShot ? 62 : 48;
    ctx.save(); ctx.translate(Math.round(q.x), Math.round(q.y)); ctx.scale(Math.sign(q.vx) || 1, 1);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .28;
    ctx.fillStyle = "#76ff35"; ctx.beginPath(); ctx.arc(0, 0, size * .42, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.drawImage(radioactiveOrb, col * cellW, row * cellH, cellW, cellH, -size / 2, -size / 2, size, size);
    ctx.restore(); return true;
  }

  function drawHud() {
    const p = state.player, c = CHARACTERS[state.selected]; if (!p) return;
    rect(22, 18, 340, 72, "#05060bdd");
    const hudPortrait = dialogueArt[[0, 1, 2, 3][state.selected]];
    if (hudPortrait?.complete && hudPortrait.naturalWidth) {
      ctx.drawImage(hudPortrait, hudPortrait.naturalWidth * .15, hudPortrait.naturalHeight * .04, hudPortrait.naturalWidth * .7, hudPortrait.naturalHeight * .5, 30, 27, 58, 54);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.strokeRect(30, 27, 58, 54);
    } else rect(30, 27, 58, 54, c.color);
    text(c.name, 99, 35, 20, c.accent);
    text(`VIDAS ${state.lives}`, 340, 35, 13, "#fff", "right");
    rect(99, 49, 246, 15, "#351018"); rect(99, 49, 246 * Math.max(0, p.hp / p.maxHp), 15, "#ff365f");
    rect(99, 69, 246, 8, "#092b33"); rect(99, 69, 246 * p.adrenaline / 100, 8, "#39edff");
    rect(W - 292, 18, 194, 72, "#05060bdd");
    text("SCORE", W - 276, 36, 15, "#a7ff32");
    text(String(state.score).padStart(8, "0"), W - 112, 36, 20, "#fff", "right");
    text(`RÉCORD ${String(state.highScore).padStart(8, "0")}`, W - 112, 68, 13, "#38f6ff", "right");
    if (state.boss) { const b = state.boss; rect(215, 103, 530, 21, "#1d0710"); rect(220, 108, 520 * Math.max(0, b.hp / b.maxHp), 11, b.color); text(LEVELS[state.level].boss.name, W / 2, 139, 18, "#fff", "center"); }
  }

  function drawDialogue(speaker, line, color = "#a7ff32") {
    rect(45, 386, W - 90, 126, "#05060bee"); rect(45, 386, W - 90, 5, color); text(speaker, 70, 413, 23, color); wrap(line, 70, 449, W - 140, 20, "#fff"); text("A / ENTER  ▶", W - 70, 493, 13, "#ffffff99", "right");
  }

  function drawBossReveal() {
    const b = LEVELS[state.level].boss;
    drawBackground(state.level); rect(0, 0, W, H, "#03050bea");
    rect(28, 25, W - 56, H - 50, "#080a12ee");
    rect(28, 25, W - 56, 6, b.color);
    text(`JEFE ${state.level + 1}`, 515, 70, 17, "#fff");
    text(b.name, 515, 112, state.level === 1 ? 29 : 34, b.color);
    const portrait = bossFrontals[state.level];
    if (portrait?.complete && portrait.naturalWidth) {
      ctx.save(); ctx.beginPath(); ctx.rect(48, 48, 420, 430); ctx.clip();
      ctx.drawImage(portrait, 0, 0, portrait.naturalWidth, portrait.naturalHeight, 38, 92, 445, 334);
      ctx.restore();
    }
    text("QUIÉN ES", 515, 174, 16, "#a7ff32");
    wrap(b.bio, 515, 207, 380, 19, "#fff");
    text("PODER MUTANTE", 515, 300, 16, b.color);
    wrap(b.power, 515, 335, 380, 19, "#fff");
    text("A / ENTER  ▶", 890, 468, 14, "#ffffffaa", "right");
  }

  function drawTitle() {
    if (titleArt.complete && titleArt.naturalWidth) ctx.drawImage(titleArt, 0, 0, titleArt.naturalWidth, titleArt.naturalHeight, 0, 0, W, H);
    else drawBackground(3);
    const fade = ctx.createLinearGradient(0, 275, 0, H); fade.addColorStop(0, "#02040a00"); fade.addColorStop(.35, "#02040aa8"); fade.addColorStop(1, "#02040af5");
    ctx.fillStyle = fade; ctx.fillRect(0, 260, W, H - 260);
    text("RESPUESTA CUÁNTICA", W / 2, 388, 47, "#a7ff32", "center");
    text("EL CONCIERTO DEL APOCALIPSIS", W / 2, 430, 22, "#fff", "center");
    const blink = Math.floor(state.time * 2) % 2; if (blink) text("PULSA ENTER / TOCA PARA EMPEZAR", W / 2, 482, 18, "#38f6ff", "center");
    text(`RÉCORD ${String(state.highScore).padStart(8, "0")}`, W / 2, 518, 13, "#ffffff99", "center");
  }

  function drawSelect() {
    drawBackground(0, true); rect(0, 0, W, H, "#05060bd0"); text("ELIGE A TU MÚSICO", W / 2, 34, 31, "#a7ff32", "center");
    const c = CHARACTERS[state.selected];
    if (bandArt.complete && bandArt.naturalWidth) {
      const artX = 134, artY = 58, artW = 692, artH = 418;
      ctx.drawImage(bandArt, artX, artY, artW, artH);
      // La selección jugable es Víctor, Pablo, Dani, Abel; en la ilustración
      // aparecen de izquierda a derecha como Pablo, Víctor, Abel, Dani.
      const centers = [216, 124, 393, 304];
      const cx = artX + centers[state.selected] / 512 * artW;
      const pulse = .13 + (Math.sin(state.time * 6) + 1) * .04;
      rect(cx - 62, artY + 22, 124, artH - 48, `rgba(167,255,50,${pulse})`);
      rect(cx - 62, artY + 22, 124, 5, c.accent);
      rect(cx - 62, artY + artH - 31, 124, 5, c.accent);
    } else {
      CHARACTERS.forEach((character, i) => drawFighter({ x: 150 + i * 220, y: 330, facing: 1, attack: 0, special: 0 }, character));
    }
    rect(58, 392, W - 116, 136, "#05060bf2"); rect(58, 392, W - 116, 4, c.accent);
    text(`${c.name} · ${c.role}`, 82, 417, 20, c.accent);
    text(c.weapon, 82, 444, 15, "#fff");
    text(`ESPECIAL: ${c.special}`, W - 82, 444, 15, c.accent, "right");
    if (mobileMode) {
      text("JOYSTICK: ELEGIR Y MOVER   ·   TOCA LA PANTALLA: GOLPEAR", W / 2, 477, 13, "#fff", "center");
      text("RAYO ILUMINADO: ATAQUE ESPECIAL", W / 2, 499, 13, "#38f6ff", "center");
      text("TOCA LA PANTALLA PARA CONFIRMAR", W / 2, 519, 13, "#a7ff32", "center");
    } else {
      text("MOVER: FLECHAS / WASD   ·   GOLPE: ESPACIO / J / Z", W / 2, 477, 13, "#fff", "center");
      text("ESPECIAL: K / X (CON 35% DE ADRENALINA)", W / 2, 499, 13, "#38f6ff", "center");
      text("◀ ▶ ELEGIR   ·   A / ENTER CONFIRMAR", W / 2, 519, 13, "#a7ff32", "center");
    }
  }

  function drawIntro() {
    drawBackground(0, true); const d = INTRO[Math.min(state.dialogue, INTRO.length - 1)];
    rect(0, 0, W, H, "#03050ba8");
    if (d[0] === "SFX") {
      if (explosionArt.complete && explosionArt.naturalWidth) ctx.drawImage(explosionArt, 0, 0, explosionArt.naturalWidth, explosionArt.naturalHeight, 0, 0, W, H);
      rect(0, 0, W, H, `rgba(150,255,40,${.28 + Math.sin(state.time * 20) * .14})`);
      state.shake = 9;
      text("KRRRRAAA—", W / 2, 205, 48, "#fff", "center");
      text("BOOOOM", W / 2, 285, 78, "#d9ff38", "center");
      text("A / ENTER  ▶", W - 45, H - 28, 14, "#fff", "right");
      return;
    }

    const speakerIndex = Math.max(0, CHARACTERS.findIndex(c => c.name === d[0]));
    const c = CHARACTERS[speakerIndex];
    const portrait = dialogueArt[state.dialogue];
    if (portrait?.complete && portrait.naturalWidth) {
      roundedBox(35, 50, 315, 440, 18, "#070a12e8", c.accent, 5);
      ctx.save();
      ctx.beginPath(); ctx.rect(43, 58, 299, 424); ctx.clip();
      const sourceRatio = portrait.naturalWidth / portrait.naturalHeight;
      const targetRatio = 299 / 424;
      let sx = 0, sy = 0, sw = portrait.naturalWidth, sh = portrait.naturalHeight;
      if (sourceRatio > targetRatio) { sw = sh * targetRatio; sx = (portrait.naturalWidth - sw) / 2; }
      else { sh = sw / targetRatio; sy = (portrait.naturalHeight - sh) / 2; }
      ctx.drawImage(portrait, sx, sy, sw, sh, 43, 58, 299, 424);
      ctx.restore();
      rect(43, 448, 299, 34, "#05060bcc");
      text(c.name, 192, 465, 22, c.accent, "center");
    } else {
      drawCharacterSprite({ x: 190, y: 475, facing: 1, attack: 0, special: 0, hp: 100, moving: false }, speakerIndex);
    }

    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.moveTo(382, 273); ctx.lineTo(330, 304); ctx.lineTo(385, 322); ctx.closePath(); ctx.fill();
    roundedBox(372, 105, 545, 278, 24, "#fff", c.accent, 6);
    text(c.name, 410, 143, 25, c.accent, "left", false);
    wrap(d[1], 410, 202, 465, 24, "#111", "left", false);
    text("A / ENTER  ▶", 884, 352, 14, "#444", "right", false);
  }

  function drawPlaying() {
    drawBackground(state.level); const all = [...state.enemies, ...(state.boss ? [state.boss] : []), ...state.allies, state.player].sort((a, b) => a.y - b.y);
    all.forEach(e => e === state.player ? drawCharacterSprite(e, state.selected) : e.support ? drawCharacterSprite(e, e.characterIndex) : e === state.boss ? drawBoss() : drawEnemySprite(e));
    for (const q of state.projectiles) {
      if (!q.friendly && drawRadioactiveProjectile(q)) continue;
      ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.friendly ? 17 : 12, 0, 7); ctx.fill();
      rect(q.x - Math.sign(q.vx) * 40, q.y - 3, Math.sign(q.vx) * 34, 6, q.color + "66");
    }
    state.pickups.forEach(drawPickup);
    state.particles.forEach(p => rect(p.x, p.y, p.size, p.size, p.color)); drawHud();
    if (state.helpTime > 0) {
      rect(160, H - 54, W - 320, 38, "#05060be8");
      text(mobileMode ? "JOYSTICK: MOVER   ·   TOCA: GOLPE   ·   RAYO: ESPECIAL" : "FLECHAS/WASD: MOVER   ·   ESPACIO/J/Z: GOLPE   ·   K/X: ESPECIAL", W / 2, H - 35, 12, "#fff", "center");
    }
    if (!state.boss && state.enemies.length) text(`OLEADA ${state.wave + 1} / 3`, W / 2, 105, 15, "#ffffffbb", "center");
  }

  function drawEnding() {
    if (!drawImageCover(endingConcert, 0, 0, W, H)) {
      if (!drawImageCover(endingBackground, 0, 0, W, H)) drawBackground(3);
    }
    const dialogueIndex = Math.min(state.dialogue, ENDING.length - 1);
    const dialogue = ENDING[dialogueIndex];
    if (dialogueIndex === ENDING.length - 1) {
      rect(0, 0, W, H, "#02040a22");
      roundedBox(75, 385, W - 150, 112, 16, "#05060be8", "#a7ff32", 4);
      text(dialogue[1], W / 2, 429, 24, "#a7ff32", "center");
      text("A / ENTER  ▶ CRÉDITOS", W / 2, 468, 13, "#fff", "center");
      return;
    }

    rect(0, 0, W, H, "#02040a80");
    const portrait = endingPortraits[dialogueIndex];
    roundedBox(35, 48, 315, 438, 18, "#070a12ef", "#38f6ff", 5);
    ctx.save(); ctx.beginPath(); ctx.rect(43, 56, 299, 422); ctx.clip();
    drawImageCover(portrait, 43, 56, 299, 422, .2); ctx.restore();
    rect(43, 443, 299, 35, "#05060bcc");
    text(dialogue[0], 192, 460, 22, "#38f6ff", "center");
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(382, 274); ctx.lineTo(330, 305); ctx.lineTo(385, 323); ctx.closePath(); ctx.fill();
    roundedBox(372, 105, 545, 278, 24, "#fff", "#38f6ff", 6);
    text(dialogue[0], 410, 143, 25, "#167c91", "left", false);
    wrap(dialogue[1], 410, 202, 465, 24, "#111", "left", false);
    text("A / ENTER  ▶", 884, 352, 14, "#444", "right", false);
  }

  function drawCredits() {
    if (!drawImageCover(endingConcert, 0, 0, W, H)) drawBackground(3);
    rect(0, 0, W, H, "#02040ae8");
    const fadeTop = ctx.createLinearGradient(0, 0, 0, 90);
    fadeTop.addColorStop(0, "#02040a"); fadeTop.addColorStop(1, "#02040a00");
    ctx.fillStyle = fadeTop; ctx.fillRect(0, 0, W, 90);
    let y = H + 75 - state.creditsTime * 43;
    for (const credit of CREDITS) {
      if (y > -50 && y < H + 50) text(credit.line, W / 2, y, credit.size, credit.color, "center");
      y += credit.gap;
    }
    rect(0, H - 35, W, 35, "#02040acc");
    text("A / ENTER PARA SALIR", W / 2, H - 17, 12, "#ffffff88", "center");
  }

  function draw() {
    ctx.save();
    if (state.shake > .5) ctx.translate((Math.random() - .5) * state.shake, (Math.random() - .5) * state.shake);
    if (state.scene === "title") drawTitle();
    else if (state.scene === "select") drawSelect();
    else if (state.scene === "intro") drawIntro();
    else if (state.scene === "levelCard") { drawBackground(state.level); rect(0, 0, W, H, "#05060bcc"); text(LEVELS[state.level].name, W / 2, 228, 36, LEVELS[state.level].neon, "center"); text(LEVELS[state.level].subtitle, W / 2, 279, 20, "#fff", "center"); }
    else if (state.scene === "bossReveal") drawBossReveal();
    else if (["playing", "bossIntro", "victory", "lifeLost", "gameover"].includes(state.scene)) {
      drawPlaying();
      if (state.scene === "bossIntro") { const b = LEVELS[state.level].boss; drawDialogue(state.dialogue === 0 ? b.name : CHARACTERS[state.selected].name, state.dialogue === 0 ? b.quote : b.reply, state.dialogue === 0 ? b.color : CHARACTERS[state.selected].accent); }
      if (state.scene === "victory") { rect(0, 0, W, H, "#05060b88"); text(`${LEVELS[state.level].boss.name} DERROTADO`, W / 2, 235, 31, "#a7ff32", "center"); text(state.level === 0 ? "¡ESTO SE LO VOY A DECIR A LA ASOCIACIÓN DE VECINOS!" : "EL CONCIERTO ESTÁ CADA VEZ MÁS CERCA", W / 2, 285, 17, "#fff", "center"); }
      if (state.scene === "lifeLost") { rect(0, 0, W, H, "#05060baa"); text("¡VIDA PERDIDA!", W / 2, 230, 42, "#ff416d", "center"); text(`QUEDAN ${state.lives} VIDAS`, W / 2, 286, 21, "#fff", "center"); }
      if (state.scene === "gameover") { rect(0, 0, W, H, "#15030ad0"); text("FIN DEL BOLO", W / 2, 215, 54, "#ff396f", "center"); text(`SCORE ${String(state.score).padStart(8, "0")}  ·  RÉCORD ${String(state.highScore).padStart(8, "0")}`, W / 2, 278, 20, "#a7ff32", "center"); text("A / ENTER PARA REINTENTAR", W / 2, 325, 19, "#fff", "center"); }
    } else if (state.scene === "ending") drawEnding();
    else if (state.scene === "credits") drawCredits();
    if (state.flash > 0) { ctx.fillStyle = `rgba(200,255,230,${state.flash * 2})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    ctx.restore();
  }

  // Vistas directas de producción: ?preview=boss1 … boss4, ending o credits.
  const productionPreview = new URLSearchParams(location.search).get("preview");
  const bossPreview = productionPreview?.match(/^boss([1-4])$/);
  if (bossPreview) {
    state.level = Number(bossPreview[1]) - 1; resetPlayer();
    const previewData = LEVELS[state.level].boss;
    state.boss = { x: W + 130, y: 365, hp: previewData.hp, maxHp: previewData.hp, speed: 72, attack: 0, special: 0, cooldown: 1.4, hurt: 0, phase: 1, facing: -1, moving: false, color: previewData.color };
    state.scene = "bossReveal";
  } else if (productionPreview === "ending") {
    state.scene = "ending"; state.dialogue = 0; resetPlayer(); setMusic(MENU_MUSIC);
  } else if (productionPreview === "credits") {
    state.scene = "credits"; state.creditsTime = 0; resetPlayer(); setMusic(MENU_MUSIC);
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(.033, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();
