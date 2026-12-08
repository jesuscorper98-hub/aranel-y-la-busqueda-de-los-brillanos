import * as THREE from 'three';

export interface ProceduralTextures {
  grassSanctuaryMap: THREE.CanvasTexture;
  grassAlbaMap: THREE.CanvasTexture;
  grassBumpMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBumpMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  aranelHatEmblemMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createStylizedGrass(
  baseHex: string,
  bladeLight: string,
  bladeDark: string,
  flowerHex: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Soft painterly patches
  for (let i = 0; i < 65; i++) {
    const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 27.1) * 0.5 + 0.5) * 512;
    const r = 24 + (i % 5) * 14;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? bladeLight : bladeDark);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized grass blade strokes
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < 420; i++) {
    const x = ((i * 73) % 512);
    const y = ((i * 137) % 512);
    ctx.strokeStyle = i % 3 === 0 ? bladeLight : bladeDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + ((i % 5) - 2) * 3, y - 8, x + ((i % 3) - 1) * 4, y - 14);
    ctx.stroke();
  }

  // Tiny wildflower flecks
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 24; i++) {
    const x = ((i * 193 + 41) % 500) + 6;
    const y = ((i * 107 + 23) % 500) + 6;
    ctx.fillStyle = flowerHex;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.CanvasTexture(canvas);
}

function createGrassBump(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const v = 100 + ((i * 29) % 110);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 3, 7);
  }
  return new THREE.CanvasTexture(canvas);
}

function createStoneTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [cColor, ctx] = makeCanvas(512, 512);
  const [cBump, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#3d424e';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, 512, 512);

  const rows = 6;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const offset = (r % 2) * 64;
    for (let c = -1; c <= cols; c++) {
      const x = c * (512 / cols) + offset;
      const y = r * rowH;
      const w = 512 / cols - 8;
      const h = rowH - 8;
      const shade = 84 + ((r * 13 + c * 29) % 28);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 5}, ${shade - 2})`;
      ctx.fillRect(x + 4, y + 4, w, h);

      // Subtle stone bevel highlight
      ctx.strokeStyle = 'rgba(205, 198, 182, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, w - 2, h - 2);

      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x + 6, y + 6, w - 4, h - 4);
    }
  }

  return {
    map: new THREE.CanvasTexture(cColor),
    bump: new THREE.CanvasTexture(cBump),
  };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.65)');
  grad.addColorStop(0.55, 'rgba(6, 10, 18, 0.26)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAranelHatEmblemTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  // Subtle crimson backing patch so the white A pops cleanly even on shadows
  ctx.fillStyle = '#a81420';
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();

  // Thin golden ring border
  ctx.strokeStyle = '#e7c572';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp, bold, unmistakable white "A"
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 162px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', 128, 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const grassSanctuaryMap = configureRepeat(
    createStylizedGrass('#356c3d', '#4f9152', '#26522e', '#f5e29e'),
    18,
    18,
    true,
    maxAnisotropy
  );
  const grassAlbaMap = configureRepeat(
    createStylizedGrass('#4c7d3c', '#74a84f', '#345c2a', '#ffd57e'),
    20,
    20,
    true,
    maxAnisotropy
  );
  const grassBumpMap = configureRepeat(createGrassBump(), 18, 18, false, maxAnisotropy);
  const stone = createStoneTextures();
  const stoneMap = configureRepeat(stone.map, 4, 4, true, maxAnisotropy);
  const stoneBumpMap = configureRepeat(stone.bump, 4, 4, false, maxAnisotropy);
  const contactShadowMap = createContactShadowTexture();
  const aranelHatEmblemMap = createAranelHatEmblemTexture();
  aranelHatEmblemMap.anisotropy = maxAnisotropy;

  return {
    grassSanctuaryMap,
    grassAlbaMap,
    grassBumpMap,
    stoneMap,
    stoneBumpMap,
    contactShadowMap,
    aranelHatEmblemMap,
    dispose: () => {
      grassSanctuaryMap.dispose();
      grassAlbaMap.dispose();
      grassBumpMap.dispose();
      stoneMap.dispose();
      stoneBumpMap.dispose();
      contactShadowMap.dispose();
      aranelHatEmblemMap.dispose();
    },
  };
}
