(function () {
  const MatterRef = window.Matter;
  if (!MatterRef) {
    return;
  }

  const {
    Engine,
    Runner,
    World,
    Bodies,
    Body,
    Events,
    Composite,
    Vector
  } = MatterRef;

  const canvas = document.getElementById("wasteCanvas");
  const startBtn = document.getElementById("simStart");
  const pauseBtn = document.getElementById("simPause");
  const resetBtn = document.getElementById("simReset");
  const intensitySlider = document.getElementById("simIntensity");

  if (!canvas || !startBtn || !pauseBtn || !resetBtn || !intensitySlider) {
    return;
  }

  const fallbackNuclearSeries = [
    { year: 2008, annual: 2338.0 },
    { year: 2009, annual: 2389.7 },
    { year: 2010, annual: 2062.6 },
    { year: 2011, annual: 2313.7 },
    { year: 2012, annual: 2410.8 },
    { year: 2013, annual: 1940.7 },
    { year: 2014, annual: 2339.4 },
    { year: 2015, annual: 2272.5 },
    { year: 2016, annual: 1969.2 },
    { year: 2017, annual: 2274.6 }
  ];

  const activeNuclearSeries =
    typeof nuclearData !== "undefined" && Array.isArray(nuclearData) && nuclearData.length
      ? nuclearData
      : fallbackNuclearSeries;

  const nuclearTargetFromPlot = Number(
    activeNuclearSeries.reduce((sum, row) => sum + (Number(row.annual) || 0), 0).toFixed(1)
  );

  const ctx = canvas.getContext("2d");
  const engine = Engine.create({
    gravity: { x: 0, y: 0.86 }
  });
  const runner = Runner.create();

  const W = canvas.width;
  const H = canvas.height;
  const FLOOR_Y = H - 34;

  const streamConfig = {
    nuclear: {
      key: "nuclear",
      x: 220,
      y: H - 200,
      width: 340,
      height: 250,
      color: "#365314",
      accent: "#a3e635",
      label: "NUCLEAR",
      target: nuclearTargetFromPlot,
      unitLabel: "MTU (2008-2017 annual total)",
      chunk: 75,
      spawnBase: 120
    },
    wind: {
      key: "wind",
      x: 640,
      y: H - 200,
      width: 340,
      height: 250,
      color: "#115e59",
      accent: "#5eead4",
      label: "WIND",
      target: 2200000,
      unitLabel: "tons (projected blade waste)",
      chunk: 10000,
      spawnBase: 125
    },
    solar: {
      key: "solar",
      x: 1060,
      y: H - 200,
      width: 340,
      height: 250,
      color: "#92400e",
      accent: "#fde68a",
      label: "SOLAR",
      target: 60000000,
      unitLabel: "tons (projected panel waste)",
      chunk: 250000,
      spawnBase: 120
    }
  };

  const bins = {
    nuclear: { ...streamConfig.nuclear, countEl: document.getElementById("nuclearStat") },
    wind: { ...streamConfig.wind, countEl: document.getElementById("windStat") },
    solar: { ...streamConfig.solar, countEl: document.getElementById("solarStat") }
  };

  const walls = [];
  const dynamicBodies = [];
  const bodyMeta = new Map();
  const particles = [];

  function buildQueue(target, chunk) {
    const queue = [];
    let remaining = Number(target.toFixed(1));
    while (remaining > 0.0001) {
      const value = Math.min(chunk, remaining);
      queue.push(Number(value.toFixed(1)));
      remaining = Number((remaining - value).toFixed(1));
    }
    return queue;
  }

  const streamState = {
    nuclear: { queue: buildQueue(bins.nuclear.target, bins.nuclear.chunk), spawned: 0 },
    wind: { queue: buildQueue(bins.wind.target, bins.wind.chunk), spawned: 0 },
    solar: { queue: buildQueue(bins.solar.target, bins.solar.chunk), spawned: 0 }
  };

  const totals = {
    nuclear: 0,
    wind: 0,
    solar: 0
  };

  let running = true;
  let lastSpawnTs = {
    nuclear: 0,
    wind: 0,
    solar: 0
  };

  const formatNum = (v) => (Math.round(v * 10) / 10).toLocaleString();

  function addWorldBounds() {
    const floor = Bodies.rectangle(W / 2, FLOOR_Y + 25, W + 20, 50, { isStatic: true, restitution: 0.1 });
    const left = Bodies.rectangle(-15, H / 2, 30, H, { isStatic: true });
    const right = Bodies.rectangle(W + 15, H / 2, 30, H, { isStatic: true });
    walls.push(floor, left, right);
    World.add(engine.world, walls);
  }

  function addBinBodies(bin) {
    const thickness = 16;
    const yBottom = bin.y + bin.height / 2;
    const leftX = bin.x - bin.width / 2;
    const rightX = bin.x + bin.width / 2;

    const leftWall = Bodies.rectangle(leftX, bin.y, thickness, bin.height, { isStatic: true });
    const rightWall = Bodies.rectangle(rightX, bin.y, thickness, bin.height, { isStatic: true });
    const bottom = Bodies.rectangle(bin.x, yBottom, bin.width, thickness, { isStatic: true });

    walls.push(leftWall, rightWall, bottom);
    World.add(engine.world, [leftWall, rightWall, bottom]);
  }

  function removeDynamicBodies() {
    for (let i = 0; i < dynamicBodies.length; i += 1) {
      World.remove(engine.world, dynamicBodies[i]);
    }
    dynamicBodies.length = 0;
    bodyMeta.clear();
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function createNuclearBarrel(bin, value) {
    const w = random(12, 16);
    const h = random(15, 20);
    const x = random(bin.x - (bin.width / 2 - 22), bin.x + (bin.width / 2 - 22));

    const barrel = Bodies.rectangle(x, -30, w, h, {
      restitution: 0.02,
      friction: 0.86,
      frictionAir: 0.018,
      density: 0.0027
    });

    Body.setAngle(barrel, random(-0.2, 0.2));
    bodyMeta.set(barrel.id, {
      type: "nuclear",
      stream: "nuclear",
      color: "#65a30d",
      accent: "#1a2e05",
      value,
      counted: false
    });
    return barrel;
  }

  function createWindShard(bin, value) {
    const x = random(bin.x - (bin.width / 2 - 24), bin.x + (bin.width / 2 - 24));
    const size = random(8, 13);
    const points = [
      { x: -size * 0.95, y: size * 0.28 },
      { x: size, y: 0 },
      { x: -size * 0.24, y: -size * 0.7 }
    ];

    const shard = Bodies.fromVertices(x, -20, [points], {
      restitution: 0.06,
      friction: 0.8,
      frictionAir: 0.015,
      density: 0.0017
    }, true);

    Body.setAngle(shard, random(-0.8, 0.8));
    bodyMeta.set(shard.id, {
      type: "wind",
      stream: "wind",
      color: "#14b8a6",
      accent: "#164e63",
      value,
      counted: false
    });
    return shard;
  }

  function createSolarPanelPiece(bin, value) {
    const w = random(13, 18);
    const h = random(7, 11);
    const x = random(bin.x - (bin.width / 2 - 24), bin.x + (bin.width / 2 - 24));

    const piece = Bodies.rectangle(x, -20, w, h, {
      restitution: 0.03,
      friction: 0.84,
      frictionAir: 0.018,
      chamfer: { radius: 1 },
      density: 0.0019
    });

    Body.setAngle(piece, random(-0.55, 0.55));
    bodyMeta.set(piece.id, {
      type: "solar",
      stream: "solar",
      color: "#f59e0b",
      accent: "#0f172a",
      value,
      counted: false
    });
    return piece;
  }

  function spawnWaste(ts) {
    if (!running) {
      return;
    }

    const intensity = parseFloat(intensitySlider.value) || 1;
    Object.values(bins).forEach((bin) => {
      const state = streamState[bin.key];
      if (!state || state.queue.length === 0) {
        return;
      }

      const threshold = bin.spawnBase / intensity;
      if (ts - lastSpawnTs[bin.key] < threshold) {
        return;
      }

      lastSpawnTs[bin.key] = ts;
      const value = state.queue.shift();
      let body;

      if (bin.key === "nuclear") {
        body = createNuclearBarrel(bin, value);
      } else if (bin.key === "wind") {
        body = createWindShard(bin, value);
      } else {
        body = createSolarPanelPiece(bin, value);
      }

      state.spawned += 1;
      dynamicBodies.push(body);
      World.add(engine.world, body);
    });
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawBackground() {
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#f6fbff");
    grd.addColorStop(0.55, "#edf3fa");
    grd.addColorStop(1, "#dfe8f3");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }

  function drawBins() {
    Object.values(bins).forEach((bin) => {
      const x = bin.x - bin.width / 2;
      const y = bin.y - bin.height / 2;

      ctx.save();
      drawRoundedRect(x, y, bin.width, bin.height, 14);
      ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = bin.color;
      ctx.stroke();

      // Front rim + label plate makes each container read as an actual bin.
      drawRoundedRect(x + 10, y + 8, bin.width - 20, 36, 10);
      ctx.fillStyle = bin.color;
      ctx.fill();

      ctx.font = "700 14px system-ui, sans-serif";
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(bin.label + " BIN", bin.x, y + 31);

      ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
      drawRoundedRect(x + 20, y + 54, bin.width - 40, bin.height - 74, 8);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 7; i += 1) {
        const gx = x + 36 + i * ((bin.width - 72) / 6);
        ctx.beginPath();
        ctx.moveTo(gx, y + 64);
        ctx.lineTo(gx, y + bin.height - 14);
        ctx.stroke();
      }

      ctx.fillStyle = bin.accent;
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillText("target: " + formatNum(bin.target) + " " + bin.unitLabel, bin.x, y + bin.height + 16);
      ctx.restore();
    });

    ctx.fillStyle = "#475569";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Finite simulation. Items stop spawning exactly at configured data target.", 20, H - 14);
  }

  function drawBody(body, meta) {
    const vertices = body.vertices;
    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < vertices.length; i += 1) {
      ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
    ctx.stroke();

    if (meta.type === "nuclear") {
      const pos = body.position;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(body.angle);
      ctx.strokeStyle = meta.accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 3.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2.6, -0.4);
      ctx.lineTo(2.6, -0.4);
      ctx.moveTo(-1.4, -2.9);
      ctx.lineTo(0, 0);
      ctx.lineTo(1.4, -2.9);
      ctx.moveTo(-1.4, 2.9);
      ctx.lineTo(0, 0);
      ctx.lineTo(1.4, 2.9);
      ctx.stroke();
      ctx.restore();
    }

    if (meta.type === "solar") {
      const pos = body.position;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(body.angle);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-5.5, -2.2);
      ctx.lineTo(5.5, -2.2);
      ctx.moveTo(-5.5, 0);
      ctx.lineTo(5.5, 0);
      ctx.moveTo(-5.5, 2.2);
      ctx.lineTo(5.5, 2.2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function addImpactParticles(body, meta) {
    for (let i = 0; i < 4; i += 1) {
      particles.push({
        x: body.position.x,
        y: body.position.y,
        vx: random(-1.2, 1.2),
        vy: random(-1.8, -0.3),
        size: random(1.2, 2.2),
        life: random(14, 26),
        color: meta.type === "nuclear" ? "rgba(163, 230, 53, 0.6)" : meta.type === "wind" ? "rgba(45, 212, 191, 0.6)" : "rgba(251, 191, 36, 0.62)"
      });
    }
  }

  function updateStats() {
    const nuclearText = formatNum(totals.nuclear) + " / " + formatNum(bins.nuclear.target);
    const windText = formatNum(totals.wind) + " / " + formatNum(bins.wind.target);
    const solarText = formatNum(totals.solar) + " / " + formatNum(bins.solar.target);

    if (bins.nuclear.countEl) {
      bins.nuclear.countEl.textContent = nuclearText;
    }
    if (bins.wind.countEl) {
      bins.wind.countEl.textContent = windText;
    }
    if (bins.solar.countEl) {
      bins.solar.countEl.textContent = solarText;
    }
  }

  function insideBin(body, streamKey) {
    const bin = bins[streamKey];
    if (!bin) {
      return false;
    }

    const left = bin.x - bin.width / 2 + 18;
    const right = bin.x + bin.width / 2 - 18;
    const top = bin.y - bin.height / 2 + 56;
    const bottom = bin.y + bin.height / 2 - 10;

    return body.position.x > left && body.position.x < right && body.position.y > top && body.position.y < bottom;
  }

  function attemptCollect(body) {
    const meta = bodyMeta.get(body.id);
    if (!meta || meta.counted) {
      return;
    }

    if (!insideBin(body, meta.stream)) {
      return;
    }

    totals[meta.type] += meta.value;
    meta.counted = true;
    Body.setVelocity(body, Vector.create(body.velocity.x * 0.2, body.velocity.y * 0.2));
    addImpactParticles(body, meta);
  }

  function handleCollisions(event) {
    const pairs = event.pairs;

    for (let i = 0; i < pairs.length; i += 1) {
      const pair = pairs[i];
      const bodyA = pair.bodyA;
      const bodyB = pair.bodyB;
      attemptCollect(bodyA);
      attemptCollect(bodyB);
    }

    updateStats();
  }

  function pruneBodies() {
    for (let i = dynamicBodies.length - 1; i >= 0; i -= 1) {
      const body = dynamicBodies[i];
      const pos = body.position;
      if (pos.y > H + 140 || pos.x < -100 || pos.x > W + 100) {
        World.remove(engine.world, body);
        bodyMeta.delete(body.id);
        dynamicBodies.splice(i, 1);
      }
    }

    const maxBodies = 900;
    if (dynamicBodies.length > maxBodies) {
      const toRemove = dynamicBodies.length - maxBodies;
      for (let i = 0; i < toRemove; i += 1) {
        const body = dynamicBodies.shift();
        if (body) {
          World.remove(engine.world, body);
          bodyMeta.delete(body.id);
        }
      }
    }
  }

  function drawScene() {
    drawBackground();
    drawBins();

    for (let i = 0; i < dynamicBodies.length; i += 1) {
      const body = dynamicBodies[i];
      const meta = bodyMeta.get(body.id);
      if (meta) {
        drawBody(body, meta);
      }
    }

    drawParticles();
  }

  function frame(ts) {
    spawnWaste(ts);
    pruneBodies();
    drawScene();
    requestAnimationFrame(frame);
  }

  function resetSimulation() {
    totals.nuclear = 0;
    totals.wind = 0;
    totals.solar = 0;
    updateStats();

    removeDynamicBodies();
    particles.length = 0;
    lastSpawnTs = { nuclear: 0, wind: 0, solar: 0 };
    streamState.nuclear.queue = buildQueue(bins.nuclear.target, bins.nuclear.chunk);
    streamState.wind.queue = buildQueue(bins.wind.target, bins.wind.chunk);
    streamState.solar.queue = buildQueue(bins.solar.target, bins.solar.chunk);
    streamState.nuclear.spawned = 0;
    streamState.wind.spawned = 0;
    streamState.solar.spawned = 0;
  }

  startBtn.addEventListener("click", function () {
    running = true;
    startBtn.classList.add("active");
    pauseBtn.classList.remove("active");
  });

  pauseBtn.addEventListener("click", function () {
    running = false;
    pauseBtn.classList.add("active");
    startBtn.classList.remove("active");
  });

  resetBtn.addEventListener("click", function () {
    resetSimulation();
  });

  addWorldBounds();
  addBinBodies(bins.nuclear);
  addBinBodies(bins.wind);
  addBinBodies(bins.solar);
  updateStats();

  Events.on(engine, "collisionStart", handleCollisions);
  Runner.run(runner, engine);
  requestAnimationFrame(frame);
})();
