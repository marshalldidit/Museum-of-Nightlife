import * as THREE from 'three';

/** Small canvas-texture helpers so the prototype needs no texture files. */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

/** Dark, faintly mottled polished-concrete floor. */
export function createFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#16151a';
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 10;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  // Soft blotches
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 20 + Math.random() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const a = Math.random() * 0.05;
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Expansion joints
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.lineTo(size, 1);
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface WallLabelContent {
  tag: string;
  title: string;
  lines: string[];
  footnote?: string;
  accent: string;
}

/** Museum-style wall label rendered to a canvas. */
export function createWallLabelTexture(content: WallLabelContent): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#ece8df';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = content.accent;
  ctx.fillRect(56, 60, 64, 6);

  ctx.fillStyle = '#5b574f';
  ctx.font = '600 26px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.fillText(content.tag.toUpperCase(), 56, 112);

  ctx.fillStyle = '#121212';
  ctx.font = '500 72px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  ctx.fillText(content.title, 52, 196);

  ctx.fillStyle = '#2a2824';
  ctx.font = '400 30px "Helvetica Neue", Helvetica, Arial, sans-serif';
  content.lines.forEach((line, i) => ctx.fillText(line, 56, 262 + i * 44));

  if (content.footnote) {
    ctx.fillStyle = '#8a1c1c';
    ctx.font = '600 22px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    ctx.fillText(content.footnote.toUpperCase(), 56, h - 56);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Large, quiet type painted on the wall (era markers, end wall). */
export function createWallTypeTexture(
  text: string,
  sub: string | null,
  color = 'rgba(236,232,223,0.85)',
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = '300 150px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  ctx.fillText(text, w / 2, sub ? 250 : 300);
  if (sub) {
    ctx.font = '500 30px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    ctx.fillText(sub.toUpperCase().split('').join(' '), w / 2, 340);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Fallback when an artifact image fails to load. Clearly labelled. */
export function createMissingArtifactTexture(title: string): THREE.CanvasTexture {
  const w = 640;
  const h = 960;
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#1d1c20';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#4a4650';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.fillStyle = '#a7a2ad';
  ctx.textAlign = 'center';
  ctx.font = '600 30px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('IMAGE UNAVAILABLE', w / 2, h / 2 - 20);
  ctx.font = '400 26px Georgia, serif';
  ctx.fillText(title, w / 2, h / 2 + 30);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
