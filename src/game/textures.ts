import * as THREE from 'three';

export interface ProceduralTextureSet {
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  woodCarvedMap: THREE.CanvasTexture;
  flagstoneMap: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  harmikaEyesMap: THREE.CanvasTexture;
  stupaWhiteMap: THREE.CanvasTexture;
  dhakaTopiMap: THREE.CanvasTexture;
  waterRippleMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  glowSpriteMap: THREE.CanvasTexture;
  rangoliMap: THREE.CanvasTexture;
  mustangCliffMap: THREE.CanvasTexture;
  mustangMonasteryMap: THREE.CanvasTexture;
  marketStripes: THREE.CanvasTexture[];
  prayerFlagMaps: THREE.CanvasTexture[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Newari Terracotta Brick (albedo + bump)
  const [bCan, bCtx] = makeCanvas(512, 512);
  const [bbCan, bbCtx] = makeCanvas(512, 512);
  bCtx.fillStyle = '#4e2e24';
  bCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#383838';
  bbCtx.fillRect(0, 0, 512, 512);
  const randBrick = seededRand(101);
  const rows = 16;
  const cols = 6;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + offset + 2;
      const by = r * rh + 2;
      const v = randBrick();
      const red = Math.round(135 + v * 48);
      const grn = Math.round(52 + v * 28);
      const blu = Math.round(35 + v * 18);
      bCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      bCtx.fillRect(bx, by, cw - 4, rh - 4);
      bCtx.fillStyle = `rgba(255, 220, 180, ${randBrick() * 0.09})`;
      bCtx.fillRect(bx, by, cw - 4, (rh - 4) * 0.4);
      const bv = Math.round(160 + randBrick() * 75);
      bbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bbCtx.fillRect(bx, by, cw - 4, rh - 4);
    }
  }
  const brickMap = track(finalizeTexture(bCan, maxAnisotropy, true, 2, 2));
  const brickBump = track(finalizeTexture(bbCan, maxAnisotropy, false, 2, 2));

  // 2. Carved Dark Sal-Wood Lattice
  const [wCan, wCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#3a2216';
  wCtx.fillRect(0, 0, 512, 512);
  const randWood = seededRand(202);
  for (let i = 0; i < 160; i++) {
    const y = randWood() * 512;
    wCtx.fillStyle = `rgba(${25 + randWood() * 35},${12 + randWood() * 18},${8 + randWood() * 10},0.35)`;
    wCtx.fillRect(0, y, 512, 2 + randWood() * 4);
  }
  for (let y = 0; y < 512; y += 128) {
    wCtx.fillStyle = '#5a3520';
    wCtx.fillRect(0, y, 512, 16);
    wCtx.fillStyle = '#24130a';
    wCtx.fillRect(0, y + 16, 512, 6);
    for (let x = 8; x < 512; x += 28) {
      wCtx.fillStyle = '#70442a';
      wCtx.fillRect(x, y + 22, 14, 14);
    }
  }
  wCtx.strokeStyle = '#633b24';
  wCtx.lineWidth = 6;
  for (let i = -512; i < 1024; i += 64) {
    wCtx.beginPath();
    wCtx.moveTo(i, 44);
    wCtx.lineTo(i + 80, 124);
    wCtx.stroke();
    wCtx.beginPath();
    wCtx.moveTo(i + 80, 44);
    wCtx.lineTo(i, 124);
    wCtx.stroke();
  }
  const woodCarvedMap = track(finalizeTexture(wCan, maxAnisotropy, true, 1, 1));

  // 3. Durbar Courtyard Flagstone Paving
  const [fCan, fCtx] = makeCanvas(512, 512);
  fCtx.fillStyle = '#625648';
  fCtx.fillRect(0, 0, 512, 512);
  const randStone = seededRand(303);
  const fRows = 8;
  const fCols = 8;
  const frh = 512 / fRows;
  const fcw = 512 / fCols;
  for (let r = 0; r < fRows; r++) {
    const off = r % 2 === 0 ? 0 : fcw * 0.5;
    for (let c = -1; c <= fCols; c++) {
      const shade = Math.round(118 + (randStone() - 0.5) * 34);
      const warm = Math.round(randStone() * 14);
      fCtx.fillStyle = `rgb(${shade + warm},${shade + 4},${shade - 6})`;
      fCtx.fillRect(c * fcw + off + 3, r * frh + 3, fcw - 6, frh - 6);
      fCtx.strokeStyle = 'rgba(40, 32, 24, 0.25)';
      fCtx.lineWidth = 2;
      fCtx.strokeRect(c * fcw + off + 3, r * frh + 3, fcw - 6, frh - 6);
    }
  }
  for (let i = 0; i < 40; i++) {
    fCtx.fillStyle = `rgba(76, 94, 52, ${0.15 + randStone() * 0.18})`;
    fCtx.beginPath();
    fCtx.arc(randStone() * 512, randStone() * 512, 4 + randStone() * 8, 0, Math.PI * 2);
    fCtx.fill();
  }
  const flagstoneMap = track(finalizeTexture(fCan, maxAnisotropy, true, 5, 5));

  // 4. Pagoda Terracotta Roof Tiles
  const [rtCan, rtCtx] = makeCanvas(512, 512);
  rtCtx.fillStyle = '#3f221b';
  rtCtx.fillRect(0, 0, 512, 512);
  const randTile = seededRand(404);
  for (let y = 0; y < 512; y += 42) {
    for (let x = 0; x < 512; x += 32) {
      const v = randTile();
      rtCtx.fillStyle = `rgb(${98 + v * 46}, ${42 + v * 20}, ${30 + v * 14})`;
      rtCtx.fillRect(x + 2, y + 2, 28, 36);
      rtCtx.fillStyle = 'rgba(20, 10, 8, 0.38)';
      rtCtx.fillRect(x, y + 37, 32, 5);
    }
  }
  const roofTileMap = track(finalizeTexture(rtCan, maxAnisotropy, true, 4, 2));

  // 5. Swayambhu / Boudha Harmika — Wisdom Eyes of Buddha
  const [hCan, hCtx] = makeCanvas(512, 512);
  const hGrad = hCtx.createLinearGradient(0, 0, 0, 512);
  hGrad.addColorStop(0, '#e8b948');
  hGrad.addColorStop(0.55, '#dfa430');
  hGrad.addColorStop(1, '#c88920');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 512, 512);
  hCtx.fillStyle = '#8b1e24';
  hCtx.fillRect(0, 0, 512, 42);
  hCtx.fillRect(0, 470, 512, 42);
  hCtx.fillStyle = '#244b7a';
  hCtx.fillRect(0, 42, 512, 14);
  hCtx.fillRect(0, 456, 512, 14);
  hCtx.fillStyle = '#f8d264';
  for (let x = 24; x < 512; x += 36) {
    hCtx.beginPath();
    hCtx.arc(x, 21, 7, 0, Math.PI * 2);
    hCtx.fill();
  }
  const drawEye = (cx: number, cy: number, flip: number) => {
    hCtx.save();
    hCtx.translate(cx, cy);
    hCtx.scale(flip, 1);
    hCtx.fillStyle = '#faf5ea';
    hCtx.strokeStyle = '#18141a';
    hCtx.lineWidth = 10;
    hCtx.beginPath();
    hCtx.moveTo(-78, 0);
    hCtx.quadraticCurveTo(0, -48, 78, 4);
    hCtx.quadraticCurveTo(0, 38, -78, 0);
    hCtx.closePath();
    hCtx.fill();
    hCtx.stroke();
    hCtx.fillStyle = '#1d3c66';
    hCtx.beginPath();
    hCtx.arc(-4, -2, 22, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.fillStyle = '#0e0c10';
    hCtx.beginPath();
    hCtx.arc(-4, -2, 10, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.fillStyle = '#ffffff';
    hCtx.beginPath();
    hCtx.arc(-10, -8, 4, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.strokeStyle = '#18141a';
    hCtx.lineWidth = 14;
    hCtx.lineCap = 'round';
    hCtx.beginPath();
    hCtx.moveTo(-88, -32);
    hCtx.quadraticCurveTo(-4, -76, 86, -24);
    hCtx.stroke();
    hCtx.restore();
  };
  drawEye(152, 210, 1);
  drawEye(360, 210, -1);
  hCtx.fillStyle = '#a81c22';
  hCtx.strokeStyle = '#18141a';
  hCtx.lineWidth = 6;
  hCtx.beginPath();
  hCtx.arc(256, 134, 24, 0, Math.PI * 2);
  hCtx.fill();
  hCtx.stroke();
  hCtx.fillStyle = '#f8d264';
  hCtx.beginPath();
  hCtx.arc(256, 134, 8, 0, Math.PI * 2);
  hCtx.fill();
  hCtx.strokeStyle = '#18141a';
  hCtx.lineWidth = 15;
  hCtx.lineCap = 'round';
  hCtx.lineJoin = 'round';
  hCtx.beginPath();
  hCtx.arc(256, 286, 22, Math.PI * 0.2, Math.PI * 2.05);
  hCtx.quadraticCurveTo(286, 360, 232, 404);
  hCtx.quadraticCurveTo(205, 424, 222, 434);
  hCtx.stroke();
  const harmikaEyesMap = track(finalizeTexture(hCan, maxAnisotropy, true, 1, 1));
  harmikaEyesMap.wrapS = THREE.ClampToEdgeWrapping;
  harmikaEyesMap.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Stupa Limewashed White Plaster
  const [stCan, stCtx] = makeCanvas(512, 512);
  stCtx.fillStyle = '#f3eee4';
  stCtx.fillRect(0, 0, 512, 512);
  const randStupa = seededRand(505);
  for (let i = 0; i < 650; i++) {
    const shade = 228 + Math.round(randStupa() * 24);
    stCtx.fillStyle = `rgba(${shade},${shade - 4},${shade - 12},0.35)`;
    stCtx.fillRect(randStupa() * 512, randStupa() * 512, 8 + randStupa() * 18, 8 + randStupa() * 18);
  }
  stCtx.fillStyle = 'rgba(222, 158, 34, 0.78)';
  for (let x = 0; x < 512; x += 64) {
    stCtx.beginPath();
    stCtx.moveTo(x, 40);
    stCtx.quadraticCurveTo(x + 32, 165, x + 64, 40);
    stCtx.closePath();
    stCtx.fill();
  }
  const stupaWhiteMap = track(finalizeTexture(stCan, maxAnisotropy, true, 3, 1));

  // 7. Dhaka Topi geometric Nepali weave texture
  const [dhCan, dhCtx] = makeCanvas(256, 256);
  dhCtx.fillStyle = '#1b1a22';
  dhCtx.fillRect(0, 0, 256, 256);
  const palette = ['#c0242c', '#f4ede1', '#e8a828', '#2a7b5f', '#1c568c'];
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      dhCtx.fillStyle = palette[((x / 32) + (y / 32)) % palette.length];
      dhCtx.beginPath();
      dhCtx.moveTo(x + 16, y + 2);
      dhCtx.lineTo(x + 30, y + 16);
      dhCtx.lineTo(x + 16, y + 30);
      dhCtx.lineTo(x + 2, y + 16);
      dhCtx.closePath();
      dhCtx.fill();
      dhCtx.fillStyle = '#15120f';
      dhCtx.fillRect(x + 13, y + 13, 6, 6);
    }
  }
  const dhakaTopiMap = track(finalizeTexture(dhCan, maxAnisotropy, true, 2, 1));

  // 8. Water ripple pattern
  const [waCan, waCtx] = makeCanvas(256, 256);
  waCtx.fillStyle = '#2d7b8c';
  waCtx.fillRect(0, 0, 256, 256);
  const randW = seededRand(606);
  for (let i = 0; i < 120; i++) {
    waCtx.strokeStyle = `rgba(205, 240, 248, ${0.08 + randW() * 0.16})`;
    waCtx.lineWidth = 2 + randW() * 3;
    const wx = randW() * 256;
    const wy = randW() * 256;
    waCtx.beginPath();
    waCtx.arc(wx, wy, 12 + randW() * 22, 0.2, Math.PI * 0.85);
    waCtx.stroke();
  }
  const waterRippleMap = track(finalizeTexture(waCan, maxAnisotropy, true, 2, 8));

  // 9. Soft radial contact shadow plane
  const [csCan, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(18, 14, 10, 0.55)');
  csGrad.addColorStop(0.55, 'rgba(18, 14, 10, 0.25)');
  csGrad.addColorStop(1, 'rgba(18, 14, 10, 0.0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = track(finalizeTexture(csCan, maxAnisotropy, true, 1, 1));
  contactShadowMap.wrapS = THREE.ClampToEdgeWrapping;
  contactShadowMap.wrapT = THREE.ClampToEdgeWrapping;

  // 10. Soft warm glow sprite
  const [glCan, glCtx] = makeCanvas(128, 128);
  const glGrad = glCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255, 246, 200, 1)');
  glGrad.addColorStop(0.28, 'rgba(255, 198, 72, 0.65)');
  glGrad.addColorStop(0.65, 'rgba(240, 120, 32, 0.18)');
  glGrad.addColorStop(1, 'rgba(240, 120, 32, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSpriteMap = track(finalizeTexture(glCan, maxAnisotropy, true, 1, 1));
  glowSpriteMap.wrapS = THREE.ClampToEdgeWrapping;
  glowSpriteMap.wrapT = THREE.ClampToEdgeWrapping;

  // 11. Tihar Festival Rangoli / Mandala Floor Design
  const [rgCan, rgCtx] = makeCanvas(512, 512);
  rgCtx.clearRect(0, 0, 512, 512);
  const rcx = 256;
  const rcy = 256;
  // Outer marigold petal ring
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    rgCtx.save();
    rgCtx.translate(rcx + Math.cos(a) * 182, rcy + Math.sin(a) * 182);
    rgCtx.rotate(a);
    rgCtx.fillStyle = i % 2 === 0 ? '#f08c18' : '#b4232d';
    rgCtx.beginPath();
    rgCtx.ellipse(0, 0, 44, 24, 0, 0, Math.PI * 2);
    rgCtx.fill();
    rgCtx.restore();
  }
  rgCtx.fillStyle = '#e8b948';
  rgCtx.beginPath();
  rgCtx.arc(rcx, rcy, 152, 0, Math.PI * 2);
  rgCtx.fill();
  rgCtx.fillStyle = '#8b1e24';
  rgCtx.beginPath();
  rgCtx.arc(rcx, rcy, 122, 0, Math.PI * 2);
  rgCtx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rgCtx.save();
    rgCtx.translate(rcx + Math.cos(a) * 78, rcy + Math.sin(a) * 78);
    rgCtx.rotate(a);
    rgCtx.fillStyle = i % 2 === 0 ? '#f4ede1' : '#f2be49';
    rgCtx.beginPath();
    rgCtx.moveTo(42, 0);
    rgCtx.lineTo(0, 18);
    rgCtx.lineTo(-22, 0);
    rgCtx.lineTo(0, -18);
    rgCtx.closePath();
    rgCtx.fill();
    rgCtx.restore();
  }
  rgCtx.fillStyle = '#244b7a';
  rgCtx.beginPath();
  rgCtx.arc(rcx, rcy, 38, 0, Math.PI * 2);
  rgCtx.fill();
  rgCtx.fillStyle = '#f2be49';
  rgCtx.beginPath();
  rgCtx.arc(rcx, rcy, 18, 0, Math.PI * 2);
  rgCtx.fill();
  const rangoliMap = track(finalizeTexture(rgCan, maxAnisotropy, true, 1, 1));
  rangoliMap.wrapS = THREE.ClampToEdgeWrapping;
  rangoliMap.wrapT = THREE.ClampToEdgeWrapping;

  // 12. Upper Mustang Red Sandstone Stratified Cliffs
  const [mcCan, mcCtx] = makeCanvas(512, 512);
  mcCtx.fillStyle = '#a85337';
  mcCtx.fillRect(0, 0, 512, 512);
  const randMC = seededRand(707);
  const bands = ['#9b482e', '#ba6846', '#7d3924', '#c98055', '#8a4630'];
  for (let y = 0; y < 512; y += 16) {
    mcCtx.fillStyle = bands[Math.floor(randMC() * bands.length)];
    mcCtx.fillRect(0, y, 512, 16 + randMC() * 14);
  }
  for (let i = 0; i < 65; i++) {
    mcCtx.fillStyle = 'rgba(42, 18, 12, 0.25)';
    mcCtx.fillRect(randMC() * 512, randMC() * 512, 4 + randMC() * 6, 40 + randMC() * 80);
  }
  const mustangCliffMap = track(finalizeTexture(mcCan, maxAnisotropy, true, 2, 2));

  // 13. Upper Mustang Monastery Vertical Ochre/White/Grey Stripes
  const [mmCan, mmCtx] = makeCanvas(512, 512);
  const stripeW = 512 / 10;
  for (let i = 0; i < 10; i++) {
    mmCtx.fillStyle = i % 3 === 0 ? '#7d1c1c' : i % 3 === 1 ? '#ebe4d6' : '#3a3432';
    mmCtx.fillRect(i * stripeW, 0, stripeW + 1, 512);
  }
  // White horizontal band cornice
  mmCtx.fillStyle = '#d99b26';
  mmCtx.fillRect(0, 0, 512, 28);
  mmCtx.fillRect(0, 484, 512, 28);
  const mustangMonasteryMap = track(finalizeTexture(mmCan, maxAnisotropy, true, 2, 1));

  // 14. Asan Market Cloth Canopy Stripe Textures
  const marketPairs: [string, string][] = [
    ['#a6222a', '#f2e8d5'],
    ['#d9931c', '#691b1e'],
    ['#21527d', '#e8d7b8'],
    ['#276e4a', '#f0c451'],
  ];
  const marketStripes = marketPairs.map(([c1, c2]) => {
    const [mCan, mCtx] = makeCanvas(256, 256);
    for (let x = 0; x < 256; x += 32) {
      mCtx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      mCtx.fillRect(x, 0, 32, 256);
    }
    return track(finalizeTexture(mCan, maxAnisotropy, true, 1, 1));
  });

  // 15. Five-color Tibetan/Nepali Prayer Flag maps
  const flagColors = ['#2662a8', '#f2eee4', '#bf2c2a', '#2c824c', '#e6b228'];
  const prayerFlagMaps = flagColors.map((bg, idx) => {
    const [pfCan, pfCtx] = makeCanvas(128, 128);
    pfCtx.fillStyle = bg;
    pfCtx.fillRect(0, 0, 128, 128);
    const ink = idx === 1 || idx === 4 ? 'rgba(30,24,20,0.45)' : 'rgba(255,250,240,0.35)';
    pfCtx.strokeStyle = ink;
    pfCtx.lineWidth = 3;
    pfCtx.strokeRect(10, 10, 108, 108);
    pfCtx.fillStyle = ink;
    for (let y = 26; y < 104; y += 14) {
      pfCtx.fillRect(22, y, 84, 3);
      pfCtx.fillRect(28, y + 6, 72, 2);
    }
    const t = track(finalizeTexture(pfCan, maxAnisotropy, true, 1, 1));
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });

  return {
    brickMap,
    brickBump,
    woodCarvedMap,
    flagstoneMap,
    roofTileMap,
    harmikaEyesMap,
    stupaWhiteMap,
    dhakaTopiMap,
    waterRippleMap,
    contactShadowMap,
    glowSpriteMap,
    rangoliMap,
    mustangCliffMap,
    mustangMonasteryMap,
    marketStripes,
    prayerFlagMaps,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
