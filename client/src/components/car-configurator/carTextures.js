import * as THREE from 'three';

const textureCache = new Map();

export function getCarBodyTexture(textureId, baseColorHex = '#0066FF') {
  if (!textureId || textureId === 'none') return null;

  const key = `${textureId}:${baseColorHex}`;
  if (textureCache.has(key)) {
    return textureCache.get(key);
  }

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (textureId === 'carbon-fiber') {
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, size, size);
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const even = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = even ? '#262b36' : '#0d1015';
        ctx.fillRect(x, y, step - 1, step - 1);
      }
    }
  } else if (textureId === 'racing-stripes') {
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(size * 0.38, 0, size * 0.08, size);
    ctx.fillRect(size * 0.54, 0, size * 0.08, size);
  } else if (textureId === 'camouflage') {
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, size, size);
    const shades = ['rgba(0,0,0,0.45)', 'rgba(255,255,255,0.2)', 'rgba(20,35,25,0.5)'];
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = shades[i % shades.length];
      ctx.beginPath();
      const cx = ((i * 97) % size);
      const cy = ((i * 151) % size);
      ctx.ellipse(cx, cy, 42 + (i % 30), 24 + (i % 20), (i * 0.5) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (textureId === 'brushed-metal') {
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, size, 1);
    }
  } else if (textureId === 'cyber-decal') {
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
    ctx.lineWidth = 6;
    for (let i = 0; i < size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(i, 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(0, size * 0.48, size, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(textureId === 'carbon-fiber' ? 6 : 2, textureId === 'carbon-fiber' ? 6 : 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  textureCache.set(key, tex);
  return tex;
}

export function disposeCachedTextures() {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
}
