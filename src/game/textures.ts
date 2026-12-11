import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  wallRough: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  floorRough: THREE.CanvasTexture;
  ceilingMap: THREE.CanvasTexture;
  ceilingBump: THREE.CanvasTexture;
  basementWallMap: THREE.CanvasTexture;
  basementWallBump: THREE.CanvasTexture;
  basementWallRough: THREE.CanvasTexture;
  basementFloorMap: THREE.CanvasTexture;
  basementFloorBump: THREE.CanvasTexture;
  basementFloorRough: THREE.CanvasTexture;
  basementCeilingMap: THREE.CanvasTexture;
  basementCeilingBump: THREE.CanvasTexture;
  lockerFrontMap: THREE.CanvasTexture;
  lockerSideMap: THREE.CanvasTexture;
  doorWoodMap: THREE.CanvasTexture;
  doorLockedMap: THREE.CanvasTexture;
  basementDoorMap: THREE.CanvasTexture;
  exitGateMap: THREE.CanvasTexture;
  metalRustMap: THREE.CanvasTexture;
  fabricDirtyMap: THREE.CanvasTexture;
  notePaperMap: THREE.CanvasTexture;
  bloodPoolMap: THREE.CanvasTexture;
  scratchDecalMap: THREE.CanvasTexture;
  warningDecalMap: THREE.CanvasTexture;
  exitSignMap: THREE.CanvasTexture;
  makeRoomSign: (title: string, subtitle?: string, accent?: string) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureBundle(): TextureBundle {
  const allTextures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    allTextures.push(t);
    return t;
  };

  // 1. HOSPITAL WALL (4:1 Seamless 1024x256 panorama — spans 12m continuously without 1.5m duplication!)
  const W_W = 1024;
  const W_H = 256;
  const [wc, wctx] = makeCanvas(W_W, W_H);
  const [wb, wbctx] = makeCanvas(W_W, W_H);
  const [wr, wrctx] = makeCanvas(W_W, W_H);
  const wrand = mulberry32(1987);

  // Upper plaster
  const upperGrad = wctx.createLinearGradient(0, 0, 0, 145);
  upperGrad.addColorStop(0, '#4f5246');
  upperGrad.addColorStop(0.35, '#686958');
  upperGrad.addColorStop(0.85, '#595b4c');
  upperGrad.addColorStop(1, '#3e4236');
  wctx.fillStyle = upperGrad;
  wctx.fillRect(0, 0, W_W, 145);

  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, W_W, W_H);
  wrctx.fillStyle = '#d8d8d8';
  wrctx.fillRect(0, 0, W_W, 145);

  // Damp blotches & mold on upper wall (wrap-drawn horizontally for seamless 12m tiling)
  for (let i = 0; i < 110; i++) {
    const x = wrand() * W_W;
    const y = wrand() * 142;
    const r = 10 + wrand() * 38;
    const dark = wrand() > 0.35;
    const alpha = dark ? 0.12 + wrand() * 0.22 : 0.1 + wrand() * 0.14;
    for (const ox of [-W_W, 0, W_W]) {
      const cx = x + ox;
      if (cx + r < 0 || cx - r > W_W) continue;
      const g = wctx.createRadialGradient(cx, y, 1, cx, y, r);
      g.addColorStop(0, dark ? `rgba(26, 32, 24, ${alpha})` : `rgba(116, 114, 92, ${alpha})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      wctx.fillStyle = g;
      wctx.fillRect(cx - r, y - r, r * 2, r * 2);
    }
  }

  // Peeling paint patches spread organically across 12m
  for (let i = 0; i < 24; i++) {
    const px = wrand() * (W_W - 40) + 20;
    const py = wrand() * 120 + 10;
    const pw = 8 + wrand() * 26;
    const ph = 6 + wrand() * 18;
    wctx.fillStyle = `rgba(38, 36, 31, ${0.45 + wrand() * 0.3})`;
    wctx.beginPath();
    wctx.moveTo(px, py);
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      wctx.lineTo(
        px + Math.cos(ang) * pw * (0.4 + wrand() * 0.6),
        py + Math.sin(ang) * ph * (0.4 + wrand() * 0.6)
      );
    }
    wctx.closePath();
    wctx.fill();
    wctx.strokeStyle = 'rgba(135, 132, 112, 0.35)';
    wctx.lineWidth = 1;
    wctx.stroke();

    wbctx.fillStyle = '#4a4a4a';
    wbctx.fillRect(px - pw * 0.4, py - ph * 0.4, pw * 0.8, ph * 0.8);
  }

  // Water drip streaks from ceiling
  for (let i = 0; i < 75; i++) {
    const sx = wrand() * W_W;
    const sh = 20 + wrand() * 120;
    const sw = 1 + wrand() * 3;
    const sg = wctx.createLinearGradient(0, 0, 0, sh);
    sg.addColorStop(0, `rgba(22, 26, 20, ${0.32 + wrand() * 0.35})`);
    sg.addColorStop(1, 'rgba(22, 26, 20, 0)');
    wctx.fillStyle = sg;
    wctx.fillRect(sx, 0, sw, sh);
  }

  // Fine plaster cracks
  wctx.strokeStyle = 'rgba(20, 20, 17, 0.55)';
  wbctx.strokeStyle = '#303030';
  for (let i = 0; i < 22; i++) {
    let cx = wrand() * W_W;
    let cy = wrand() * 135;
    wctx.lineWidth = 0.7 + wrand() * 0.9;
    wctx.beginPath();
    wbctx.beginPath();
    wctx.moveTo(cx, cy);
    wbctx.moveTo(cx, cy);
    const steps = 4 + Math.floor(wrand() * 6);
    for (let s = 0; s < steps; s++) {
      cx += (wrand() - 0.5) * 20;
      cy += (wrand() - 0.25) * 16;
      wctx.lineTo(cx, cy);
      wbctx.lineTo(cx, cy);
    }
    wctx.stroke();
    wbctx.stroke();
  }

  // Horizontal wooden/metal trim rail separating dado
  wctx.fillStyle = '#252e2b';
  wctx.fillRect(0, 143, W_W, 9);
  wctx.fillStyle = '#475951';
  wctx.fillRect(0, 143, W_W, 2);
  wctx.fillStyle = '#141917';
  wctx.fillRect(0, 150, W_W, 2);
  wbctx.fillStyle = '#e0e0e0';
  wbctx.fillRect(0, 143, W_W, 8);

  // Lower hospital sage-teal glazed tiles (32 cols x 4 rows across 12m!)
  const tileW = 32;
  const tileH = 26;
  for (let y = 152; y < W_H; y += tileH) {
    for (let x = 0; x < W_W; x += tileW) {
      const shade = (wrand() - 0.5) * 14;
      const missing = wrand() < 0.045;
      if (missing) {
        wctx.fillStyle = '#262420';
        wctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
        wbctx.fillStyle = '#363636';
        wbctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
        wrctx.fillStyle = '#e8e8e8';
        wrctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
      } else {
        const r = Math.max(0, Math.min(255, 42 + shade));
        const g = Math.max(0, Math.min(255, 67 + shade));
        const b = Math.max(0, Math.min(255, 59 + shade));
        wctx.fillStyle = `rgb(${r},${g},${b})`;
        wctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
        wctx.fillStyle = 'rgba(130, 165, 150, 0.06)';
        wctx.fillRect(x + 2, y + 2, tileW - 4, 4);
        wbctx.fillStyle = '#b4b4b4';
        wbctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
        const rv = 110 + Math.floor(wrand() * 45);
        wrctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        wrctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
      }
      wctx.strokeStyle = '#18201d';
      wctx.lineWidth = 1.8;
      wctx.strokeRect(x, y, tileW, tileH);
      wbctx.strokeStyle = '#383838';
      wbctx.lineWidth = 1.8;
      wbctx.strokeRect(x, y, tileW, tileH);
    }
  }

  // Floor baseboard & bottom dirt shadow
  const botGrad = wctx.createLinearGradient(0, 205, 0, W_H);
  botGrad.addColorStop(0, 'rgba(10,12,10,0)');
  botGrad.addColorStop(0.75, 'rgba(10,12,10,0.45)');
  botGrad.addColorStop(1, 'rgba(6,8,7,0.82)');
  wctx.fillStyle = botGrad;
  wctx.fillRect(0, 205, W_W, 51);

  // Subtle noise speckles across wall
  for (let i = 0; i < 4500; i++) {
    const x = wrand() * W_W;
    const y = wrand() * W_H;
    wctx.fillStyle = wrand() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(200,200,180,0.04)';
    wctx.fillRect(x, y, 2, 2);
  }

  const wallMap = track(configureTexture(wc, 1, 1, true));
  wallMap.anisotropy = 2;
  const wallBump = track(configureTexture(wb, 1, 1, false));
  const wallRough = track(configureTexture(wr, 1, 1, false));

  // 2. CHECKERED STAINED CLINIC FLOOR TILES (1024x1024 seamless — spans 12m x 12m continuously!)
  const F_SZ = 1024;
  const [fc, fctx] = makeCanvas(F_SZ, F_SZ);
  const [fb, fbctx] = makeCanvas(F_SZ, F_SZ);
  const [fr, frctx] = makeCanvas(F_SZ, F_SZ);
  const frand = mulberry32(4049);

  const fTile = 32; // 32x32 sub-tiles across 12m x 12m (0.375m per tile, low-res & natural)
  for (let row = 0; row < F_SZ / fTile; row++) {
    for (let col = 0; col < F_SZ / fTile; col++) {
      const x = col * fTile;
      const y = row * fTile;
      const isLight = (row + col) % 2 === 0;
      const v = (frand() - 0.5) * 16;
      if (isLight) {
        fctx.fillStyle = `rgb(${84 + v}, ${83 + v}, ${74 + v})`;
      } else {
        fctx.fillStyle = `rgb(${39 + v * 0.7}, ${45 + v * 0.7}, ${43 + v * 0.7})`;
      }
      fctx.fillRect(x, y, fTile, fTile);

      // Subtle marble vein / dirt streak
      for (let k = 0; k < 3; k++) {
        fctx.fillStyle = isLight ? 'rgba(30,30,25,0.08)' : 'rgba(95,105,98,0.06)';
        fctx.fillRect(x + frand() * fTile, y + frand() * fTile, 5 + frand() * 12, 1.5 + frand() * 4);
      }

      // Cracked corner occasionally
      if (frand() < 0.09) {
        fctx.strokeStyle = 'rgba(12,14,12,0.62)';
        fctx.lineWidth = 1;
        fctx.beginPath();
        fctx.moveTo(x + frand() * fTile, y);
        fctx.lineTo(x + fTile * 0.5 + (frand() - 0.5) * 12, y + fTile * 0.5);
        fctx.lineTo(x + frand() * fTile, y + fTile);
        fctx.stroke();
      }

      // Grout
      fctx.strokeStyle = '#181a18';
      fctx.lineWidth = 1.6;
      fctx.strokeRect(x, y, fTile, fTile);

      fbctx.fillStyle = '#a8a8a8';
      fbctx.fillRect(x + 1, y + 1, fTile - 2, fTile - 2);
      fbctx.strokeStyle = '#2e2e2e';
      fbctx.lineWidth = 2;
      fbctx.strokeRect(x, y, fTile, fTile);

      const roughVal = Math.floor(85 + frand() * 115);
      frctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      frctx.fillRect(x, y, fTile, fTile);
    }
  }

  // Grime puddles & tire scuffs (wrap-drawn in X & Y for seamless 12m x 12m tiling!)
  for (let i = 0; i < 65; i++) {
    const px = frand() * F_SZ;
    const py = frand() * F_SZ;
    const pr = 22 + frand() * 90;
    const alpha = 0.14 + frand() * 0.24;
    const wet = frand() < 0.35;
    for (const ox of [-F_SZ, 0, F_SZ]) {
      for (const oy of [-F_SZ, 0, F_SZ]) {
        const cx = px + ox;
        const cy = py + oy;
        if (cx + pr < 0 || cx - pr > F_SZ || cy + pr < 0 || cy - pr > F_SZ) continue;
        const pg = fctx.createRadialGradient(cx, cy, 2, cx, cy, pr);
        pg.addColorStop(0, `rgba(18, 17, 14, ${alpha})`);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        fctx.fillStyle = pg;
        fctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);

        if (wet) {
          const rg = frctx.createRadialGradient(cx, cy, 2, cx, cy, pr * 0.8);
          rg.addColorStop(0, 'rgba(35,35,35,0.85)');
          rg.addColorStop(1, 'rgba(150,150,150,0)');
          frctx.fillStyle = rg;
          frctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);
        }
      }
    }
  }

  const floorMap = track(configureTexture(fc, 1, 1, true));
  const floorBump = track(configureTexture(fb, 1, 1, false));
  const floorRough = track(configureTexture(fr, 1, 1, false));

  // 3. WATER-STAINED ACOUSTIC CEILING (1024x1024 seamless — spans 12m x 12m continuously!)
  const C_SZ = 1024;
  const [cc, cctx] = makeCanvas(C_SZ, C_SZ);
  const [cb, cbctx] = makeCanvas(C_SZ, C_SZ);
  const crand = mulberry32(7731);

  cctx.fillStyle = '#333630';
  cctx.fillRect(0, 0, C_SZ, C_SZ);
  cbctx.fillStyle = '#909090';
  cbctx.fillRect(0, 0, C_SZ, C_SZ);

  const cPanel = 64; // 16x16 acoustic panels across 12m x 12m
  for (let y = 0; y < C_SZ; y += cPanel) {
    for (let x = 0; x < C_SZ; x += cPanel) {
      const s = (crand() - 0.5) * 12;
      const missingPanel = crand() < 0.06;
      if (missingPanel) {
        cctx.fillStyle = '#111312';
        cctx.fillRect(x + 2, y + 2, cPanel - 4, cPanel - 4);
        cctx.fillStyle = '#242926';
        cctx.fillRect(x + 2, y + 24, cPanel - 4, 8);
        cbctx.fillStyle = '#202020';
        cbctx.fillRect(x + 2, y + 2, cPanel - 4, cPanel - 4);
      } else {
        cctx.fillStyle = `rgb(${54 + s}, ${56 + s}, ${49 + s})`;
        cctx.fillRect(x + 2, y + 2, cPanel - 4, cPanel - 4);
        cctx.fillStyle = 'rgba(14,16,14,0.28)';
        for (let p = 0; p < 24; p++) {
          cctx.fillRect(x + 4 + crand() * (cPanel - 8), y + 4 + crand() * (cPanel - 8), 1.5, 1.5);
        }
        if (crand() < 0.38) {
          const rx = x + 14 + crand() * 36;
          const ry = y + 14 + crand() * 36;
          const rr = 10 + crand() * 24;
          const wg = cctx.createRadialGradient(rx, ry, rr * 0.2, rx, ry, rr);
          wg.addColorStop(0, 'rgba(34, 28, 18, 0.25)');
          wg.addColorStop(0.8, 'rgba(46, 36, 22, 0.42)');
          wg.addColorStop(1, 'rgba(0,0,0,0)');
          cctx.fillStyle = wg;
          cctx.fillRect(x + 2, y + 2, cPanel - 4, cPanel - 4);
        }
      }
      cctx.strokeStyle = '#1d201d';
      cctx.lineWidth = 3.5;
      cctx.strokeRect(x, y, cPanel, cPanel);
      cbctx.strokeStyle = '#d0d0d0';
      cbctx.lineWidth = 3;
      cbctx.strokeRect(x, y, cPanel, cPanel);
    }
  }
  const ceilingMap = track(configureTexture(cc, 1, 1, true));
  const ceilingBump = track(configureTexture(cb, 1, 1, false));

  // 4. RUSTED HIDING LOCKER FRONT (with crisp horizontal vent louvers & handle)
  const [lc, lctx] = makeCanvas(256, 512);
  const lrand = mulberry32(9001);
  lctx.fillStyle = '#334242';
  lctx.fillRect(0, 0, 256, 512);

  // Recessed panel border
  lctx.strokeStyle = '#1a2323';
  lctx.lineWidth = 10;
  lctx.strokeRect(10, 10, 236, 492);
  lctx.strokeStyle = '#4c605e';
  lctx.lineWidth = 2;
  lctx.strokeRect(18, 18, 220, 476);

  // Upper ventilation louvers
  for (let i = 0; i < 8; i++) {
    const ly = 56 + i * 16;
    lctx.fillStyle = '#090d0e';
    lctx.fillRect(42, ly, 172, 8);
    lctx.fillStyle = '#4f6462';
    lctx.fillRect(42, ly + 8, 172, 2);
  }
  // Lower ventilation louvers
  for (let i = 0; i < 6; i++) {
    const ly = 368 + i * 16;
    lctx.fillStyle = '#090d0e';
    lctx.fillRect(42, ly, 172, 8);
    lctx.fillStyle = '#4f6462';
    lctx.fillRect(42, ly + 8, 172, 2);
  }

  // Nameplate tag
  lctx.fillStyle = '#8b836f';
  lctx.fillRect(88, 204, 80, 22);
  lctx.strokeStyle = '#1a1f1e';
  lctx.lineWidth = 2;
  lctx.strokeRect(88, 204, 80, 22);

  // Handle recess
  lctx.fillStyle = '#181e1f';
  lctx.fillRect(194, 244, 24, 58);
  lctx.fillStyle = '#8d9694';
  lctx.fillRect(201, 252, 10, 42);

  // Rust patches
  for (let i = 0; i < 40; i++) {
    const rx = lrand() * 256;
    const ry = lrand() * 512;
    const rr = 6 + lrand() * 24;
    const rg = lctx.createRadialGradient(rx, ry, 1, rx, ry, rr);
    rg.addColorStop(0, `rgba(92, 46, 22, ${0.22 + lrand() * 0.35})`);
    rg.addColorStop(1, 'rgba(92,46,22,0)');
    lctx.fillStyle = rg;
    lctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
  }
  // Subtle green reflective marker tape so players naturally spot hiding lockers!
  lctx.fillStyle = 'rgba(130, 175, 145, 0.35)';
  lctx.fillRect(20, 240, 8, 66);

  const lockerFrontMap = track(configureTexture(lc, 1, 1, true));

  const [lsc, lsctx] = makeCanvas(128, 256);
  lsctx.fillStyle = '#283535';
  lsctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 24; i++) {
    lsctx.fillStyle = `rgba(82, 40, 20, ${0.15 + lrand() * 0.25})`;
    lsctx.beginPath();
    lsctx.arc(lrand() * 128, lrand() * 256, 8 + lrand() * 20, 0, Math.PI * 2);
    lsctx.fill();
  }
  const lockerSideMap = track(configureTexture(lsc, 1, 1, true));

  // 5. HOSPITAL WOODEN/METAL DOORS (normal + locked Doctor's door)
  const makeDoor = (baseColor: string, accent: string, locked: boolean) => {
    const [dc, dctx] = makeCanvas(256, 512);
    const dr = mulberry32(locked ? 5511 : 3322);
    dctx.fillStyle = baseColor;
    dctx.fillRect(0, 0, 256, 512);
    // Vertical wear streaks
    for (let i = 0; i < 90; i++) {
      dctx.fillStyle = dr() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.03)';
      dctx.fillRect(dr() * 256, 0, 2 + dr() * 4, 512);
    }
    // Outer frame
    dctx.strokeStyle = '#151816';
    dctx.lineWidth = 12;
    dctx.strokeRect(6, 6, 244, 500);
    // Small wired hospital window pane
    dctx.fillStyle = '#10181a';
    dctx.fillRect(62, 62, 132, 126);
    dctx.strokeStyle = 'rgba(130, 155, 155, 0.22)';
    dctx.lineWidth = 1;
    for (let g = 62; g <= 194; g += 14) {
      dctx.beginPath();
      dctx.moveTo(g, 62);
      dctx.lineTo(g, 188);
      dctx.stroke();
    }
    for (let g = 62; g <= 188; g += 14) {
      dctx.beginPath();
      dctx.moveTo(62, g);
      dctx.lineTo(194, g);
      dctx.stroke();
    }
    dctx.strokeStyle = '#242b29';
    dctx.lineWidth = 8;
    dctx.strokeRect(62, 62, 132, 126);

    // Lower kick plate
    dctx.fillStyle = '#2d312f';
    dctx.fillRect(18, 404, 220, 92);
    dctx.fillStyle = accent;
    dctx.fillRect(18, 252, 220, 14);

    // Label if locked
    if (locked) {
      dctx.fillStyle = '#7c2424';
      dctx.fillRect(40, 212, 176, 30);
      dctx.fillStyle = '#ead8c0';
      dctx.font = 'bold 16px "IBM Plex Mono", monospace';
      dctx.textAlign = 'center';
      dctx.fillText('TERKUNCI', 128, 232);
    }

    // Handle brass/steel
    dctx.fillStyle = locked ? '#c79e4e' : '#8a918e';
    dctx.fillRect(194, 276, 34, 12);
    dctx.beginPath();
    dctx.arc(218, 282, 11, 0, Math.PI * 2);
    dctx.fill();

    return track(configureTexture(dc, 1, 1, true));
  };

  const doorWoodMap = makeDoor('#3e453f', '#28302a', false);
  const doorLockedMap = makeDoor('#4a3730', '#692a22', true);

  // 5b. BASEMENT INDUSTRIAL RUSTED STEEL BUNKER DOOR (256x512 — low-res gritty industrial steel!)
  const [bdc, bdctx] = makeCanvas(256, 512);
  const bdr = mulberry32(7109);
  const bdGrad = bdctx.createLinearGradient(0, 0, 0, 512);
  bdGrad.addColorStop(0, '#272b2a');
  bdGrad.addColorStop(0.45, '#333836');
  bdGrad.addColorStop(0.85, '#252927');
  bdGrad.addColorStop(1, '#1a1d1c');
  bdctx.fillStyle = bdGrad;
  bdctx.fillRect(0, 0, 256, 512);

  // Heavy welded steel perimeter frame
  bdctx.strokeStyle = '#141716';
  bdctx.lineWidth = 14;
  bdctx.strokeRect(7, 7, 242, 498);
  bdctx.strokeStyle = '#474f4c';
  bdctx.lineWidth = 2;
  bdctx.strokeRect(15, 15, 226, 482);

  // Rivets along outer steel frame
  for (let ry = 28; ry <= 484; ry += 42) {
    for (const rx of [22, 234]) {
      bdctx.fillStyle = '#121514';
      bdctx.beginPath();
      bdctx.arc(rx, ry, 4, 0, Math.PI * 2);
      bdctx.fill();
      bdctx.fillStyle = '#5a615d';
      bdctx.beginPath();
      bdctx.arc(rx - 1, ry - 1, 2, 0, Math.PI * 2);
      bdctx.fill();
    }
  }

  // Recessed upper & lower reinforced steel panels
  bdctx.strokeStyle = '#1a1e1d';
  bdctx.lineWidth = 5;
  bdctx.strokeRect(34, 38, 188, 196);
  bdctx.strokeRect(34, 272, 188, 184);
  bdctx.strokeStyle = 'rgba(130, 145, 138, 0.14)';
  bdctx.lineWidth = 2;
  bdctx.strokeRect(38, 42, 180, 188);
  bdctx.strokeRect(38, 276, 180, 176);

  // Small heavy barred industrial vent / peephole grille
  bdctx.fillStyle = '#0c0f0e';
  bdctx.fillRect(58, 74, 140, 68);
  for (let vy = 84; vy <= 134; vy += 12) {
    bdctx.fillStyle = '#2d3331';
    bdctx.fillRect(62, vy, 132, 5);
    bdctx.fillStyle = '#4a524f';
    bdctx.fillRect(62, vy, 132, 1.5);
  }
  bdctx.strokeStyle = '#3a413e';
  bdctx.lineWidth = 5;
  bdctx.strokeRect(58, 74, 140, 68);

  // Subtle faded industrial stencil
  bdctx.fillStyle = 'rgba(182, 165, 118, 0.42)';
  bdctx.font = 'bold 18px "IBM Plex Mono", monospace';
  bdctx.textAlign = 'center';
  bdctx.fillText('UTILITAS B1', 128, 176);
  bdctx.fillStyle = 'rgba(165, 128, 52, 0.35)';
  bdctx.fillRect(46, 192, 164, 6);

  // Faded weathered hazard scuff band near kick plate
  bdctx.save();
  bdctx.beginPath();
  bdctx.rect(36, 426, 184, 22);
  bdctx.clip();
  bdctx.fillStyle = 'rgba(128, 96, 26, 0.42)';
  bdctx.fillRect(36, 426, 184, 22);
  bdctx.fillStyle = 'rgba(15, 17, 16, 0.72)';
  for (let x = 10; x < 240; x += 28) {
    bdctx.beginPath();
    bdctx.moveTo(x, 448);
    bdctx.lineTo(x + 14, 448);
    bdctx.lineTo(x + 26, 426);
    bdctx.lineTo(x + 12, 426);
    bdctx.closePath();
    bdctx.fill();
  }
  bdctx.restore();

  // Heavy rust blotches & oil drips
  for (let i = 0; i < 65; i++) {
    const rx = bdr() * 256;
    const ry = bdr() * 512;
    const rr = 8 + bdr() * 34;
    const rg = bdctx.createRadialGradient(rx, ry, 1, rx, ry, rr);
    rg.addColorStop(
      0,
      bdr() > 0.35
        ? `rgba(88, 42, 18, ${0.18 + bdr() * 0.32})`
        : `rgba(12, 16, 14, ${0.24 + bdr() * 0.28})`
    );
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    bdctx.fillStyle = rg;
    bdctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
  }

  // Heavy industrial steel lever handle & lock plate
  bdctx.fillStyle = '#181c1b';
  bdctx.fillRect(194, 236, 30, 74);
  bdctx.fillStyle = '#757d7a';
  bdctx.fillRect(184, 266, 36, 12);
  bdctx.fillStyle = '#4f5754';
  bdctx.beginPath();
  bdctx.arc(209, 272, 10, 0, Math.PI * 2);
  bdctx.fill();

  const basementDoorMap = track(configureTexture(bdc, 1, 1, true));
  basementDoorMap.anisotropy = 2;

  // 6. HEAVY EXIT SECURITY GATE
  const [ec, ectx] = makeCanvas(512, 512);
  ectx.fillStyle = '#292e30';
  ectx.fillRect(0, 0, 512, 512);
  // Diagonal hazard stripe band
  ectx.save();
  ectx.beginPath();
  ectx.rect(0, 355, 512, 42);
  ectx.clip();
  ectx.fillStyle = '#755b1e';
  ectx.fillRect(0, 355, 512, 42);
  ectx.fillStyle = '#191a18';
  for (let x = -60; x < 580; x += 48) {
    ectx.beginPath();
    ectx.moveTo(x, 355);
    ectx.lineTo(x + 24, 355);
    ectx.lineTo(x + 4, 397);
    ectx.lineTo(x - 20, 397);
    ectx.closePath();
    ectx.fill();
  }
  ectx.restore();
  // Reinforced vertical ribs
  for (let x = 0; x <= 512; x += 64) {
    ectx.fillStyle = 'rgba(0,0,0,0.35)';
    ectx.fillRect(x, 0, 6, 512);
    ectx.fillStyle = 'rgba(180,200,205,0.08)';
    ectx.fillRect(x + 6, 0, 3, 512);
  }
  // Center seam
  ectx.fillStyle = '#0d0f10';
  ectx.fillRect(250, 0, 12, 512);
  // Stencil text
  ectx.fillStyle = 'rgba(218, 210, 190, 0.72)';
  ectx.font = 'bold 40px Oswald, sans-serif';
  ectx.textAlign = 'center';
  ectx.fillText('PINTU KELUAR', 256, 210);
  ectx.font = 'bold 18px "IBM Plex Mono", monospace';
  ectx.fillStyle = 'rgba(210, 110, 90, 0.78)';
  ectx.fillText('KUNCI ELEKTRIK — 4 SEKERING', 256, 248);
  // Horizontal push bars
  ectx.fillStyle = '#6c7274';
  ectx.fillRect(34, 290, 198, 22);
  ectx.fillRect(280, 290, 198, 22);

  const exitGateMap = track(configureTexture(ec, 1, 1, true));

  // 7. RUSTED METAL (for beds, carts, generator)
  const [mc, mctx] = makeCanvas(256, 256);
  const mrand = mulberry32(6060);
  mctx.fillStyle = '#484d4b';
  mctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const x = mrand() * 256;
    const y = mrand() * 256;
    const r = 8 + mrand() * 32;
    const g = mctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, mrand() > 0.35 ? 'rgba(98, 48, 24, 0.38)' : 'rgba(24, 28, 26, 0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const metalRustMap = track(configureTexture(mc, 1, 1, true));

  // 8. DIRTY HOSPITAL MATTRESS FABRIC
  const [fabc, fabctx] = makeCanvas(256, 256);
  const fabrand = mulberry32(8181);
  fabctx.fillStyle = '#8b8878';
  fabctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    fabctx.fillStyle = 'rgba(56, 68, 74, 0.16)';
    fabctx.fillRect(0, y, 256, 4);
  }
  for (let i = 0; i < 22; i++) {
    const x = fabrand() * 256;
    const y = fabrand() * 256;
    const r = 14 + fabrand() * 44;
    const g = fabctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, fabrand() < 0.22 ? 'rgba(72, 18, 16, 0.42)' : 'rgba(58, 52, 34, 0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fabctx.fillStyle = g;
    fabctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const fabricDirtyMap = track(configureTexture(fabc, 1, 1, true));

  // 9. AGED NOTE PAPER
  const [nc, nctx] = makeCanvas(128, 160);
  nctx.fillStyle = '#d7ccb0';
  nctx.fillRect(0, 0, 128, 160);
  nctx.strokeStyle = '#9c8f73';
  nctx.lineWidth = 4;
  nctx.strokeRect(2, 2, 124, 156);
  nctx.fillStyle = '#3c342b';
  nctx.fillRect(16, 20, 72, 6);
  for (let y = 38; y < 140; y += 12) {
    nctx.fillStyle = 'rgba(48,40,34,0.62)';
    nctx.fillRect(16, y, 60 + ((y * 17) % 36), 3);
  }
  nctx.fillStyle = 'rgba(110, 22, 18, 0.55)';
  nctx.beginPath();
  nctx.arc(98, 128, 14, 0, Math.PI * 2);
  nctx.fill();
  const notePaperMap = track(configureTexture(nc, 1, 1, true));

  // 10. BLOOD POOL DECAL (transparent)
  const [bc, bctx] = makeCanvas(256, 256);
  const brand = mulberry32(6661);
  bctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) {
    const x = 128 + (brand() - 0.5) * 90;
    const y = 128 + (brand() - 0.5) * 90;
    const r = 14 + brand() * 44;
    const g = bctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(68, 8, 8, 0.85)');
    g.addColorStop(0.7, 'rgba(42, 6, 6, 0.65)');
    g.addColorStop(1, 'rgba(32, 4, 4, 0)');
    bctx.fillStyle = g;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  const bloodPoolMap = track(configureTexture(bc, 1, 1, true));

  // 11. TALLY / SCRATCH WALL DECAL
  const [sc, sctx] = makeCanvas(256, 128);
  sctx.clearRect(0, 0, 256, 128);
  sctx.strokeStyle = 'rgba(20, 14, 12, 0.82)';
  sctx.lineWidth = 3;
  for (let grp = 0; grp < 4; grp++) {
    const gx = 20 + grp * 56;
    const gy = 26 + (grp % 2) * 18;
    for (let k = 0; k < 4; k++) {
      sctx.beginPath();
      sctx.moveTo(gx + k * 9, gy);
      sctx.lineTo(gx + k * 9 - 2, gy + 48);
      sctx.stroke();
    }
    sctx.beginPath();
    sctx.moveTo(gx - 5, gy + 38);
    sctx.lineTo(gx + 34, gy + 10);
    sctx.stroke();
  }
  const scratchDecalMap = track(configureTexture(sc, 1, 1, true));

  // 12. CREEPY INDONESIAN WALL WARNING
  const [wrc, wrgctx] = makeCanvas(512, 192);
  wrgctx.clearRect(0, 0, 512, 192);
  wrgctx.save();
  wrgctx.translate(256, 92);
  wrgctx.rotate(-0.045);
  wrgctx.fillStyle = 'rgba(112, 16, 14, 0.82)';
  wrgctx.font = 'bold 54px Oswald, sans-serif';
  wrgctx.textAlign = 'center';
  wrgctx.fillText('MATIKAN SENTER', 0, -6);
  wrgctx.font = 'bold 34px Oswald, sans-serif';
  wrgctx.fillStyle = 'rgba(92, 14, 12, 0.72)';
  wrgctx.fillText('IA MENDENGAR LANGKAHMU', 0, 42);
  // Drip lines
  for (let i = -180; i <= 180; i += 28) {
    wrgctx.fillRect(i, 4 + (Math.abs(i * 7) % 12), 3, 18 + (Math.abs(i * 13) % 44));
  }
  wrgctx.restore();
  const warningDecalMap = track(configureTexture(wrc, 1, 1, true));

  // 13. GLOWING EXIT SIGN
  const [exc, exctx] = makeCanvas(256, 96);
  exctx.fillStyle = '#1b0707';
  exctx.fillRect(0, 0, 256, 96);
  exctx.strokeStyle = '#5c1818';
  exctx.lineWidth = 8;
  exctx.strokeRect(4, 4, 248, 88);
  exctx.fillStyle = '#ff3629';
  exctx.font = 'bold 50px Oswald, sans-serif';
  exctx.textAlign = 'center';
  exctx.textBaseline = 'middle';
  exctx.fillText('KELUAR', 128, 50);
  const exitSignMap = track(configureTexture(exc, 1, 1, true));

  // 14. Dynamic corridor room signage generator
  const makeRoomSign = (title: string, subtitle?: string, accent = '#2f5d52') => {
    const [rc, rctx] = makeCanvas(384, 96);
    rctx.fillStyle = '#1b2220';
    rctx.fillRect(0, 0, 384, 96);
    rctx.fillStyle = accent;
    rctx.fillRect(0, 0, 18, 96);
    rctx.strokeStyle = '#5b6761';
    rctx.lineWidth = 4;
    rctx.strokeRect(2, 2, 380, 92);
    rctx.fillStyle = '#d6d4c4';
    rctx.font = 'bold 34px Oswald, sans-serif';
    rctx.textAlign = 'left';
    rctx.textBaseline = 'middle';
    rctx.fillText(title, 34, subtitle ? 37 : 49);
    if (subtitle) {
      rctx.fillStyle = '#9aa69e';
      rctx.font = '500 17px "IBM Plex Mono", monospace';
      rctx.fillText(subtitle, 34, 69);
    }
    // Slight grime overlay
    rctx.fillStyle = 'rgba(20, 18, 12, 0.22)';
    rctx.fillRect(0, 0, 384, 24);
    const t = configureTexture(rc, 1, 1, true);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return track(t);
  };

  // 15. BASEMENT UTILITY & SEWER TEXTURES (Raw damp concrete, moss, water seepage & faded yellow-black hazard stripe!)
  const bsmRand = mulberry32(4091);

  // 15a. Basement Decayed Concrete Wall (Low-res 1024x256 4:1 continuous seamless panorama)
  const BW_W = 1024;
  const BW_H = 256;
  const [bwc, bwctx] = makeCanvas(BW_W, BW_H);
  const [bwb, bwbctx] = makeCanvas(BW_W, BW_H);
  const [bwr, bwrctx] = makeCanvas(BW_W, BW_H);

  // Immediate dark concrete fallback before image finishes loading
  const bwGrad = bwctx.createLinearGradient(0, 0, 0, BW_H);
  bwGrad.addColorStop(0, '#2a2d29');
  bwGrad.addColorStop(0.45, '#3b3f3a');
  bwGrad.addColorStop(1, '#1d201d');
  bwctx.fillStyle = bwGrad;
  bwctx.fillRect(0, 0, BW_W, BW_H);

  bwbctx.fillStyle = '#808080';
  bwbctx.fillRect(0, 0, BW_W, BW_H);
  bwrctx.fillStyle = '#e6e6e6';
  bwrctx.fillRect(0, 0, BW_W, BW_H);

  const basementWallMap = track(configureTexture(bwc, 1, 1, true));
  basementWallMap.anisotropy = 2;
  const basementWallBump = track(configureTexture(bwb, 1, 1, false));
  const basementWallRough = track(configureTexture(bwr, 1, 1, false));

  // Track clones (e.g. stairwell walls) so they also refresh once the texture image loads
  const basementWallClones: THREE.CanvasTexture[] = [];
  const origBasementClone = basementWallMap.clone.bind(basementWallMap);
  basementWallMap.clone = (() => {
    const cloned = origBasementClone() as THREE.CanvasTexture;
    basementWallClones.push(cloned);
    return cloned;
  }) as typeof basementWallMap.clone;

  const bwImg = new Image();
  bwImg.crossOrigin = 'anonymous';
  bwImg.onload = () => {
    bwctx.clearRect(0, 0, BW_W, BW_H);
    bwctx.drawImage(bwImg, 0, 0, BW_W, BW_H);

    // Derive matching low-res bump & roughness maps from the concrete luminance
    const srcData = bwctx.getImageData(0, 0, BW_W, BW_H).data;
    const bumpImg = bwbctx.createImageData(BW_W, BW_H);
    const roughImg = bwrctx.createImageData(BW_W, BW_H);
    const bd = bumpImg.data;
    const rd = roughImg.data;

    for (let i = 0; i < srcData.length; i += 4) {
      const lum = srcData[i] * 0.299 + srcData[i + 1] * 0.587 + srcData[i + 2] * 0.114;
      // Subtle concrete relief for bump
      const bumpVal = Math.max(0, Math.min(255, Math.round(128 + (lum - 76) * 1.45)));
      bd[i] = bumpVal;
      bd[i + 1] = bumpVal;
      bd[i + 2] = bumpVal;
      bd[i + 3] = 255;

      // Darker damp seepage streaks are slightly glossier; dry concrete stays matte
      const roughVal = Math.max(150, Math.min(248, Math.round(175 + lum * 0.65)));
      rd[i] = roughVal;
      rd[i + 1] = roughVal;
      rd[i + 2] = roughVal;
      rd[i + 3] = 255;
    }

    bwbctx.putImageData(bumpImg, 0, 0);
    bwrctx.putImageData(roughImg, 0, 0);

    basementWallMap.needsUpdate = true;
    basementWallBump.needsUpdate = true;
    basementWallRough.needsUpdate = true;
    for (const c of basementWallClones) {
      c.needsUpdate = true;
    }
  };
  bwImg.src = './textures/basement_wall.jpg';

  // 15b. Basement Rough Cracked Muddy Concrete Floor (1024x1024 seamless — spans 12m x 12m continuously!)
  const BF_SZ = 1024;
  const [bfc, bfctx] = makeCanvas(BF_SZ, BF_SZ);
  const [bfb, bfbctx] = makeCanvas(BF_SZ, BF_SZ);
  const [bfr, bfrctx] = makeCanvas(BF_SZ, BF_SZ);

  bfctx.fillStyle = '#2d312d';
  bfctx.fillRect(0, 0, BF_SZ, BF_SZ);
  bfbctx.fillStyle = '#808080';
  bfbctx.fillRect(0, 0, BF_SZ, BF_SZ);
  bfrctx.fillStyle = '#c8c8c8';
  bfrctx.fillRect(0, 0, BF_SZ, BF_SZ);

  // Subtle large concrete slab expansion joints (4x4 slabs across 12m x 12m = 3m concrete pours)
  bfctx.strokeStyle = 'rgba(12, 14, 12, 0.45)';
  bfctx.lineWidth = 2;
  bfbctx.strokeStyle = '#383838';
  bfbctx.lineWidth = 3;
  for (let p = 0; p < BF_SZ; p += 256) {
    bfctx.beginPath();
    bfctx.moveTo(p, 0);
    bfctx.lineTo(p, BF_SZ);
    bfctx.moveTo(0, p);
    bfctx.lineTo(BF_SZ, p);
    bfctx.stroke();
    bfbctx.beginPath();
    bfbctx.moveTo(p, 0);
    bfbctx.lineTo(p, BF_SZ);
    bfbctx.moveTo(0, p);
    bfbctx.lineTo(BF_SZ, p);
    bfbctx.stroke();
  }

  // Coarse gravel & grime speckle
  for (let i = 0; i < 4200; i++) {
    const x = bsmRand() * BF_SZ;
    const y = bsmRand() * BF_SZ;
    const sz = 1.5 + bsmRand() * 3.5;
    bfctx.fillStyle = bsmRand() > 0.45 ? 'rgba(10, 12, 10, 0.4)' : 'rgba(72, 74, 66, 0.24)';
    bfctx.fillRect(x, y, sz, sz);
    bfbctx.fillStyle = bsmRand() > 0.5 ? '#555555' : '#aaaaaa';
    bfbctx.fillRect(x, y, sz, sz);
  }

  // Cracked damp oil & muddy puddles (wrap-drawn in X & Y for seamless 12m x 12m tiling!)
  for (let i = 0; i < 160; i++) {
    const x = bsmRand() * BF_SZ;
    const y = bsmRand() * BF_SZ;
    const r = 24 + bsmRand() * 96;
    const wet = bsmRand() > 0.48;
    for (const ox of [-BF_SZ, 0, BF_SZ]) {
      for (const oy of [-BF_SZ, 0, BF_SZ]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx + r < 0 || cx - r > BF_SZ || cy + r < 0 || cy - r > BF_SZ) continue;
        const g = bfctx.createRadialGradient(cx, cy, 2, cx, cy, r);
        g.addColorStop(0, wet ? 'rgba(9, 14, 14, 0.46)' : 'rgba(54, 46, 34, 0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bfctx.fillStyle = g;
        bfctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        if (wet) {
          bfrctx.fillStyle = 'rgba(38, 38, 38, 0.58)';
          bfrctx.beginPath();
          bfrctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
          bfrctx.fill();
        }
      }
    }
  }

  // Organic floor cracks scattered across 12m x 12m
  bfctx.strokeStyle = 'rgba(8, 10, 9, 0.72)';
  bfctx.lineWidth = 2;
  for (let c = 0; c < 28; c++) {
    let cx = bsmRand() * BF_SZ;
    let cy = bsmRand() * BF_SZ;
    bfctx.beginPath();
    bfctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (bsmRand() - 0.5) * 72;
      cy += (bsmRand() - 0.5) * 72;
      bfctx.lineTo(cx, cy);
    }
    bfctx.stroke();
  }

  const basementFloorMap = track(configureTexture(bfc, 1, 1, true));
  const basementFloorBump = track(configureTexture(bfb, 1, 1, false));
  const basementFloorRough = track(configureTexture(bfr, 1, 1, false));

  // 15c. Basement Dark Grimy Concrete Ceiling (1024x1024 seamless — spans 12m x 12m continuously!)
  const BC_SZ = 1024;
  const [bcc, bcctx] = makeCanvas(BC_SZ, BC_SZ);
  const [bcb, bcbctx] = makeCanvas(BC_SZ, BC_SZ);
  bcctx.fillStyle = '#242825';
  bcctx.fillRect(0, 0, BC_SZ, BC_SZ);
  bcbctx.fillStyle = '#808080';
  bcbctx.fillRect(0, 0, BC_SZ, BC_SZ);

  // Corroded steel beam ribbing & concrete slab seams across 12m x 12m
  bcctx.fillStyle = '#181c1a';
  bcbctx.fillStyle = '#c8c8c8';
  for (let p = 0; p < BC_SZ; p += 256) {
    bcctx.fillRect(0, p, BC_SZ, 18);
    bcctx.fillRect(p, 0, 14, BC_SZ);
    bcbctx.fillRect(0, p, BC_SZ, 18);
    bcbctx.fillRect(p, 0, 14, BC_SZ);
  }

  // Rust seepage & damp mold blotches (wrap-drawn in X & Y for seamless 12m x 12m tiling)
  for (let i = 0; i < 150; i++) {
    const x = bsmRand() * BC_SZ;
    const y = bsmRand() * BC_SZ;
    const r = 20 + bsmRand() * 82;
    const isRust = bsmRand() > 0.45;
    for (const ox of [-BC_SZ, 0, BC_SZ]) {
      for (const oy of [-BC_SZ, 0, BC_SZ]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx + r < 0 || cx - r > BC_SZ || cy + r < 0 || cy - r > BC_SZ) continue;
        const g = bcctx.createRadialGradient(cx, cy, 2, cx, cy, r);
        g.addColorStop(0, isRust ? 'rgba(42, 24, 14, 0.34)' : 'rgba(10, 14, 12, 0.42)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bcctx.fillStyle = g;
        bcctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
  }

  const basementCeilingMap = track(configureTexture(bcc, 1, 1, true));
  const basementCeilingBump = track(configureTexture(bcb, 1, 1, false));

  return {
    wallMap,
    wallBump,
    wallRough,
    floorMap,
    floorBump,
    floorRough,
    ceilingMap,
    ceilingBump,
    basementWallMap,
    basementWallBump,
    basementWallRough,
    basementFloorMap,
    basementFloorBump,
    basementFloorRough,
    basementCeilingMap,
    basementCeilingBump,
    lockerFrontMap,
    lockerSideMap,
    doorWoodMap,
    doorLockedMap,
    basementDoorMap,
    exitGateMap,
    metalRustMap,
    fabricDirtyMap,
    notePaperMap,
    bloodPoolMap,
    scratchDecalMap,
    warningDecalMap,
    exitSignMap,
    makeRoomSign,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
