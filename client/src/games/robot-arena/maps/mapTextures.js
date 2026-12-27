// ============================================================================
// PROCEDURAL CANVAS TEXTURES FOR ROBOT ARENA MAPS
// Zero external dependencies, fast browser generation, explicit GPU disposal.
// ============================================================================

import * as THREE from 'three';

function createCanvas(w = 256, h = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function makeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor && 'colorSpace' in tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function addNoise(ctx, w, h, alpha = 0.08, step = 4) {
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const v = Math.floor(Math.random() * 255);
      ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * alpha})`;
      ctx.fillRect(x, y, step, step);
    }
  }
}

// ----------------------------------------------------------------------------
// MAP 1: ABANDONED CITY TEXTURES
// ----------------------------------------------------------------------------
export function createAbandonedCityTextures() {
  // Cracked Asphalt
  const asphaltC = createCanvas(512, 512);
  const aCtx = asphaltC.getContext('2d');
  aCtx.fillStyle = '#313438';
  aCtx.fillRect(0, 0, 512, 512);
  addNoise(aCtx, 512, 512, 0.14, 4);
  aCtx.strokeStyle = 'rgba(15,17,20,0.65)';
  aCtx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 60;
      y += (Math.random() - 0.5) * 60;
      aCtx.lineTo(x, y);
    }
    aCtx.stroke();
  }
  const asphalt = makeTexture(asphaltC, 6, 6);

  // Weathered Concrete
  const concC = createCanvas(256, 256);
  const cCtx = concC.getContext('2d');
  cCtx.fillStyle = '#6b6f6c';
  cCtx.fillRect(0, 0, 256, 256);
  addNoise(cCtx, 256, 256, 0.12, 4);
  cCtx.strokeStyle = 'rgba(40,42,40,0.35)';
  cCtx.lineWidth = 2;
  for (let i = 0; i < 256; i += 64) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, 256);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(256, i);
    cCtx.stroke();
  }
  // Grime streaks
  for (let i = 0; i < 12; i++) {
    const gx = Math.random() * 256;
    const g = cCtx.createLinearGradient(gx, 0, gx, 140);
    g.addColorStop(0, 'rgba(30,28,24,0.35)');
    g.addColorStop(1, 'rgba(30,28,24,0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(gx, 0, 6 + Math.random() * 14, 140);
  }
  const concrete = makeTexture(concC, 2, 2);

  // Ruined Brick Wall
  const brickC = createCanvas(256, 256);
  const bCtx = brickC.getContext('2d');
  bCtx.fillStyle = '#403c38';
  bCtx.fillRect(0, 0, 256, 256);
  const bh = 24;
  const bw = 56;
  for (let row = 0; row < 256 / bh + 1; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 256 / bw + 1; col++) {
      const shade = 95 + Math.floor(Math.random() * 45);
      bCtx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.56)}, ${Math.floor(shade * 0.45)})`;
      bCtx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  addNoise(bCtx, 256, 256, 0.1, 4);
  const brick = makeTexture(brickC, 2, 2);

  // Damaged Building Facade with Windows
  const winC = createCanvas(256, 256);
  const wCtx = winC.getContext('2d');
  wCtx.fillStyle = '#525659';
  wCtx.fillRect(0, 0, 256, 256);
  addNoise(wCtx, 256, 256, 0.1, 4);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = 12 + c * 62;
      const wy = 14 + r * 62;
      const broken = Math.random() > 0.45;
      const lit = !broken && Math.random() > 0.85;
      wCtx.fillStyle = broken ? '#17191c' : lit ? '#b49456' : '#2a3845';
      wCtx.fillRect(wx, wy, 40, 42);
      wCtx.strokeStyle = '#36393c';
      wCtx.lineWidth = 3;
      wCtx.strokeRect(wx, wy, 40, 42);
      if (broken) {
        wCtx.fillStyle = '#40515e';
        wCtx.beginPath();
        wCtx.moveTo(wx, wy);
        wCtx.lineTo(wx + 16, wy + 12);
        wCtx.lineTo(wx + 6, wy + 26);
        wCtx.lineTo(wx, wy + 42);
        wCtx.closePath();
        wCtx.fill();
      }
    }
  }
  const facade = makeTexture(winC, 1, 2);

  return { asphalt, concrete, brick, facade };
}

// ----------------------------------------------------------------------------
// MAP 2: DESERT MILITARY BASE TEXTURES
// ----------------------------------------------------------------------------
export function createDesertMilitaryTextures() {
  // Desert Sand Ripples
  const sandC = createCanvas(512, 512);
  const sCtx = sandC.getContext('2d');
  sCtx.fillStyle = '#c49a6c';
  sCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) {
    const g = sCtx.createLinearGradient(0, y, 0, y + 16);
    g.addColorStop(0, 'rgba(225,190,140,0.22)');
    g.addColorStop(0.5, 'rgba(130,90,50,0.18)');
    g.addColorStop(1, 'rgba(225,190,140,0.22)');
    sCtx.fillStyle = g;
    sCtx.fillRect(0, y, 512, 16);
  }
  addNoise(sCtx, 512, 512, 0.1, 4);
  const sand = makeTexture(sandC, 10, 10);

  // Military Tarmac
  const tarC = createCanvas(256, 256);
  const tCtx = tarC.getContext('2d');
  tCtx.fillStyle = '#736555';
  tCtx.fillRect(0, 0, 256, 256);
  addNoise(tCtx, 256, 256, 0.14, 4);
  tCtx.strokeStyle = 'rgba(60,48,36,0.35)';
  tCtx.lineWidth = 2;
  tCtx.strokeRect(4, 4, 248, 248);
  const tarmac = makeTexture(tarC, 8, 8);

  // Corrugated Shipping Container
  const corrC = createCanvas(256, 256);
  const oCtx = corrC.getContext('2d');
  oCtx.fillStyle = '#ffffff';
  oCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    oCtx.fillStyle = 'rgba(0,0,0,0.16)';
    oCtx.fillRect(x, 0, 6, 256);
    oCtx.fillStyle = 'rgba(255,255,255,0.12)';
    oCtx.fillRect(x + 6, 0, 4, 256);
  }
  addNoise(oCtx, 256, 256, 0.08, 4);
  const corrugated = makeTexture(corrC, 2, 1);

  // Sandbag Weave
  const bagC = createCanvas(256, 256);
  const bgCtx = bagC.getContext('2d');
  bgCtx.fillStyle = '#b19468';
  bgCtx.fillRect(0, 0, 256, 256);
  bgCtx.strokeStyle = 'rgba(72,56,34,0.28)';
  bgCtx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    bgCtx.beginPath();
    bgCtx.moveTo(i, 0);
    bgCtx.lineTo(i, 256);
    bgCtx.stroke();
    bgCtx.beginPath();
    bgCtx.moveTo(0, i);
    bgCtx.lineTo(256, i);
    bgCtx.stroke();
  }
  const sandbag = makeTexture(bagC, 2, 2);

  return { sand, tarmac, corrugated, sandbag };
}

// ----------------------------------------------------------------------------
// MAP 3: FUTURISTIC ARENA TEXTURES
// ----------------------------------------------------------------------------
export function createFuturisticArenaTextures() {
  // Metallic Hex / Circuit Floor
  const floorC = createCanvas(512, 512);
  const fCtx = floorC.getContext('2d');
  fCtx.fillStyle = '#11152c';
  fCtx.fillRect(0, 0, 512, 512);
  fCtx.strokeStyle = 'rgba(56,189,248,0.28)';
  fCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();
  }
  // Sub-panel accents
  fCtx.fillStyle = 'rgba(168,85,247,0.08)';
  for (let x = 0; x < 512; x += 128) {
    for (let y = 0; y < 512; y += 128) {
      fCtx.fillRect(x + 8, y + 8, 48, 48);
    }
  }
  fCtx.strokeStyle = 'rgba(168,85,247,0.35)';
  fCtx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const sx = Math.floor(Math.random() * 8) * 64;
    const sy = Math.floor(Math.random() * 8) * 64;
    fCtx.strokeRect(sx + 6, sy + 6, 52, 52);
  }
  const techFloor = makeTexture(floorC, 6, 6);

  // Brushed Sci-Fi Wall Panel
  const wallC = createCanvas(256, 256);
  const wCtx = wallC.getContext('2d');
  wCtx.fillStyle = '#1a203c';
  wCtx.fillRect(0, 0, 256, 256);
  wCtx.strokeStyle = '#334170';
  wCtx.lineWidth = 4;
  wCtx.strokeRect(6, 6, 244, 244);
  wCtx.strokeStyle = 'rgba(56,189,248,0.45)';
  wCtx.lineWidth = 2;
  wCtx.beginPath();
  wCtx.moveTo(20, 20);
  wCtx.lineTo(236, 20);
  wCtx.stroke();
  wCtx.strokeStyle = 'rgba(168,85,247,0.45)';
  wCtx.beginPath();
  wCtx.moveTo(20, 236);
  wCtx.lineTo(236, 236);
  wCtx.stroke();
  addNoise(wCtx, 256, 256, 0.05, 4);
  const techWall = makeTexture(wallC, 2, 1);

  return { techFloor, techWall };
}

export function disposeTextureBundle(bundle) {
  if (!bundle) return;
  Object.values(bundle).forEach((tex) => {
    if (tex && typeof tex.dispose === 'function') {
      tex.dispose();
    }
  });
}
