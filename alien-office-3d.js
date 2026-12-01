const stage = document.getElementById('office-stage');
const canvas = document.getElementById('office-canvas');
const fallback = document.getElementById('office-fallback');
const loading = document.getElementById('office-loading');
const pauseButton = document.getElementById('office-pause');
const agentList = document.getElementById('office-agent-list');
const selectedLabel = document.getElementById('office-selected');
const terminalText = document.getElementById('office-terminal-text');

const agentInfo = [
  { name: 'Memeguel', model: 'Orchestrator', light: '#6fe36f', dark: '#2f8f3a', slot: [0, -1.8], offset: 0 },
  { name: 'Zorp', model: 'Claude Code', light: '#5bb0ff', dark: '#2a63b8', slot: [-3.25, -0.1], offset: 1.2 },
  { name: 'Blip', model: 'Codex', light: '#ff6b6b', dark: '#a82f3a', slot: [3.25, -0.1], offset: 3.1 },
  { name: 'Gleep', model: 'Gemini CLI', light: '#c3c9d1', dark: '#6b7280', slot: [-2.55, 1.8], offset: 5.4 },
  { name: 'Nix', model: 'Qwen', light: '#b7a1ff', dark: '#6952b8', slot: [2.55, 1.8], offset: 12.4 }
];

const stations = [
  { name: 'printing', point: [-5.1, -3.15] },
  { name: 'coffee break', point: [5.1, -3.15] },
  { name: 'planning', point: [0, -3.45] }
];
const cycleLength = 23;
let selectedIndex = 1;
let paused = false;
let elapsed = 0;
let previousTime = performance.now();
let frame = 0;

function showFallback(message) {
  stage.dataset.ready = 'fallback';
  fallback.hidden = false;
  canvas.hidden = true;
  pauseButton.hidden = true;
  loading.textContent = message || '3D could not load; showing the screenshot preview.';
  terminalText.textContent = 'Screenshot preview only. The 3D library could not be loaded.';
}

function makeScene(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14121f);
  scene.fog = new THREE.Fog(0x14121f, 18, 32);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 7.6, 10.7);
  camera.lookAt(0, 0.6, -0.35);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x14121f, 1);

  scene.add(new THREE.HemisphereLight(0xd9e2ff, 0x30233b, 2.1));
  const key = new THREE.DirectionalLight(0xffedcf, 2.4);
  key.position.set(-4, 9, 6);
  scene.add(key);
  const fill = new THREE.PointLight(0x8f78ff, 18, 13);
  fill.position.set(4, 3, -1);
  scene.add(fill);

  const mat = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const addBox = (parent, size, color, position, materialOptions = {}) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat(color, materialOptions.roughness, materialOptions.metalness));
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  };

  const floorBase = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 9), mat(0x30364d));
  floorBase.rotation.x = -Math.PI / 2;
  floorBase.position.y = -0.08;
  scene.add(floorBase);
  const tileGeometry = new THREE.BoxGeometry(0.96, 0.035, 0.96);
  const tileMats = [mat(0x39405a), mat(0x343b54)];
  for (let z = 0; z < 9; z++) {
    for (let x = 0; x < 14; x++) {
      const tile = new THREE.Mesh(tileGeometry, tileMats[(x + z) % 2]);
      tile.position.set(x - 6.5, -0.015, z - 4);
      scene.add(tile);
    }
  }

  const wall = new THREE.Group();
  scene.add(wall);
  addBox(wall, [13.7, 1.55, 0.16], 0x252b42, [0, 0.76, -4.35]);
  addBox(wall, [13.7, 0.08, 0.2], 0x55506b, [0, 0.12, -4.24]);
  addBox(wall, [2.5, 0.95, 0.09], 0xd8dde6, [0, 1.15, -4.22]);
  addBox(wall, [1.18, 0.045, 0.025], 0x5bb0ff, [-0.42, 1.35, -4.16]);
  addBox(wall, [1.7, 0.045, 0.025], 0xff6b6b, [0.05, 1.18, -4.16]);
  addBox(wall, [0.95, 0.045, 0.025], 0x6fe36f, [-0.32, 1.01, -4.16]);

  // Printer and coffee station echo the destinations in the desktop app.
  const printer = new THREE.Group();
  printer.position.set(-5.05, 0, -3.15);
  scene.add(printer);
  addBox(printer, [0.95, 0.62, 0.62], 0xc9ced6, [0, 0.34, 0]);
  addBox(printer, [0.58, 0.12, 0.5], 0x8e97a7, [0, 0.71, 0]);
  addBox(printer, [0.55, 0.035, 0.19], 0xeff2f8, [0, 0.79, -0.08]);
  addBox(printer, [0.38, 0.04, 0.025], 0x30364d, [0, 0.5, 0.319]);

  const coffee = new THREE.Group();
  coffee.position.set(5.05, 0, -3.15);
  scene.add(coffee);
  const coffeeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.72, 8), mat(0x8b5e3c));
  coffeeBody.position.y = 0.38;
  coffee.add(coffeeBody);
  const coffeeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 8), mat(0x342f4b));
  coffeeTop.position.y = 0.77;
  coffee.add(coffeeTop);
  const steam = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), mat(0xece9f7));
  steam.scale.set(0.7, 1.3, 0.7);
  steam.position.set(0, 0.92, 0);
  coffee.add(steam);

  const desks = [[0, -1.8], [-3.25, -0.1], [3.25, -0.1], [-2.55, 1.8], [2.55, 1.8]];
  const deskMaterial = mat(0x8b5e3c);
  const legMaterial = mat(0x6b4528);
  const screenMaterial = mat(0x101824, 0.45);
  const screenGlow = mat(0x3be3a0, 0.45, 0.1);
  for (const [x, z] of desks) {
    const desk = new THREE.Group();
    desk.position.set(x, 0, z);
    scene.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.76), deskMaterial);
    top.position.y = 0.7;
    desk.add(top);
    for (const dx of [-0.56, 0.56]) for (const dz of [-0.27, 0.27]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.66, 0.09), legMaterial);
      leg.position.set(dx, 0.34, dz);
      desk.add(leg);
    }
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.39, 0.08), screenMaterial);
    monitor.position.set(0, 1.02, -0.19);
    desk.add(monitor);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.025, 0.018), screenGlow);
    screen.position.set(-0.035, 1.11, -0.143);
    desk.add(screen);
    const screenLine = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.018, 0.018), screenGlow);
    screenLine.position.set(-0.09, 1.04, -0.143);
    desk.add(screenLine);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.09), legMaterial);
    stand.position.set(0, 0.83, -0.19);
    desk.add(stand);
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.035, 0.18), mat(0xc9ced6));
    keyboard.position.set(0, 0.79, 0.16);
    desk.add(keyboard);
  }

  const darkEye = mat(0x10131b, 0.34);
  function makeNameTag(text) {
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const context = labelCanvas.getContext('2d');
    context.fillStyle = 'rgba(25,22,39,0.94)';
    context.fillRect(3, 5, 250, 54);
    context.strokeStyle = '#625a7d';
    context.lineWidth = 3;
    context.strokeRect(3, 5, 250, 54);
    context.fillStyle = '#f2efff';
    context.font = 'bold 28px Segoe UI, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 128, 32, 236);
    const texture = new THREE.CanvasTexture(labelCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }));
    tag.scale.set(1.22, 0.31, 1);
    tag.position.set(0, 1.62, 0);
    return tag;
  }

  const agents = agentInfo.map((info, index) => {
    const group = new THREE.Group();
    group.userData.agentIndex = index;
    group.scale.setScalar(1.08);
    scene.add(group);
    const bodyMaterial = mat(info.light, 0.68);
    const shadeMaterial = mat(info.dark, 0.82);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 9, 7), bodyMaterial);
    torso.scale.set(0.92, 1.15, 0.78);
    torso.position.y = 0.46;
    group.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 9, 7), bodyMaterial);
    head.position.set(0, 0.82, 0.025);
    group.add(head);
    for (const x of [-0.095, 0.095]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.047, 7, 5), darkEye);
      eye.position.set(x, 0.84, 0.246);
      group.add(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 4), mat(0xffffff, 0.3));
      glint.position.set(x - 0.012, 0.858, 0.282);
      group.add(glint);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.2, 6), shadeMaterial);
    antenna.position.set(0, 1.105, 0.01);
    group.add(antenna);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 7, 5), mat(0xffe066, 0.42));
    tip.position.set(0, 1.23, 0.01);
    group.add(tip);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), shadeMaterial);
    leftArm.position.set(-0.27, 0.48, 0.02);
    group.add(leftArm);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.27;
    group.add(rightArm);
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.13), shadeMaterial);
    leftLeg.position.set(-0.105, 0.14, 0);
    group.add(leftLeg);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.105;
    group.add(rightLeg);
    group.add(makeNameTag(info.name));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.025, 5, 28), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    ring.visible = index === selectedIndex;
    group.add(ring);
    const station = stations[index % stations.length];
    return { ...info, group, ring, leftArm, rightArm, leftLeg, rightLeg, station, status: 'working', node: null };
  });

  const mail = agentInfo.map(() => {
    const envelope = new THREE.Group();
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.035), mat(0xf2eefb));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.045), mat(0xe23b4e));
    stripe.position.set(0, 0.025, 0.025);
    envelope.add(paper, stripe);
    envelope.visible = false;
    scene.add(envelope);
    return envelope;
  });

  function setSelected(index) {
    selectedIndex = index;
    agents.forEach((agent, i) => {
      agent.ring.visible = i === index;
      agent.node?.setAttribute('aria-pressed', String(i === index));
    });
    updateTerminal();
  }

  function updateTerminal() {
    const agent = agents[selectedIndex];
    selectedLabel.textContent = `${agent.name} · ${agent.model} · ${agent.status}`;
    terminalText.textContent = `PREVIEW MODE\n$ ${agent.name}: ${agent.status}\n\nNo agent CLI is connected to this browser simulation.`;
  }

  function buildRoster() {
    agentList.replaceChildren();
    agents.forEach((agent, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'office-agent';
      button.setAttribute('aria-pressed', String(index === selectedIndex));
      const dot = document.createElement('span');
      dot.className = 'office-dot';
      dot.style.background = agent.light;
      const name = document.createElement('span');
      name.textContent = `${agent.name} · ${agent.model}`;
      const status = document.createElement('small');
      status.textContent = agent.status;
      button.append(dot, name, status);
      button.addEventListener('click', () => setSelected(index));
      agentList.appendChild(button);
      agent.node = button;
      agent.statusNode = status;
    });
  }

  function routeToStation(desk, spot) {
    const side = desk[0] < 0 ? -5.55 : 5.55;
    const back = -3.55;
    return [desk, [side, desk[1]], [side, back], [spot[0], back], spot];
  }

  function routePosition(points, progress) {
    const lengths = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const length = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
      lengths.push(length);
      total += length;
    }
    let remaining = Math.max(0, Math.min(1, progress)) * total;
    for (let i = 0; i < lengths.length; i++) {
      if (remaining <= lengths[i] || i === lengths.length - 1) {
        const t = lengths[i] ? remaining / lengths[i] : 0;
        return [
          points[i][0] + (points[i + 1][0] - points[i][0]) * t,
          points[i][1] + (points[i + 1][1] - points[i][1]) * t
        ];
      }
      remaining -= lengths[i];
    }
    return points[points.length - 1];
  }

  function updateAgent(agent, index, time) {
    const phase = (time + agent.offset) % cycleLength;
    const desk = agent.slot;
    const spot = agent.station.point;
    const route = routeToStation(desk, spot);
    let x = desk[0];
    let z = desk[1];
    let status = 'working';
    let walking = false;
    let routeProgress = null;
    let direction = 1;
    let dx = 0;
    let dz = 0;

    if (index !== 0 && phase >= 12 && phase < 15.8) {
      routeProgress = (phase - 12) / 3.8;
      [x, z] = routePosition(route, routeProgress);
      status = 'walking';
      walking = true;
    } else if (index !== 0 && phase >= 15.8 && phase < 18.2) {
      x = spot[0];
      z = spot[1];
      status = agent.station.name;
    } else if (index !== 0 && phase >= 18.2 && phase < 22) {
      const homeProgress = (phase - 18.2) / 3.8;
      routeProgress = 1 - homeProgress;
      direction = -1;
      [x, z] = routePosition(route, routeProgress);
      status = 'walking';
      walking = true;
    } else if (index !== 0 && phase >= 22) {
      status = 'reporting';
    }

    if (walking && routeProgress !== null) {
      const ahead = routePosition(route, Math.max(0, Math.min(1, routeProgress + direction * 0.015)));
      dx = ahead[0] - x;
      dz = ahead[1] - z;
    }
    const step = walking ? Math.sin(time * 11 + index) * 0.055 : 0;
    agent.group.position.set(x, Math.abs(step), z);
    if (walking && (Math.abs(dx) + Math.abs(dz) > 0)) agent.group.rotation.y = Math.atan2(dx, dz);
    agent.leftLeg.rotation.x = walking ? Math.sin(time * 11 + index) * 0.55 : 0;
    agent.rightLeg.rotation.x = walking ? -Math.sin(time * 11 + index) * 0.55 : 0;
    const typing = status === 'working' ? Math.sin(time * 15 + index) * 0.12 : 0;
    agent.leftArm.rotation.x = typing;
    agent.rightArm.rotation.x = -typing;

    if (agent.status !== status) {
      agent.status = status;
      if (agent.statusNode) agent.statusNode.textContent = status;
      if (selectedIndex === index) updateTerminal();
    }

    const envelope = mail[index];
    if (index !== 0 && phase >= 22) {
      const t = phase - 22;
      const boss = agents[0].slot;
      envelope.visible = true;
      envelope.position.set(desk[0] + (boss[0] - desk[0]) * t, 1.55 + Math.sin(t * Math.PI) * 0.25, desk[1] + (boss[1] - desk[1]) * t);
      envelope.rotation.y = -0.15;
    } else {
      envelope.visible = false;
    }
  }

  buildRoster();
  setSelected(selectedIndex);
  stage.dataset.ready = 'true';
  loading.hidden = true;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(agents.map((agent) => agent.group), true)[0];
    if (!hit) return;
    let object = hit.object;
    while (object && !Number.isInteger(object.userData.agentIndex)) object = object.parent;
    if (object) setSelected(object.userData.agentIndex);
  });

  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.textContent = paused ? 'Resume motion' : 'Pause motion';
    pauseButton.setAttribute('aria-pressed', String(paused));
  });
  document.getElementById('office-brief').addEventListener('click', () => {
    setSelected(0);
    terminalText.textContent = 'PREVIEW ONLY\n$ Briefing preview selected.\n\nNo message or CLI command was sent.';
  });

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  function animate(now) {
    const delta = Math.min(0.05, Math.max(0, (now - previousTime) / 1000));
    previousTime = now;
    if (!paused) elapsed += delta;
    agents.forEach((agent, index) => updateAgent(agent, index, elapsed));
    frame += 1;
    if (frame % 20 === 0) {
      stage.dataset.frame = String(frame);
      stage.dataset.agentPositions = agents.map((agent) => `${agent.group.position.x.toFixed(2)},${agent.group.position.z.toFixed(2)}`).join('|');
    }
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  window.alienOfficePreview = {
    getPositions: () => agents.map((agent) => [agent.group.position.x, agent.group.position.z]),
    getStatuses: () => agents.map((agent) => agent.status)
  };
  requestAnimationFrame(animate);
}

(async () => {
  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    makeScene(THREE);
  } catch (error) {
    console.warn('Alien Office 3D preview could not start:', error);
    showFallback('3D library unavailable; showing the screenshot preview.');
  }
})();
