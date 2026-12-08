import * as THREE from 'three';
import { computeChromaKeyPixel, type ChromaKeyMode } from './rules';

export const HD_ASSET_URLS = {
  aranel: '/src/assets/images/aranel_hd_sprite_1796753213675.jpg',
  nadia: '/src/assets/images/nadia_hd_sprite_1796753216199.jpg',
  drevon: '/src/assets/images/drevon_hd_sprite_1796753215046.jpg',
  goblin: '/src/assets/images/goblin_hd_sprite_1796753216831.jpg',
  tree: '/src/assets/images/zelda_botw_tree_sprite_1796753217928.jpg',
  horizon: '/src/assets/images/zelda_botw_horizon_4k_1796753218669.jpg',
} as const;

export interface ProcessedSpriteTexture {
  texture: THREE.CanvasTexture;
  aspect: number; // width / height after tight crop
}

export interface HdAssetBundle {
  aranel: ProcessedSpriteTexture;
  nadia: ProcessedSpriteTexture;
  drevon: ProcessedSpriteTexture;
  goblin: ProcessedSpriteTexture;
  tree: ProcessedSpriteTexture;
  horizonSanctuary: THREE.CanvasTexture;
  horizonAlba: THREE.CanvasTexture;
  ready: Promise<void>;
  dispose: () => void;
}

function createPlaceholderTexture(color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load HD asset: ${url}`));
    img.src = url;
  });
}

/**
 * Extracts razor-sharp transparent HD-2D sprite from chroma-keyed studio artwork,
 * tightly crops bounding box so character boots/roots sit flush at y=0, and updates
 * the target CanvasTexture in-place with high anisotropy and smooth mipmaps.
 */
function processChromaSpriteIntoTexture(
  img: HTMLImageElement,
  targetTex: THREE.CanvasTexture,
  mode: ChromaKeyMode,
  maxDim: number,
  anisotropy: number
): number {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(64, Math.round(srcW * scale));
  const h = Math.max(64, Math.round(srcH * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wCtx = work.getContext('2d', { willReadFrequently: true })!;
  wCtx.drawImage(img, 0, 0, w, h);

  const imgData = wCtx.getImageData(0, 0, w, h);
  const data = imgData.data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const res = computeChromaKeyPixel(data[idx], data[idx + 1], data[idx + 2], mode);
      data[idx] = res.r;
      data[idx + 1] = res.g;
      data[idx + 2] = res.b;
      data[idx + 3] = res.a;

      if (res.a > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Second subtle 1px fringe cleanup pass on boundary pixels adjacent to transparent pixels
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      if (a === 0) continue;
      const hasTransparentNeighbor =
        data[((y - 1) * w + x) * 4 + 3] < 40 ||
        data[((y + 1) * w + x) * 4 + 3] < 40 ||
        data[(y * w + x - 1) * 4 + 3] < 40 ||
        data[(y * w + x + 1) * 4 + 3] < 40;
      if (!hasTransparentNeighbor) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (mode === 'magenta') {
        const excess = Math.min(r, b) - g;
        if (excess > 12) {
          data[idx] = Math.max(0, Math.round(r - excess * 0.65));
          data[idx + 2] = Math.max(0, Math.round(b - excess * 0.65));
          if (a > 120) data[idx + 3] = Math.round(a * 0.88);
        }
      } else {
        const excess = g - Math.max(r, b);
        if (excess > 8) {
          data[idx + 1] = Math.max(0, Math.round(g - excess * 0.85));
          if (a > 120) data[idx + 3] = Math.round(a * 0.9);
        }
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  // Add tiny 4px top/side padding so texture clamping never clips outer outline, keeping bottom flush for grounded feet
  const padX = 6;
  const padTop = 6;
  const padBottom = 2;
  const cropX = Math.max(0, minX - padX);
  const cropY = Math.max(0, minY - padTop);
  const cropW = Math.min(w - cropX, maxX - minX + 1 + padX * 2);
  const cropH = Math.min(h - cropY, maxY - minY + 1 + padTop + padBottom);

  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const oCtx = out.getContext('2d')!;
  oCtx.clearRect(0, 0, cropW, cropH);
  oCtx.drawImage(work, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  targetTex.image = out;
  targetTex.colorSpace = THREE.SRGBColorSpace;
  targetTex.wrapS = THREE.ClampToEdgeWrapping;
  targetTex.wrapT = THREE.ClampToEdgeWrapping;
  targetTex.minFilter = THREE.LinearMipmapLinearFilter;
  targetTex.magFilter = THREE.LinearFilter;
  targetTex.anisotropy = anisotropy;
  targetTex.generateMipmaps = true;
  targetTex.needsUpdate = true;

  return cropW / cropH;
}

/**
 * Builds seamless 360-degree panoramic Breath-of-the-Wild skybox canvas from the 4K horizon painting
 * (with mirrored horizontal tiling so there is zero visible seam and soft sky/horizon color grading).
 */
function buildPanoramicHorizonCanvas(
  img: HTMLImageElement,
  targetTex: THREE.CanvasTexture,
  tint: 'sanctuary' | 'alba',
  maxWidth: number,
  anisotropy: number
): void {
  const outW = Math.min(maxWidth, 2048);
  const outH = Math.round(outW * 0.56);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;

  // Draw original 4K painting cleanly into full canvas
  ctx.drawImage(img, 0, 0, outW, outH);

  if (tint === 'alba') {
    // Warm sunlit golden-morning Zelda Breath-of-the-Wild atmospheric wash for Act I
    ctx.globalCompositeOperation = 'screen';
    const dawnGrad = ctx.createLinearGradient(0, 0, 0, outH);
    dawnGrad.addColorStop(0, 'rgba(65, 130, 215, 0.28)');
    dawnGrad.addColorStop(0.55, 'rgba(255, 198, 118, 0.24)');
    dawnGrad.addColorStop(1, 'rgba(255, 224, 150, 0.2)');
    ctx.fillStyle = dawnGrad;
    ctx.fillRect(0, 0, outW, outH);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // Subtle twilight sapphire top darkening so golden title typography pops cleanly in the upper sky
    const topScrim = ctx.createLinearGradient(0, 0, 0, outH * 0.36);
    topScrim.addColorStop(0, 'rgba(12, 22, 46, 0.55)');
    topScrim.addColorStop(1, 'rgba(12, 22, 46, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, outW, outH * 0.36);
  }

  // Feather top 24% smoothly into transparent alpha so the 4K horizon dissolves seamlessly into the sky dome
  ctx.globalCompositeOperation = 'destination-in';
  const alphaGrad = ctx.createLinearGradient(0, 0, 0, outH);
  alphaGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  alphaGrad.addColorStop(0.24, 'rgba(255, 255, 255, 1)');
  alphaGrad.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = alphaGrad;
  ctx.fillRect(0, 0, outW, outH);
  ctx.globalCompositeOperation = 'source-over';

  targetTex.image = canvas;
  targetTex.colorSpace = THREE.SRGBColorSpace;
  targetTex.wrapS = THREE.MirroredRepeatWrapping;
  targetTex.wrapT = THREE.ClampToEdgeWrapping;
  targetTex.repeat.set(2, 1);
  targetTex.anisotropy = anisotropy;
  targetTex.needsUpdate = true;
}

export function createHdAssetBundle(
  maxSpriteSize: number,
  anisotropy: number,
  onReady?: () => void
): HdAssetBundle {
  const aranel: ProcessedSpriteTexture = {
    texture: createPlaceholderTexture('rgba(0,0,0,0)'),
    aspect: 0.72,
  };
  const nadia: ProcessedSpriteTexture = {
    texture: createPlaceholderTexture('rgba(0,0,0,0)'),
    aspect: 0.76,
  };
  const drevon: ProcessedSpriteTexture = {
    texture: createPlaceholderTexture('rgba(0,0,0,0)'),
    aspect: 0.84,
  };
  const goblin: ProcessedSpriteTexture = {
    texture: createPlaceholderTexture('rgba(0,0,0,0)'),
    aspect: 0.92,
  };
  const tree: ProcessedSpriteTexture = {
    texture: createPlaceholderTexture('rgba(0,0,0,0)'),
    aspect: 0.96,
  };
  const horizonSanctuary = createPlaceholderTexture('#1c3358');
  const horizonAlba = createPlaceholderTexture('#5b8ab8');

  const tasks: Promise<void>[] = [
    loadHtmlImage(HD_ASSET_URLS.aranel)
      .then((img) => {
        aranel.aspect = processChromaSpriteIntoTexture(img, aranel.texture, 'magenta', maxSpriteSize, anisotropy);
      })
      .catch(() => undefined),
    loadHtmlImage(HD_ASSET_URLS.nadia)
      .then((img) => {
        nadia.aspect = processChromaSpriteIntoTexture(img, nadia.texture, 'magenta', maxSpriteSize, anisotropy);
      })
      .catch(() => undefined),
    loadHtmlImage(HD_ASSET_URLS.drevon)
      .then((img) => {
        drevon.aspect = processChromaSpriteIntoTexture(img, drevon.texture, 'green', maxSpriteSize, anisotropy);
      })
      .catch(() => undefined),
    loadHtmlImage(HD_ASSET_URLS.goblin)
      .then((img) => {
        goblin.aspect = processChromaSpriteIntoTexture(
          img,
          goblin.texture,
          'magenta',
          Math.min(maxSpriteSize, 1024),
          anisotropy
        );
      })
      .catch(() => undefined),
    loadHtmlImage(HD_ASSET_URLS.tree)
      .then((img) => {
        tree.aspect = processChromaSpriteIntoTexture(
          img,
          tree.texture,
          'magenta',
          Math.min(maxSpriteSize, 1280),
          anisotropy
        );
      })
      .catch(() => undefined),
    loadHtmlImage(HD_ASSET_URLS.horizon)
      .then((img) => {
        buildPanoramicHorizonCanvas(img, horizonSanctuary, 'sanctuary', maxSpriteSize, anisotropy);
        buildPanoramicHorizonCanvas(img, horizonAlba, 'alba', maxSpriteSize, anisotropy);
      })
      .catch(() => undefined),
  ];

  const ready = Promise.all(tasks).then(() => {
    onReady?.();
  });

  return {
    aranel,
    nadia,
    drevon,
    goblin,
    tree,
    horizonSanctuary,
    horizonAlba,
    ready,
    dispose: () => {
      aranel.texture.dispose();
      nadia.texture.dispose();
      drevon.texture.dispose();
      goblin.texture.dispose();
      tree.texture.dispose();
      horizonSanctuary.dispose();
      horizonAlba.dispose();
    },
  };
}
