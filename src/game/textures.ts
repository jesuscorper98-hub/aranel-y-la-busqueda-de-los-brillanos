import * as THREE from 'three';

export interface ProceduralTextures {
  grassSanctuaryMap: THREE.CanvasTexture;
  grassAlbaMap: THREE.CanvasTexture;
  grassBumpMap: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleBumpMap: THREE.CanvasTexture;
  cobbleAlphaMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBumpMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBumpMap: THREE.CanvasTexture;
  foliageCardMap: THREE.CanvasTexture;
  furTrimMap: THREE.CanvasTexture;
  furBumpMap: THREE.CanvasTexture;
  aranelCoatMap: THREE.CanvasTexture;
  dragonScaleMap: THREE.CanvasTexture;
  dragonScaleBumpMap: THREE.CanvasTexture;
  dragonWingMap: THREE.CanvasTexture;
  aranelFaceMap: THREE.CanvasTexture;
  nadiaFaceMap: THREE.CanvasTexture;
  aranelHatLetterMap: THREE.CanvasTexture;
  runestoneMap: THREE.CanvasTexture;
  runestoneEmissiveMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  toonGradientMap: THREE.DataTexture;
  canopyMap: THREE.CanvasTexture;
  nadiaCloakMap: THREE.CanvasTexture;
  drevonArmorMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** Rich painterly Zelda-style organic meadow grass with dappled earth, moss & tiny wildflowers */
function createOrganicGrassTexture(
  palette: { base: string; mid: string; light: string; deep: string; flowerA: string; flowerB: string },
  seed: number,
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);

  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, 512, 512);

  // Soft painterly mossy/soil color variation patches (wrapped cleanly across tile edges)
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 20 + rand() * 56;
    const col = i % 3 === 0 ? palette.deep : i % 3 === 1 ? palette.mid : palette.light;
    const alpha = 0.14 + rand() * 0.16;
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const px = x + ox;
        const py = y + oy;
        if (px + r < 0 || px - r > 512 || py + r < 0 || py - r > 512) continue;
        const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Fine organic grass blade strokes
  for (let i = 0; i < 3600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 5 + rand() * 14;
    const lean = (rand() - 0.5) * 7;
    ctx.strokeStyle = rand() > 0.65 ? palette.light : rand() > 0.3 ? palette.mid : palette.deep;
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.lineWidth = 0.9 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.5, y - len * 0.5, x + lean, y - len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Tiny scattered meadow blossoms & glowing dew specks
  for (let i = 0; i < 58; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.3 + rand() * 2.1;
    ctx.fillStyle = i % 3 === 0 ? palette.flowerA : palette.flowerB;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(canvas, 16, 16, true, anisotropy);
}

function createGrassBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = seededRand(202);
  ctx.fillStyle = '#7c7c7c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const shade = Math.floor(80 + rand() * 115);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 5, y - 4 - rand() * 7);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 16, 16, false, anisotropy);
}

/** Tightly fitted organic Voronoi medieval flagstones with mossy crevices & weathered grain */
function createMossyFlagstoneTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  alpha: THREE.CanvasTexture;
} {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);
  const rand = seededRand(909);

  // Generate tileable Voronoi seed points (6x6 jittered grid = 36 natural irregular flagstones)
  const grid = 6;
  const cellSize = size / grid;
  interface StoneSite {
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
    bump: number;
  }
  const sites: StoneSite[] = [];
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const tint = rand();
      // Warm weathered limestone / slate / mossy ochre palette matching the reference paintings
      const baseR = tint > 0.6 ? 128 + rand() * 24 : tint > 0.3 ? 108 + rand() * 22 : 94 + rand() * 20;
      const baseG = baseR * (0.93 + rand() * 0.06);
      const baseB = baseR * (0.81 + rand() * 0.09);
      sites.push({
        x: (gx + 0.16 + rand() * 0.68) * cellSize,
        y: (gy + 0.16 + rand() * 0.68) * cellSize,
        r: baseR,
        g: baseG,
        b: baseB,
        bump: 155 + rand() * 65,
      });
    }
  }

  const img = ctx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let d1 = 1e9;
      let d2 = 1e9;
      let best: StoneSite = sites[0];

      const gx0 = Math.floor(x / cellSize);
      const gy0 = Math.floor(y / cellSize);

      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const ngx = ((gx0 + ox) % grid + grid) % grid;
          const ngy = ((gy0 + oy) % grid + grid) % grid;
          const s = sites[ngy * grid + ngx];
          let dx = s.x - x;
          let dy = s.y - y;
          if (dx > size * 0.5) dx -= size;
          if (dx < -size * 0.5) dx += size;
          if (dy > size * 0.5) dy -= size;
          if (dy < -size * 0.5) dy += size;
          // Organic stone edge wobble
          const wobble = Math.sin(x * 0.09 + y * 0.07) * 2.2 + Math.cos(x * 0.14 - y * 0.11) * 1.4;
          const dist = Math.hypot(dx, dy) + wobble;
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
            best = s;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      const edgeDist = d2 - d1;
      const idx = (y * size + x) * 4;
      const microNoise =
        Math.sin(x * 0.31 + y * 0.19) * 5 +
        Math.cos(x * 0.17 - y * 0.29) * 4 +
        ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 6;

      if (edgeDist < 5.2) {
        // Deep rich mossy soil seam between fitted flagstones
        const seamT = Math.max(0, edgeDist / 5.2);
        const mossWave = 0.5 + 0.5 * Math.sin(x * 0.05 + y * 0.06);
        img.data[idx] = Math.round(36 + mossWave * 16 + seamT * 18);
        img.data[idx + 1] = Math.round(58 + mossWave * 28 + seamT * 14);
        img.data[idx + 2] = Math.round(30 + mossWave * 10 + seamT * 10);
        img.data[idx + 3] = 255;

        const bv = Math.round(28 + seamT * 40);
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      } else {
        // Beveled flagstone top with subtle moss creeping near edges
        const bevel = Math.min(1, (edgeDist - 5.2) / 9.0);
        const edgeMoss = edgeDist < 12 ? (1 - (edgeDist - 5.2) / 6.8) * Math.max(0, Math.sin(x * 0.04 - y * 0.05)) : 0;
        const shade = 0.78 + bevel * 0.24;

        const sr = best.r * shade + microNoise;
        const sg = best.g * shade + microNoise;
        const sb = best.b * shade + microNoise;

        img.data[idx] = Math.max(0, Math.min(255, Math.round(sr * (1 - edgeMoss * 0.55) + 52 * edgeMoss * 0.55)));
        img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(sg * (1 - edgeMoss * 0.4) + 92 * edgeMoss * 0.4)));
        img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(sb * (1 - edgeMoss * 0.6) + 38 * edgeMoss * 0.6)));
        img.data[idx + 3] = 255;

        const bv = Math.max(0, Math.min(255, Math.round(best.bump * (0.65 + bevel * 0.35) + microNoise)));
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Subtle surface cracks across flagstones
  ctx.strokeStyle = 'rgba(32, 30, 26, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rand() - 0.5) * 26;
      cy += (rand() - 0.5) * 26;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Organic radial feathered alpha mask so flagstone clearings blend naturally into meadow grass
  const [aCanvas, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, 256, 256);
  const aImg = aCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = (x - 128) / 128;
      const dy = (y - 128) / 128;
      const angle = Math.atan2(dy, dx);
      const organicRadius =
        0.84 +
        Math.sin(angle * 5) * 0.045 +
        Math.cos(angle * 9 + 1.2) * 0.032 +
        Math.sin(angle * 15 - 0.4) * 0.018;
      const dist = Math.hypot(dx, dy);
      const t = Math.max(0, Math.min(1, (organicRadius - dist) / 0.24));
      const v = Math.round(t * t * (3 - 2 * t) * 255);
      const idx = (y * 256 + x) * 4;
      aImg.data[idx] = v;
      aImg.data[idx + 1] = v;
      aImg.data[idx + 2] = v;
      aImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  return {
    map: finalizeTexture(canvas, 3.5, 3.5, true, anisotropy),
    bump: finalizeTexture(bCanvas, 3.5, 3.5, false, anisotropy),
    alpha: finalizeTexture(aCanvas, 1, 1, false, anisotropy, true),
  };
}

/** Ancient weathered carved sanctuary stonework with warm ochre highlights & hanging moss */
function createStoneMasonryTextures(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);
  const rand = seededRand(404);

  ctx.fillStyle = '#47433c';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#2c2c2c';
  bCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.46);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const warm = 84 + Math.floor(rand() * 28);
      const grad = ctx.createLinearGradient(x, y, x, y + rowH);
      grad.addColorStop(0, `rgb(${warm + 18}, ${warm + 11}, ${warm - 4})`);
      grad.addColorStop(0.55, `rgb(${warm + 2}, ${warm - 3}, ${warm - 15})`);
      grad.addColorStop(1, `rgb(${warm - 20}, ${warm - 22}, ${warm - 30})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Subtle bevel edge
      ctx.strokeStyle = 'rgba(232, 208, 162, 0.16)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 4, y + 4, colW - 8, rowH - 8);

      const bv = 152 + Math.floor(rand() * 58);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 4, y + 4, colW - 8, rowH - 8);
    }
  }

  // Natural mossy patches & vertical weathering streaks
  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 10 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(68, 108, 48, 0.58)');
    g.addColorStop(1, 'rgba(56, 86, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(canvas, 2, 2, true, anisotropy),
    bump: finalizeTexture(bCanvas, 2, 2, false, anisotropy),
  };
}

/** Deep furrowed natural ancient oak/pine bark */
function createBarkTextures(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(256, 512);
  const [bCanvas, bCtx] = makeCanvas(256, 512);
  const rand = seededRand(505);

  ctx.fillStyle = '#442f20';
  ctx.fillRect(0, 0, 256, 512);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 190; i++) {
    const x = rand() * 256;
    const w = 2 + rand() * 7;
    const l = 60 + rand() * 190;
    const y = rand() * 512;
    const shade = Math.floor(42 + rand() * 44);
    ctx.fillStyle = `rgb(${shade + 20}, ${shade + 4}, ${Math.max(12, shade - 10)})`;
    ctx.fillRect(x, y, w, l);

    const bShade = Math.floor(65 + rand() * 155);
    bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.fillRect(x, y, w * 0.85, l);
  }

  // Moss growing up bark fissures
  for (let i = 0; i < 24; i++) {
    const x = rand() * 256;
    const y = 320 + rand() * 190;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 16 + rand() * 18);
    g.addColorStop(0, 'rgba(72, 108, 48, 0.55)');
    g.addColorStop(1, 'rgba(72, 108, 48, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(canvas, 1, 2, true, anisotropy),
    bump: finalizeTexture(bCanvas, 1, 2, false, anisotropy),
  };
}

/** Lush hand-painted Ghibli/Zelda alpha-cutout leaf spray cluster */
function createFoliageCardTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = seededRand(616);
  ctx.clearRect(0, 0, 256, 256);

  // Subtle inner twigs
  ctx.strokeStyle = '#4a3420';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 224);
  ctx.quadraticCurveTo(124, 150, 128, 92);
  ctx.moveTo(126, 154);
  ctx.lineTo(74, 118);
  ctx.moveTo(127, 140);
  ctx.lineTo(182, 110);
  ctx.stroke();

  const colors = ['#2b5426', '#376b2d', '#4b8637', '#67a442', '#82bd4f'];
  for (let i = 0; i < 115; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 88;
    const cx = 128 + Math.cos(angle) * dist * 1.06;
    const cy = 122 + Math.sin(angle) * dist * 0.94;
    const rx = 11 + rand() * 15;
    const ry = 6 + rand() * 8;
    const rot = rand() * Math.PI;
    // Top leaves catch warm sunlight; lower leaves stay deep forest shadow
    const heightBias = Math.max(0, Math.min(1, (205 - cy) / 165));
    const idx = Math.min(colors.length - 1, Math.floor(heightBias * 3.6 + rand() * 1.6));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = colors[idx];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return finalizeTexture(canvas, 1, 1, true, anisotropy, true);
}

/** Fluffy winter white fur trim texture with warm cream shadow tufts */
function createFurTrimTextures(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);
  const rand = seededRand(717);

  ctx.fillStyle = '#ede6d8';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 5 + rand() * 11;
    const a = (rand() - 0.5) * 1.0;
    const bright = 212 + Math.floor(rand() * 43);
    ctx.strokeStyle = `rgb(${bright}, ${bright - 4}, ${bright - 12})`;
    ctx.lineWidth = 1.4 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * len, y + Math.cos(a) * len);
    ctx.stroke();

    const bv = 100 + Math.floor(rand() * 150);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 1.6;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.sin(a) * len, y + Math.cos(a) * len);
    bCtx.stroke();
  }

  return {
    map: finalizeTexture(canvas, 2, 2, true, anisotropy),
    bump: finalizeTexture(bCanvas, 2, 2, false, anisotropy),
  };
}

/** Rich crimson winter velvet coat fabric with subtle gold swirl embroidery along the lower hem */
function createAranelCoatTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = seededRand(777);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#9e1923');
  baseGrad.addColorStop(0.55, '#8a141d');
  baseGrad.addColorStop(1, '#6f0f17');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical velvet drapery folds
  for (let i = 0; i < 24; i++) {
    const x = (i / 24) * 512;
    const w = 16 + rand() * 22;
    const fg = ctx.createLinearGradient(x, 0, x + w, 0);
    fg.addColorStop(0, 'rgba(30, 4, 8, 0)');
    fg.addColorStop(0.5, i % 2 === 0 ? 'rgba(220, 72, 68, 0.14)' : 'rgba(28, 4, 8, 0.24)');
    fg.addColorStop(1, 'rgba(30, 4, 8, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(x, 0, w, 512);
  }

  // Delicate gold scrollwork along lower coat hem (matching Aranel's reference coat)
  ctx.strokeStyle = 'rgba(222, 182, 92, 0.62)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 444);
  ctx.lineTo(512, 444);
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const cx = i * 32 + 16;
    ctx.beginPath();
    ctx.arc(cx, 464, 9, Math.PI * 0.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 8, 468, 5, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1, true, anisotropy);
}

/** Crimson-plum reptilian dragon scales matching Drevon's reference image */
function createDragonScaleTextures(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);
  const rand = seededRand(818);

  ctx.fillStyle = '#5c2f44';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, 256, 256);

  const rows = 14;
  const cols = 12;
  const rw = 256 / cols;
  const rh = 256 / rows;

  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const cx = (c + (r % 2) * 0.5) * rw;
      const cy = r * rh;
      const shade = rand() * 24;
      const grad = ctx.createRadialGradient(cx, cy - rh * 0.2, 1, cx, cy, rw * 0.65);
      grad.addColorStop(0, `rgb(${150 + shade}, ${76 + shade * 0.5}, ${106 + shade * 0.5})`);
      grad.addColorStop(0.65, `rgb(${108 + shade * 0.5}, ${48 + shade * 0.3}, ${74 + shade * 0.4})`);
      grad.addColorStop(1, '#3d1c2e');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rw * 0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(34, 12, 24, 0.68)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const bGrad = bCtx.createRadialGradient(cx, cy - 2, 1, cx, cy, rw * 0.56);
      bGrad.addColorStop(0, '#f2f2f2');
      bGrad.addColorStop(1, '#262626');
      bCtx.fillStyle = bGrad;
      bCtx.beginPath();
      bCtx.arc(cx, cy, rw * 0.54, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  return {
    map: finalizeTexture(canvas, 2, 2, true, anisotropy),
    bump: finalizeTexture(bCanvas, 2, 2, false, anisotropy),
  };
}

/** Deep crimson veined membranous bat-wing leather texture for Drevon */
function createDragonWingTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = seededRand(848);

  // Rich crimson-maroon membrane glowing warmer orange-red toward thin inner webbing
  const grad = ctx.createRadialGradient(210, 290, 30, 240, 240, 340);
  grad.addColorStop(0, '#b83d2e');
  grad.addColorStop(0.45, '#8f2428');
  grad.addColorStop(0.85, '#59161e');
  grad.addColorStop(1, '#380e16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle leathery creases & dark organic wing veins radiating from upper joint
  for (let i = 0; i < 42; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(42, 8, 14, 0.36)' : 'rgba(218, 92, 62, 0.16)';
    ctx.lineWidth = 1.2 + rand() * 2.4;
    ctx.beginPath();
    let x = 140 + rand() * 80;
    let y = 70 + rand() * 60;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.35) * 95;
      y += 45 + rand() * 55;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Fine leathery grain speckles
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(28, 6, 10, 0.16)' : 'rgba(235, 118, 86, 0.08)';
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }

  return finalizeTexture(canvas, 1, 1, true, anisotropy, true);
}

/**
 * Hand-painted expressive Pixar/Zelda-style face texture mapped onto SphereGeometry.
 * Compensates for 2:1 equirectangular UV aspect (360deg u vs 180deg v) so eyes render
 * big, luminous, round-almond and expressive instead of squished slits!
 */
function createPaintedFaceTexture(
  opts: {
    skinBase: string;
    skinShadow: string;
    blush: string;
    eyeColor: string;
    eyeRim: string;
    browColor: string;
    lipColor: string;
    freckles: boolean;
    smile: 'warm' | 'determined';
  },
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  // Rich warm painterly skin gradient with subtle forehead-to-jaw sculpting
  const skinGrad = ctx.createRadialGradient(256, 266, 32, 256, 266, 245);
  skinGrad.addColorStop(0, opts.skinBase);
  skinGrad.addColorStop(0.65, opts.skinBase);
  skinGrad.addColorStop(1, opts.skinShadow);
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sculpted under-chin & temple shading
  const chinGrad = ctx.createRadialGradient(256, 405, 10, 256, 405, 92);
  chinGrad.addColorStop(0, 'rgba(130, 68, 42, 0.3)');
  chinGrad.addColorStop(1, 'rgba(130, 68, 42, 0)');
  ctx.fillStyle = chinGrad;
  ctx.fillRect(150, 320, 212, 160);

  // Warm rosy cheek blush (equirectangular aspect: taller in Y)
  for (const cx of [210, 302]) {
    ctx.save();
    ctx.translate(cx, 308);
    ctx.scale(1, 1.55);
    const blushGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
    blushGrad.addColorStop(0, opts.blush);
    blushGrad.addColorStop(1, 'rgba(215, 102, 82, 0)');
    ctx.fillStyle = blushGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft natural freckles for Aranel
  if (opts.freckles) {
    ctx.fillStyle = 'rgba(142, 76, 44, 0.5)';
    const pts = [
      [212, 304], [220, 314], [206, 318], [227, 302], [216, 324],
      [294, 304], [302, 315], [286, 314], [308, 304], [296, 324],
      [251, 306], [261, 308],
    ];
    for (const [fx, fy] of pts) {
      ctx.beginPath();
      ctx.ellipse(fx, fy, 1.8, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Big soulful Pixar/Zelda eyes with 2:1 vertical compensation for SphereGeometry UVs!
  const drawEye = (ex: number, flip: number) => {
    const ey = 264;

    // Soft upper eyelid crease & ambient eye socket shade
    ctx.fillStyle = 'rgba(102, 52, 34, 0.25)';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 5, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright sclera
    ctx.fillStyle = '#fbf8f2';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 18.5, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich layered luminous iris (stretched vertically by ~1.7x so it renders circular on the 3D sphere)
    ctx.save();
    ctx.translate(ex, ey + 2);
    ctx.scale(1, 1.65);
    const irisGrad = ctx.createRadialGradient(0, 2, 1.5, 0, 0, 14.5);
    irisGrad.addColorStop(0, opts.eyeColor);
    irisGrad.addColorStop(0.68, opts.eyeRim);
    irisGrad.addColorStop(1, '#1a100c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 13.8, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright iris glow crescent at bottom
    ctx.fillStyle = 'rgba(255, 238, 170, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 5.2, 6.2, 0, Math.PI * 2);
    ctx.fill();

    // Deep dark pupil
    ctx.fillStyle = '#120b08';
    ctx.beginPath();
    ctx.arc(0, -0.5, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Bright dual Pixar catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4.6, -5.2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4.8, 4.4, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bold sculpted upper lash line & winged corner
    ctx.strokeStyle = '#1e100b';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 20 * flip, ey + 2);
    ctx.quadraticCurveTo(ex, ey - 33, ex + 20 * flip, ey - 3);
    ctx.stroke();

    // Subtle upper eyelid fold line
    ctx.strokeStyle = 'rgba(92, 46, 28, 0.45)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(ex - 15 * flip, ey - 18);
    ctx.quadraticCurveTo(ex, ey - 38, ex + 16 * flip, ey - 20);
    ctx.stroke();

    // Soft lower lash line
    ctx.strokeStyle = 'rgba(72, 40, 26, 0.48)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ex - 13, ey + 22);
    ctx.quadraticCurveTo(ex, ey + 29, ex + 13, ey + 22);
    ctx.stroke();
  };

  drawEye(224, 1);
  drawEye(288, -1);

  // Expressive sculpted eyebrows arched cleanly above eyes
  ctx.strokeStyle = opts.browColor;
  ctx.lineWidth = 7.4;
  ctx.lineCap = 'round';
  if (opts.smile === 'determined') {
    ctx.beginPath();
    ctx.moveTo(203, 218);
    ctx.quadraticCurveTo(224, 206, 242, 224);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(309, 218);
    ctx.quadraticCurveTo(288, 206, 270, 224);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(204, 222);
    ctx.quadraticCurveTo(224, 204, 241, 219);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(308, 222);
    ctx.quadraticCurveTo(288, 204, 271, 219);
    ctx.stroke();
  }

  // Sculpted warm nose bridge & tip shadow
  ctx.fillStyle = 'rgba(255, 232, 210, 0.42)';
  ctx.beginPath();
  ctx.ellipse(256, 294, 4.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(138, 74, 48, 0.44)';
  ctx.beginPath();
  ctx.ellipse(256, 314, 7.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive sculpted mouth & soft lip tone
  ctx.strokeStyle = opts.lipColor;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (opts.smile === 'warm') {
    ctx.moveTo(239, 342);
    ctx.quadraticCurveTo(256, 360, 273, 342);
  } else {
    ctx.moveTo(242, 348);
    ctx.quadraticCurveTo(256, 342, 270, 348);
  }
  ctx.stroke();

  ctx.fillStyle = 'rgba(218, 138, 118, 0.48)';
  ctx.beginPath();
  ctx.ellipse(256, 357, 9.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(canvas, 1, 1, true, anisotropy, true);
}

/** Embroidered white serif 'A' stitched directly on Aranel's red hat (no circle badge) */
function createHatLetterTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.save();
  ctx.font = '900 184px "Cinzel", Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(58, 10, 14, 0.72)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 5;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#d4c9b8';
  ctx.strokeText('A', 128, 138);
  ctx.fillStyle = '#fcf8ef';
  ctx.fillText('A', 128, 138);
  ctx.restore();

  return finalizeTexture(canvas, 1, 1, true, anisotropy, true);
}

/** Weathered painterly standing stone with glowing cyan spiral runes (smooth stone + dedicated rune emissive map) */
function createRunestoneTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(512, 512);
  const [eCanvas, eCtx] = makeCanvas(512, 512);
  const rand = seededRand(929);

  // Smooth painterly weathered blue-grey granite gradient (zero blocky rectangles)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#6e767b');
  baseGrad.addColorStop(0.55, '#596166');
  baseGrad.addColorStop(1, '#3d4644');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 512);

  // Soft painterly mineral mottling & subtle weathering patches
  for (let i = 0; i < 140; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 14 + rand() * 44;
    const bright = 66 + Math.floor(rand() * 52);
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, `rgba(${bright}, ${bright + 4}, ${bright + 7}, 0.28)`);
    g.addColorStop(1, 'rgba(80, 86, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine ancient weathered stone fissures
  ctx.strokeStyle = 'rgba(28, 34, 38, 0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let cx = rand() * 512;
    let cy = 40 + rand() * 400;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rand() - 0.5) * 28;
      cy += 12 + rand() * 26;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Lush moss clinging up the base and side crevices
  const moss = ctx.createLinearGradient(0, 360, 0, 512);
  moss.addColorStop(0, 'rgba(54, 90, 38, 0)');
  moss.addColorStop(1, 'rgba(52, 88, 36, 0.88)');
  ctx.fillStyle = moss;
  ctx.fillRect(0, 360, 512, 152);

  // Paint glowing carved cyan Zelda spiral & spear runes on both front (x=128) and back (x=384) faces
  const drawRuneGlyph = (target: CanvasRenderingContext2D, cx: number, glow: boolean) => {
    target.save();
    target.strokeStyle = glow ? '#78f6ff' : '#32c8e8';
    target.shadowColor = '#28d8ff';
    target.shadowBlur = glow ? 20 : 12;
    target.lineWidth = glow ? 8 : 10;
    target.lineCap = 'round';
    target.lineJoin = 'round';

    // Upper spear-diamond crest
    target.beginPath();
    target.moveTo(cx, 124);
    target.lineTo(cx, 232);
    target.moveTo(cx - 26, 162);
    target.lineTo(cx, 124);
    target.lineTo(cx + 26, 162);
    target.moveTo(cx - 18, 198);
    target.lineTo(cx + 18, 198);
    target.stroke();

    // Ancient swirling spiral glyph below
    target.beginPath();
    for (let a = 0; a < Math.PI * 4.4; a += 0.14) {
      const r = 5 + a * 3.8;
      const x = cx + Math.cos(a) * r;
      const y = 304 + Math.sin(a) * r;
      if (a === 0) target.moveTo(x, y);
      else target.lineTo(x, y);
    }
    target.stroke();
    target.restore();
  };

  for (const cx of [128, 384]) {
    // Dark recessed chisel outline on diffuse map
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 30, 38, 0.72)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, 124);
    ctx.lineTo(cx, 232);
    ctx.stroke();
    ctx.restore();

    drawRuneGlyph(ctx, cx, false);
    drawRuneGlyph(eCtx, cx, true);
  }

  return {
    map: finalizeTexture(canvas, 1, 1, true, anisotropy),
    emissive: finalizeTexture(eCanvas, 1, 1, true, anisotropy),
  };
}

/** Soft dark ambient occlusion radial shadow disc so every character & prop feels grounded */
function createContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12, 16, 14, 0.62)');
  grad.addColorStop(0.55, 'rgba(14, 18, 16, 0.34)');
  grad.addColorStop(1, 'rgba(14, 18, 16, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(canvas, 1, 1, true, anisotropy, true);
}

/**
 * Smooth 4-band Zelda Breath of the Wild cel-shading gradient map:
 * keeps shadows rich & luminous (never black), with crisp painterly midtone & sunlit rim transitions.
 */
function createZeldaToonGradient(): THREE.DataTexture {
  const width = 64;
  const data = new Uint8Array(width * 4);
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1);
    let shade: number;
    if (t < 0.24) {
      shade = 108 + (t / 0.24) * 18; // soft luminous shadow band
    } else if (t < 0.54) {
      shade = 158 + ((t - 0.24) / 0.3) * 26; // rich midtone band
    } else if (t < 0.84) {
      shade = 212 + ((t - 0.54) / 0.3) * 22; // warm sunlit highlight band
    } else {
      shade = 242 + ((t - 0.84) / 0.16) * 13; // crisp cel rim gleam
    }
    const v = Math.round(Math.min(255, shade));
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, width, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Lush hand-painted Ghibli/BotW seamless leaf-canopy texture for volumetric 3D tree crowns */
function createCanopyTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = seededRand(642);

  ctx.fillStyle = '#3f7630';
  ctx.fillRect(0, 0, 512, 512);

  const leafColors = ['#2d5d26', '#3d7830', '#54963b', '#76b446', '#9cd258', '#c6e670'];
  for (let i = 0; i < 760; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 11 + rand() * 19;
    const ry = 6 + rand() * 10;
    const rot = rand() * Math.PI;
    const col = leafColors[Math.min(leafColors.length - 1, Math.floor(rand() * leafColors.length))];

    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const px = x + ox;
        const py = y + oy;
        if (px + rx < 0 || px - rx > 512 || py + rx < 0 || py - rx > 512) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  return finalizeTexture(canvas, 2, 2, true, anisotropy);
}

/** Soft woven weathered charcoal-umber wool cloak texture for Nadia (natural organic drape, zero harsh stripes!) */
function createNadiaCloakTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = seededRand(733);

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#4f4848');
  g.addColorStop(0.55, '#3e3839');
  g.addColorStop(1, '#2c2729');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic cloth mottling & weathered traveler sheen
  for (let i = 0; i < 45; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rad = 18 + rand() * 44;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(120, 108, 104, 0.1)' : 'rgba(18, 14, 18, 0.14)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine wool weave threads
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,242,226,0.045)' : 'rgba(12,10,14,0.065)';
    ctx.fillRect(rand() * 256, rand() * 256, 4, 1);
  }

  // Subtle stitched dark-leather hem border at bottom edge
  ctx.fillStyle = 'rgba(26, 20, 18, 0.45)';
  ctx.fillRect(0, 240, 256, 16);
  ctx.strokeStyle = 'rgba(170, 142, 104, 0.32)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 244);
  ctx.lineTo(256, 244);
  ctx.stroke();
  ctx.setLineDash([]);

  return finalizeTexture(canvas, 1, 1, true, anisotropy);
}

/** Forged dark gunmetal-blue warplate with ornate gold trim for Drevon */
function createDrevonArmorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = seededRand(889);

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#4e5c70');
  g.addColorStop(0.5, '#3a4658');
  g.addColorStop(1, '#252d3b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle hammered steel sheen & battle scratches
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(190, 210, 238, 0.14)' : 'rgba(16, 22, 32, 0.28)';
    ctx.lineWidth = 1.2;
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 32, y + (rand() - 0.5) * 24);
    ctx.stroke();
  }

  // Ornate gold filigree trim bands top & bottom
  ctx.fillStyle = '#d4a644';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 240, 256, 16);
  ctx.strokeStyle = '#ffdf86';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 14, 252, 224);

  return finalizeTexture(canvas, 1, 1, true, anisotropy);
}

export function createProceduralTextures(anisotropy: number): ProceduralTextures {
  const grassSanctuaryMap = createOrganicGrassTexture(
    {
      base: '#335229',
      mid: '#446d32',
      light: '#648f42',
      deep: '#20381b',
      flowerA: '#70e8ff',
      flowerB: '#f4dc86',
    },
    101,
    anisotropy
  );

  const grassAlbaMap = createOrganicGrassTexture(
    {
      base: '#4e6f31',
      mid: '#678c3c',
      light: '#8eb04c',
      deep: '#334d22',
      flowerA: '#fff1a6',
      flowerB: '#8ae8ff',
    },
    108,
    anisotropy
  );

  const grassBumpMap = createGrassBumpTexture(anisotropy);
  const cobble = createMossyFlagstoneTextures(anisotropy);
  const stone = createStoneMasonryTextures(anisotropy);
  const bark = createBarkTextures(anisotropy);
  const foliageCardMap = createFoliageCardTexture(anisotropy);
  const fur = createFurTrimTextures(anisotropy);
  const aranelCoatMap = createAranelCoatTexture(anisotropy);
  const dragonScale = createDragonScaleTextures(anisotropy);
  const dragonWingMap = createDragonWingTexture(anisotropy);

  const aranelFaceMap = createPaintedFaceTexture(
    {
      skinBase: '#eab790',
      skinShadow: '#ba7e5a',
      blush: 'rgba(218, 114, 90, 0.56)',
      eyeColor: '#7ca242',
      eyeRim: '#4a5a20',
      browColor: '#8d6428',
      lipColor: '#b4624c',
      freckles: true,
      smile: 'warm',
    },
    anisotropy
  );

  const nadiaFaceMap = createPaintedFaceTexture(
    {
      skinBase: '#e4ac84',
      skinShadow: '#b07552',
      blush: 'rgba(208, 108, 86, 0.45)',
      eyeColor: '#9c5c22',
      eyeRim: '#4c260c',
      browColor: '#221c1a',
      lipColor: '#a85b4a',
      freckles: false,
      smile: 'determined',
    },
    anisotropy
  );

  const aranelHatLetterMap = createHatLetterTexture(anisotropy);
  const runestone = createRunestoneTextures(anisotropy);
  const contactShadowMap = createContactShadowTexture(anisotropy);
  const toonGradientMap = createZeldaToonGradient();
  const canopyMap = createCanopyTexture(anisotropy);
  const nadiaCloakMap = createNadiaCloakTexture(anisotropy);
  const drevonArmorMap = createDrevonArmorTexture(anisotropy);

  const all: THREE.Texture[] = [
    grassSanctuaryMap,
    grassAlbaMap,
    grassBumpMap,
    cobble.map,
    cobble.bump,
    cobble.alpha,
    stone.map,
    stone.bump,
    bark.map,
    bark.bump,
    foliageCardMap,
    fur.map,
    fur.bump,
    aranelCoatMap,
    dragonScale.map,
    dragonScale.bump,
    dragonWingMap,
    aranelFaceMap,
    nadiaFaceMap,
    aranelHatLetterMap,
    runestone.map,
    runestone.emissive,
    contactShadowMap,
    toonGradientMap,
    canopyMap,
    nadiaCloakMap,
    drevonArmorMap,
  ];

  return {
    grassSanctuaryMap,
    grassAlbaMap,
    grassBumpMap,
    cobbleMap: cobble.map,
    cobbleBumpMap: cobble.bump,
    cobbleAlphaMap: cobble.alpha,
    stoneMap: stone.map,
    stoneBumpMap: stone.bump,
    barkMap: bark.map,
    barkBumpMap: bark.bump,
    foliageCardMap,
    furTrimMap: fur.map,
    furBumpMap: fur.bump,
    aranelCoatMap,
    dragonScaleMap: dragonScale.map,
    dragonScaleBumpMap: dragonScale.bump,
    dragonWingMap,
    aranelFaceMap,
    nadiaFaceMap,
    aranelHatLetterMap,
    runestoneMap: runestone.map,
    runestoneEmissiveMap: runestone.emissive,
    contactShadowMap,
    toonGradientMap,
    canopyMap,
    nadiaCloakMap,
    drevonArmorMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
