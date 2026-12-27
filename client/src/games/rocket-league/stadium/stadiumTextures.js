// ============================================================================
// ROCKET LEAGUE STADIUM — PROCEDURAL CANVAS TEXTURES
// Reusable, lightweight sports stadium textures with explicit GPU disposal.
// ============================================================================

import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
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

export function createStadiumTextures(baseFloorHex = '#0c1f2e', blueHex = '#00e5ff', orangeHex = '#ff6a00') {
  // 1. Mowed Pro Football Pitch Turf
  const turfC = makeCanvas(512, 512);
  const tCtx = turfC.getContext('2d');
  const baseCol = new THREE.Color(baseFloorHex);
  const darkCol = baseCol.clone().multiplyScalar(0.88);
  const lightCol = baseCol.clone().lerp(new THREE.Color('#1d4b3e'), 0.25).multiplyScalar(1.12);

  const stripes = 8;
  const stripeH = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    tCtx.fillStyle = `#${(i % 2 === 0 ? lightCol : darkCol).getHexString()}`;
    tCtx.fillRect(0, i * stripeH, 512, stripeH);
  }
  // Subtle micro turf grain
  for (let y = 0; y < 512; y += 4) {
    for (let x = 0; x < 512; x += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      tCtx.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.045})`;
      tCtx.fillRect(x, y, 4, 4);
    }
  }
  const turf = finalizeTexture(turfC, 1, 2, true);

  // 2. Transparent Hex Glass Safety Barrier Pattern
  const glassC = makeCanvas(256, 256);
  const gCtx = glassC.getContext('2d');
  gCtx.clearRect(0, 0, 256, 256);
  gCtx.strokeStyle = 'rgba(200, 230, 255, 0.28)';
  gCtx.lineWidth = 2;
  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 256 / dy + 2; row++) {
    for (let col = -1; col < 256 / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      gCtx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (k === 0) gCtx.moveTo(px, py);
        else gCtx.lineTo(px, py);
      }
      gCtx.closePath();
      gCtx.stroke();
    }
  }
  // Subtle vertical structural seams
  gCtx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  gCtx.lineWidth = 3;
  gCtx.beginPath();
  gCtx.moveTo(0, 0);
  gCtx.lineTo(0, 256);
  gCtx.stroke();
  const hexGlass = finalizeTexture(glassC, 6, 2, true);

  // 3. LED Advertisement Ribbon Board
  const adC = makeCanvas(1024, 128);
  const aCtx = adC.getContext('2d');
  const grad = aCtx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#070b18');
  grad.addColorStop(0.25, '#0f172a');
  grad.addColorStop(0.5, '#070b18');
  grad.addColorStop(0.75, '#0f172a');
  grad.addColorStop(1, '#070b18');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, 1024, 128);

  // Top & bottom glowing LED rails
  aCtx.fillStyle = blueHex;
  aCtx.fillRect(0, 0, 512, 8);
  aCtx.fillRect(0, 120, 512, 8);
  aCtx.fillStyle = orangeHex;
  aCtx.fillRect(512, 0, 512, 8);
  aCtx.fillRect(512, 120, 512, 8);

  // Esports Sponsor Graphics
  aCtx.font = 'bold 46px sans-serif';
  aCtx.textAlign = 'center';
  aCtx.textBaseline = 'middle';

  aCtx.fillStyle = blueHex;
  aCtx.fillText('NEXUS ARENA', 180, 64);
  aCtx.fillStyle = '#e2e8f0';
  aCtx.fillText('•  CYBERBALL  •', 512, 64);
  aCtx.fillStyle = orangeHex;
  aCtx.fillText('BOOST LEAGUE', 844, 64);

  const ledBoard = finalizeTexture(adC, 2, 1, true);

  // 4. Brushed Dark Metallic Structural Cladding
  const metalC = makeCanvas(256, 256);
  const mCtx = metalC.getContext('2d');
  mCtx.fillStyle = '#1e2430';
  mCtx.fillRect(0, 0, 256, 256);
  mCtx.strokeStyle = 'rgba(255,255,255,0.06)';
  mCtx.lineWidth = 2;
  for (let i = 0; i < 256; i += 64) {
    mCtx.beginPath();
    mCtx.moveTo(0, i);
    mCtx.lineTo(256, i);
    mCtx.stroke();
    mCtx.beginPath();
    mCtx.moveTo(i, 0);
    mCtx.lineTo(i, 256);
    mCtx.stroke();
  }
  const metalPanel = finalizeTexture(metalC, 4, 2, true);

  // 5. Lightweight Stadium Crowd Image Texture (replaces 400+ 3D animated meshes)
  const crowdC = makeCanvas(512, 128);
  const cCtx = crowdC.getContext('2d');
  cCtx.fillStyle = '#0c111e';
  cCtx.fillRect(0, 0, 512, 128);
  const rows = 6;
  const rowH = 128 / rows;
  const bCol = new THREE.Color(blueHex);
  const oCol = new THREE.Color(orangeHex);
  for (let r = 0; r < rows; r++) {
    // Dark seat riser step
    cCtx.fillStyle = '#151c2e';
    cCtx.fillRect(0, r * rowH, 512, rowH * 0.4);
    for (let x = 2; x < 512; x += 8) {
      // Periodic concrete aisle gap
      if ((x % 128) < 10) continue;
      const isBlueSide = x < 256;
      const pick = Math.random();
      let fill = '#cbd5e1';
      if (pick < 0.62) {
        const c = (isBlueSide ? bCol : oCol).clone().offsetHSL(0, -0.05, (Math.random() - 0.5) * 0.25);
        fill = `#${c.getHexString()}`;
      } else if (pick < 0.8) {
        fill = '#64748b';
      }
      // Silhouette shoulders
      const yBase = r * rowH + rowH * 0.48;
      const h = rowH * (0.4 + Math.random() * 0.22);
      cCtx.fillStyle = fill;
      cCtx.fillRect(x, yBase, 5, h);
      // Silhouette head
      cCtx.beginPath();
      cCtx.arc(x + 2.5, yBase - 1.5, 2.0, 0, Math.PI * 2);
      cCtx.fill();
      // Occasional subtle stadium camera flash dot
      if (Math.random() > 0.96) {
        cCtx.fillStyle = '#ffffff';
        cCtx.fillRect(x + 1, yBase + 1, 2, 2);
      }
    }
  }
  const crowdTex = finalizeTexture(crowdC, 3, 1, true);

  return { turf, hexGlass, ledBoard, metalPanel, crowdTex };
}

export function disposeStadiumTextures(bundle) {
  if (!bundle) return;
  Object.values(bundle).forEach((tex) => {
    if (tex && typeof tex.dispose === 'function') {
      tex.dispose();
    }
  });
}
