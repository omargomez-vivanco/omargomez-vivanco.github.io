// The original TRIDENT demo renderer, fitted to the portfolio preview panel.
const canvas = document.querySelector("[data-trident-hologram]");
const ctx = canvas?.getContext("2d");

if (ctx) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = 2 * Math.PI;
  const phi = (1 + Math.sqrt(5)) / 2;
  const normalize = ([x, y, z]) => {
    const length = Math.hypot(x, y, z);
    return [x / length, y / length, z / length];
  };
  const vertices = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map(normalize);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const edgeKey = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;

  for (let level = 0; level < 2; level++) {
    const midpoints = new Map();
    const midpoint = (a, b) => {
      const key = edgeKey(a, b);
      if (!midpoints.has(key)) {
        midpoints.set(key, vertices.length);
        vertices.push(normalize(vertices[a].map((value, axis) => value + vertices[b][axis])));
      }
      return midpoints.get(key);
    };
    faces = faces.flatMap(([a, b, c]) => {
      const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    });
  }

  const edges = new Map();
  for (const [a, b, c] of faces) {
    for (const [start, end] of [[a, b], [b, c], [c, a]]) {
      edges.set(edgeKey(start, end), [start, end]);
    }
  }

  // Cache the nebula and the particle glow so animation only draws geometry and sprites.
  const nebula = document.createElement("canvas");
  nebula.width = 720;
  nebula.height = 350;
  const sky = nebula.getContext("2d");
  let seed = 12481;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function glow(context, x, y, radius, color) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  glow(sky, 360, 163, 180, "#07547742");
  for (let i = 0; i < 170; i++) {
    const x = 55 + random() * 610;
    const y = 184 - (x - 360) * .15 + Math.sin(x * .023) * 22 + (random() - .5) * 84;
    glow(sky, x, y, 5 + random() * 30, i % 4 ? "#1070d013" : "#1aa9ff25");
  }
  for (let i = 0; i < 190; i++) {
    const x = 12 + random() * 696;
    const y = 24 + random() * 270;
    const size = .35 + random() * .75;
    sky.fillStyle = i % 9 ? "#63baff53" : "#a4eaffb5";
    sky.fillRect(x, y, size, size);
  }

  const spark = document.createElement("canvas");
  spark.width = spark.height = 28;
  const light = spark.getContext("2d");
  glow(light, 14, 14, 13, "#00ccff85");
  glow(light, 14, 14, 5, "#78f5ff");
  glow(light, 14, 14, 2.3, "#ffffff");

  const width = 670;
  const height = 324;
  let frame = 0;
  let last = 0;
  let time = 0;
  let onScreen = false;

  function particle(x, y, size, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(spark, x - size / 2, y - size / 2, size, size);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, size * .085), 0, tau);
    ctx.fillStyle = "#c7ffff";
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!canvas.width || !canvas.height) return;
    const isLight = document.documentElement.dataset.theme === "light";
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(nebula, 0, 0, width, height);

    const r = 128;
    const cx = width / 2;
    const cy = 141;
    const platformY = cy + r * 1.12;
    const span = Math.min(width * .47, r * 1.63);

    ctx.save();
    ctx.translate(cx, platformY);
    ctx.scale(1, .155);
    glow(ctx, 0, 0, span, isLight ? "#007da846" : "#00cfff55");
    ctx.restore();
    for (const scale of [.35, .52, .72, .88, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx, platformY, span * scale, r * .145 * scale, 0, 0, tau);
      ctx.lineWidth = scale === .72 ? 1.7 : 1;
      ctx.strokeStyle = isLight
        ? (scale === .72 ? "#007b9fce" : "#058aab90")
        : (scale === .72 ? "#58f3ffd9" : "#1cbadb90");
      ctx.stroke();
    }

    const orbits = [
      {tilt: -.18, flatten: .27, offset: -.12, speed: .39, phase: .6},
      {tilt: .22, flatten: .25, offset: .14, speed: -.32, phase: 2.4},
    ];
    function orbit(ring, front) {
      const cos = Math.cos(ring.tilt), sin = Math.sin(ring.tilt);
      function point(angle) {
        const x = span * Math.cos(angle);
        const y = r * ring.flatten * Math.sin(angle);
        return [cx + x * cos - y * sin, cy + r * ring.offset + x * sin + y * cos];
      }
      const start = front ? 0 : Math.PI;
      ctx.beginPath();
      ctx.moveTo(...point(start));
      for (let i = 1; i <= 42; i++) ctx.lineTo(...point(start + Math.PI * i / 42));
      ctx.lineWidth = front ? 1.1 : .85;
      ctx.strokeStyle = isLight
        ? (front ? "#007b9fca" : "#1183a88c")
        : (front ? "#32eaffcb" : "#27bce592");
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const angle = ring.phase + i * tau / 3 + time * ring.speed;
        if ((Math.sin(angle) >= 0) === front) {
          const [x, y] = point(angle);
          particle(x, y, front ? 24 : 17, front ? .98 : .68);
        }
      }
    }

    for (const ring of orbits) orbit(ring, false);

    const yaw = .54 + time * .23;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const pitch = .24;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const points = vertices.map(([x, y, z]) => {
      const tiltedY = y * cp - z * sp;
      const tiltedZ = y * sp + z * cp;
      return [cx + r * (x * cos + tiltedZ * sin), cy + r * tiltedY, tiltedZ * cos - x * sin];
    });

    glow(ctx, cx, cy, r * 1.2, "#00cbff30");
    const body = ctx.createRadialGradient(cx - r * .29, cy - r * .37, r * .08, cx, cy, r);
    body.addColorStop(0, isLight ? "#2b829dea" : "#126286ed");
    body.addColorStop(.49, isLight ? "#155e7aef" : "#064368ed");
    body.addColorStop(.86, isLight ? "#0b3954ed" : "#04283bed");
    body.addColorStop(.97, "#087897e8");
    body.addColorStop(1, "#43efffee");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, tau);
    ctx.fillStyle = body;
    ctx.fill();

    // Bucket edges by depth to draw the mesh in a few strokes per frame.
    const paths = Array.from({length: 5}, () => new Path2D());
    for (const [a, b] of edges.values()) {
      const [ax, ay, az] = points[a];
      const [bx, by, bz] = points[b];
      const depth = (az + bz) / 2;
      const bucket = depth < 0 ? 0 : Math.min(4, 1 + Math.floor(depth * 4));
      paths[bucket].moveTo(ax, ay);
      paths[bucket].lineTo(bx, by);
    }
    const mesh = ["#20aeda29", "#44e3ff69", "#58edff8c", "#67f3ffb5", "#84f6ffd0"];
    paths.forEach((path, index) => {
      ctx.lineWidth = index > 1 ? .95 : .7;
      ctx.strokeStyle = mesh[index];
      ctx.stroke(path);
    });

    points.forEach(([x, y, z], index) => {
      if (z < -.1) return;
      const bright = index % 4 === 0 || index % 9 === 0;
      if (bright) {
        particle(x, y, r * .17, .72 + .26 * z);
      } else {
        ctx.fillStyle = "#79edffb0";
        ctx.fillRect(x - .65, y - .65, 1.3, 1.3);
      }
    });
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, tau);
    ctx.strokeStyle = "#8ef8ff";
    ctx.lineWidth = 1.65;
    ctx.shadowColor = "#00deff";
    ctx.shadowBlur = 8 * canvas.width / width;
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (const ring of orbits) orbit(ring, true);
  }

  function animate(now) {
    time += last ? Math.min(now - last, 60) / 1000 : 0;
    last = now;
    draw();
    frame = requestAnimationFrame(animate);
  }

  function update() {
    cancelAnimationFrame(frame);
    last = 0;
    draw();
    if (!motion.matches && onScreen && !document.hidden) frame = requestAnimationFrame(animate);
  }

  new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(devicePixelRatio, 1.75);
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    draw();
    canvas.toggleAttribute("data-rendered", canvas.width > 0 && canvas.height > 0);
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting && entry.intersectionRatio > 0;
    update();
  }).observe(canvas);

  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  document.addEventListener("visibilitychange", update);
  motion.addEventListener("change", update);
}
