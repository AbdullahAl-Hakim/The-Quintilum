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

  // 1. HOSPITAL WALL (Upper cracked damp plaster + lower dark sage-green clinic tile dado)
  const [wc, wctx] = makeCanvas(512, 512);
  const [wb, wbctx] = makeCanvas(512, 512);
  const [wr, wrctx] = makeCanvas(512, 512);
  const wrand = mulberry32(1987);

  // Upper plaster
  const upperGrad = wctx.createLinearGradient(0, 0, 0, 290);
  upperGrad.addColorStop(0, '#4f5246');
  upperGrad.addColorStop(0.35, '#686958');
  upperGrad.addColorStop(0.85, '#595b4c');
  upperGrad.addColorStop(1, '#3e4236');
  wctx.fillStyle = upperGrad;
  wctx.fillRect(0, 0, 512, 290);

  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 512, 512);
  wrctx.fillStyle = '#d8d8d8';
  wrctx.fillRect(0, 0, 512, 290);

  // Damp blotches & mold on upper wall
  for (let i = 0; i < 65; i++) {
    const x = wrand() * 512;
    const y = wrand() * 285;
    const r = 18 + wrand() * 68;
    const g = wctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = wrand() > 0.35;
    g.addColorStop(0, dark ? `rgba(26, 32, 24, ${0.12 + wrand() * 0.22})` : `rgba(116, 114, 92, ${0.1 + wrand() * 0.14})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    wctx.fillStyle = g;
    wctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Peeling paint patches
  for (let i = 0; i < 14; i++) {
    const px = wrand() * 480 + 16;
    const py = wrand() * 250 + 16;
    const pw = 14 + wrand() * 48;
    const ph = 10 + wrand() * 34;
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
    wctx.lineWidth = 1.5;
    wctx.stroke();

    wbctx.fillStyle = '#4a4a4a';
    wbctx.fillRect(px - pw * 0.4, py - ph * 0.4, pw * 0.8, ph * 0.8);
  }

  // Water drip streaks from ceiling
  for (let i = 0; i < 42; i++) {
    const sx = wrand() * 512;
    const sh = 40 + wrand() * 240;
    const sw = 1.5 + wrand() * 4.5;
    const sg = wctx.createLinearGradient(0, 0, 0, sh);
    sg.addColorStop(0, `rgba(22, 26, 20, ${0.35 + wrand() * 0.35})`);
    sg.addColorStop(1, 'rgba(22, 26, 20, 0)');
    wctx.fillStyle = sg;
    wctx.fillRect(sx, 0, sw, sh);
  }

  // Fine plaster cracks
  wctx.strokeStyle = 'rgba(20, 20, 17, 0.55)';
  wbctx.strokeStyle = '#303030';
  for (let i = 0; i < 12; i++) {
    let cx = wrand() * 512;
    let cy = wrand() * 270;
    wctx.lineWidth = 0.8 + wrand() * 1.1;
    wctx.beginPath();
    wbctx.beginPath();
    wctx.moveTo(cx, cy);
    wbctx.moveTo(cx, cy);
    const steps = 4 + Math.floor(wrand() * 6);
    for (let s = 0; s < steps; s++) {
      cx += (wrand() - 0.5) * 32;
      cy += (wrand() - 0.25) * 26;
      wctx.lineTo(cx, cy);
      wbctx.lineTo(cx, cy);
    }
    wctx.stroke();
    wbctx.stroke();
  }

  // Horizontal wooden/metal trim rail separating dado
  wctx.fillStyle = '#252e2b';
  wctx.fillRect(0, 286, 512, 18);
  wctx.fillStyle = '#475951';
  wctx.fillRect(0, 286, 512, 3);
  wctx.fillStyle = '#141917';
  wctx.fillRect(0, 301, 512, 4);
  wbctx.fillStyle = '#e0e0e0';
  wbctx.fillRect(0, 286, 512, 16);

  // Lower hospital sage-teal glazed tiles (glints subtly in flashlight!)
  const tileW = 64;
  const tileH = 52;
  for (let y = 304; y < 512; y += tileH) {
    for (let x = 0; x < 512; x += tileW) {
      const shade = (wrand() - 0.5) * 14;
      const missing = wrand() < 0.045;
      if (missing) {
        wctx.fillStyle = '#262420';
        wctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        wbctx.fillStyle = '#363636';
        wbctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        wrctx.fillStyle = '#e8e8e8';
        wrctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      } else {
        const r = Math.max(0, Math.min(255, 42 + shade));
        const g = Math.max(0, Math.min(255, 67 + shade));
        const b = Math.max(0, Math.min(255, 59 + shade));
        wctx.fillStyle = `rgb(${r},${g},${b})`;
        wctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        // Subtle tile sheen variation
        wctx.fillStyle = 'rgba(130, 165, 150, 0.06)';
        wctx.fillRect(x + 3, y + 3, tileW - 6, 8);
        wbctx.fillStyle = '#b4b4b4';
        wbctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        wrctx.fillStyle = `rgb(${110 + Math.floor(wrand() * 45)},${110 + Math.floor(wrand() * 45)},${110 + Math.floor(wrand() * 45)})`;
        wrctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      }
      // Grout lines
      wctx.strokeStyle = '#18201d';
      wctx.lineWidth = 3;
      wctx.strokeRect(x, y, tileW, tileH);
      wbctx.strokeStyle = '#383838';
      wbctx.lineWidth = 3;
      wbctx.strokeRect(x, y, tileW, tileH);
    }
  }

  // Floor baseboard & bottom dirt shadow
  const botGrad = wctx.createLinearGradient(0, 410, 0, 512);
  botGrad.addColorStop(0, 'rgba(10,12,10,0)');
  botGrad.addColorStop(0.75, 'rgba(10,12,10,0.45)');
  botGrad.addColorStop(1, 'rgba(6,8,7,0.82)');
  wctx.fillStyle = botGrad;
  wctx.fillRect(0, 410, 512, 102);

  // Subtle noise speckles across wall
  for (let i = 0; i < 4000; i++) {
    const x = wrand() * 512;
    const y = wrand() * 512;
    wctx.fillStyle = wrand() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(200,200,180,0.04)';
    wctx.fillRect(x, y, 2, 2);
  }

  const wallMap = track(configureTexture(wc, 1, 1, true));
  const wallBump = track(configureTexture(wb, 1, 1, false));
  const wallRough = track(configureTexture(wr, 1, 1, false));

  // 2. CHECKERED STAINED CLINIC FLOOR TILES
  const [fc, fctx] = makeCanvas(512, 512);
  const [fb, fbctx] = makeCanvas(512, 512);
  const [fr, frctx] = makeCanvas(512, 512);
  const frand = mulberry32(4049);

  const fTile = 64;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * fTile;
      const y = row * fTile;
      const isLight = (row + col) % 2 === 0;
      const v = (frand() - 0.5) * 14;
      if (isLight) {
        fctx.fillStyle = `rgb(${84 + v}, ${83 + v}, ${74 + v})`;
      } else {
        fctx.fillStyle = `rgb(${39 + v * 0.7}, ${45 + v * 0.7}, ${43 + v * 0.7})`;
      }
      fctx.fillRect(x, y, fTile, fTile);

      // Subtle marble vein / dirt streak
      for (let k = 0; k < 4; k++) {
        fctx.fillStyle = isLight ? 'rgba(30,30,25,0.08)' : 'rgba(95,105,98,0.06)';
        fctx.fillRect(x + frand() * fTile, y + frand() * fTile, 8 + frand() * 18, 2 + frand() * 6);
      }

      // Cracked corner occasionally
      if (frand() < 0.14) {
        fctx.strokeStyle = 'rgba(12,14,12,0.65)';
        fctx.lineWidth = 1.2;
        fctx.beginPath();
        fctx.moveTo(x + frand() * fTile, y);
        fctx.lineTo(x + fTile * 0.5 + (frand() - 0.5) * 20, y + fTile * 0.5);
        fctx.lineTo(x + frand() * fTile, y + fTile);
        fctx.stroke();
      }

      // Grout
      fctx.strokeStyle = '#181a18';
      fctx.lineWidth = 2.5;
      fctx.strokeRect(x, y, fTile, fTile);

      fbctx.fillStyle = '#a8a8a8';
      fbctx.fillRect(x + 2, y + 2, fTile - 4, fTile - 4);
      fbctx.strokeStyle = '#2e2e2e';
      fbctx.lineWidth = 3;
      fbctx.strokeRect(x, y, fTile, fTile);

      // Damp patches give wet specular highlight under flashlight!
      const roughVal = Math.floor(85 + frand() * 115);
      frctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      frctx.fillRect(x, y, fTile, fTile);
    }
  }

  // Grime puddles & tire scuffs
  for (let i = 0; i < 24; i++) {
    const px = frand() * 512;
    const py = frand() * 512;
    const pr = 18 + frand() * 64;
    const pg = fctx.createRadialGradient(px, py, 2, px, py, pr);
    pg.addColorStop(0, `rgba(18, 17, 14, ${0.14 + frand() * 0.24})`);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = pg;
    fctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

    // Wet sheen on some puddles
    if (frand() < 0.35) {
      const rg = frctx.createRadialGradient(px, py, 2, px, py, pr * 0.8);
      rg.addColorStop(0, 'rgba(35,35,35,0.85)');
      rg.addColorStop(1, 'rgba(150,150,150,0)');
      frctx.fillStyle = rg;
      frctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
  }

  const floorMap = track(configureTexture(fc, 1, 1, true));
  const floorBump = track(configureTexture(fb, 1, 1, false));
  const floorRough = track(configureTexture(fr, 1, 1, false));

  // 3. WATER-STAINED ACOUSTIC CEILING
  const [cc, cctx] = makeCanvas(512, 512);
  const [cb, cbctx] = makeCanvas(512, 512);
  const crand = mulberry32(7731);

  cctx.fillStyle = '#333630';
  cctx.fillRect(0, 0, 512, 512);
  cbctx.fillStyle = '#909090';
  cbctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      const s = (crand() - 0.5) * 10;
      const missingPanel = crand() < 0.08;
      if (missingPanel) {
        cctx.fillStyle = '#111312';
        cctx.fillRect(x + 4, y + 4, 120, 120);
        // Dark pipe visible inside
        cctx.fillStyle = '#242926';
        cctx.fillRect(x + 4, y + 46, 120, 14);
        cbctx.fillStyle = '#202020';
        cbctx.fillRect(x + 4, y + 4, 120, 120);
      } else {
        cctx.fillStyle = `rgb(${54 + s}, ${56 + s}, ${49 + s})`;
        cctx.fillRect(x + 4, y + 4, 120, 120);
        // Acoustic pinholes
        cctx.fillStyle = 'rgba(14,16,14,0.28)';
        for (let p = 0; p < 60; p++) {
          cctx.fillRect(x + 8 + crand() * 112, y + 8 + crand() * 112, 2, 2);
        }
        // Water damage ring
        if (crand() < 0.45) {
          const rx = x + 30 + crand() * 68;
          const ry = y + 30 + crand() * 68;
          const rr = 18 + crand() * 38;
          const wg = cctx.createRadialGradient(rx, ry, rr * 0.2, rx, ry, rr);
          wg.addColorStop(0, 'rgba(34, 28, 18, 0.25)');
          wg.addColorStop(0.8, 'rgba(46, 36, 22, 0.42)');
          wg.addColorStop(1, 'rgba(0,0,0,0)');
          cctx.fillStyle = wg;
          cctx.fillRect(x + 4, y + 4, 120, 120);
        }
      }
      // Grid rail
      cctx.strokeStyle = '#1d201d';
      cctx.lineWidth = 6;
      cctx.strokeRect(x, y, 128, 128);
      cbctx.strokeStyle = '#d0d0d0';
      cbctx.lineWidth = 5;
      cbctx.strokeRect(x, y, 128, 128);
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

  // 15a. Basement Wall (512x512)
  const [bwc, bwctx] = makeCanvas(512, 512);
  const [bwb, bwbctx] = makeCanvas(512, 512);
  const [bwr, bwrctx] = makeCanvas(512, 512);

  const bwGrad = bwctx.createLinearGradient(0, 0, 0, 512);
  bwGrad.addColorStop(0, '#2a2e2c');
  bwGrad.addColorStop(0.45, '#3b403c');
  bwGrad.addColorStop(0.82, '#2d322d');
  bwGrad.addColorStop(1, '#1b1f1c');
  bwctx.fillStyle = bwGrad;
  bwctx.fillRect(0, 0, 512, 512);

  bwbctx.fillStyle = '#808080';
  bwbctx.fillRect(0, 0, 512, 512);
  bwrctx.fillStyle = '#dcdcdc';
  bwrctx.fillRect(0, 0, 512, 512);

  // Concrete formwork panel joints & tie-rod holes
  bwctx.strokeStyle = 'rgba(14, 16, 15, 0.55)';
  bwctx.lineWidth = 3;
  bwbctx.strokeStyle = '#303030';
  bwbctx.lineWidth = 4;
  for (let y = 128; y < 512; y += 128) {
    bwctx.beginPath(); bwctx.moveTo(0, y); bwctx.lineTo(512, y); bwctx.stroke();
    bwbctx.beginPath(); bwbctx.moveTo(0, y); bwbctx.lineTo(512, y); bwbctx.stroke();
  }
  for (let x = 256; x < 512; x += 256) {
    bwctx.beginPath(); bwctx.moveTo(x, 0); bwctx.lineTo(x, 512); bwctx.stroke();
    bwbctx.beginPath(); bwbctx.moveTo(x, 0); bwbctx.lineTo(x, 512); bwbctx.stroke();
  }

  // Concrete aggregate grain + damp moss & rust blotches
  for (let i = 0; i < 110; i++) {
    const x = bsmRand() * 512;
    const y = bsmRand() * 512;
    const r = 10 + bsmRand() * 54;
    const g = bwctx.createRadialGradient(x, y, 2, x, y, r);
    const kind = bsmRand();
    if (kind < 0.45) {
      g.addColorStop(0, `rgba(18, 28, 20, ${0.18 + bsmRand() * 0.25})`); // dark moss/damp
    } else if (kind < 0.75) {
      g.addColorStop(0, `rgba(74, 46, 26, ${0.12 + bsmRand() * 0.18})`); // rust stain
    } else {
      g.addColorStop(0, `rgba(82, 86, 80, ${0.08 + bsmRand() * 0.12})`); // pale concrete
    }
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bwctx.fillStyle = g;
    bwctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Vertical water seepage streaks from ceiling pipes (wet glossy roughness!)
  for (let i = 0; i < 28; i++) {
    const sx = bsmRand() * 512;
    const sw = 4 + bsmRand() * 14;
    const sh = 140 + bsmRand() * 340;
    const sg = bwctx.createLinearGradient(sx, 0, sx, sh);
    sg.addColorStop(0, 'rgba(12, 16, 14, 0.52)');
    sg.addColorStop(1, 'rgba(12, 16, 14, 0)');
    bwctx.fillStyle = sg;
    bwctx.fillRect(sx, 0, sw, sh);
    bwrctx.fillStyle = 'rgba(70, 70, 70, 0.55)';
    bwrctx.fillRect(sx, 0, sw, sh * 0.85);
  }

  // Faded industrial yellow-black hazard stripe near bottom (y = 432..468)
  bwctx.save();
  bwctx.beginPath();
  bwctx.rect(0, 434, 512, 34);
  bwctx.clip();
  bwctx.fillStyle = 'rgba(150, 114, 28, 0.62)';
  bwctx.fillRect(0, 434, 512, 34);
  bwctx.fillStyle = 'rgba(18, 20, 18, 0.78)';
  for (let x = -64; x < 576; x += 48) {
    bwctx.beginPath();
    bwctx.moveTo(x, 468);
    bwctx.lineTo(x + 22, 468);
    bwctx.lineTo(x + 42, 434);
    bwctx.lineTo(x + 20, 434);
    bwctx.closePath();
    bwctx.fill();
  }
  bwctx.restore();

  const basementWallMap = track(configureTexture(bwc, 1, 1, true));
  const basementWallBump = track(configureTexture(bwb, 1, 1, false));
  const basementWallRough = track(configureTexture(bwr, 1, 1, false));

  // 15b. Basement Wet Concrete Floor with Drain Grate (512x512)
  const [bfc, bfctx] = makeCanvas(512, 512);
  const [bfb, bfbctx] = makeCanvas(512, 512);
  const [bfr, bfrctx] = makeCanvas(512, 512);

  bfctx.fillStyle = '#2b2f2d';
  bfctx.fillRect(0, 0, 512, 512);
  bfbctx.fillStyle = '#808080';
  bfbctx.fillRect(0, 0, 512, 512);
  bfrctx.fillStyle = '#b0b0b0';
  bfrctx.fillRect(0, 0, 512, 512);

  // Concrete slab expansion seams
  bfctx.strokeStyle = 'rgba(12, 14, 13, 0.75)';
  bfctx.lineWidth = 4;
  bfbctx.strokeStyle = '#242424';
  bfbctx.lineWidth = 5;
  bfctx.strokeRect(2, 2, 508, 508);
  bfbctx.strokeRect(2, 2, 508, 508);
  bfctx.beginPath();
  bfctx.moveTo(256, 0); bfctx.lineTo(256, 512);
  bfctx.moveTo(0, 256); bfctx.lineTo(512, 256);
  bfctx.stroke();

  // Damp glossy patches & grit on floor
  for (let i = 0; i < 90; i++) {
    const x = bsmRand() * 512;
    const y = bsmRand() * 512;
    const r = 14 + bsmRand() * 56;
    const wet = bsmRand() > 0.55;
    const g = bfctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, wet ? 'rgba(14, 22, 22, 0.34)' : 'rgba(62, 65, 60, 0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bfctx.fillStyle = g;
    bfctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (wet) {
      bfrctx.fillStyle = 'rgba(42, 42, 42, 0.5)';
      bfrctx.beginPath();
      bfrctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      bfrctx.fill();
    }
  }

  // Subtle rusted sewer drainage strip in corner of slab
  bfctx.fillStyle = '#181b1a';
  bfctx.fillRect(204, 204, 104, 104);
  bfctx.strokeStyle = '#4c3e2e';
  bfctx.lineWidth = 5;
  bfctx.strokeRect(204, 204, 104, 104);
  for (let gx = 216; gx <= 296; gx += 16) {
    bfctx.fillStyle = '#3a342c';
    bfctx.fillRect(gx, 208, 6, 96);
    bfbctx.fillStyle = '#c0c0c0';
    bfbctx.fillRect(gx, 208, 6, 96);
  }

  const basementFloorMap = track(configureTexture(bfc, 1, 1, true));
  const basementFloorBump = track(configureTexture(bfb, 1, 1, false));
  const basementFloorRough = track(configureTexture(bfr, 1, 1, false));

  // 15c. Basement Dark Industrial Concrete Ceiling (512x512)
  const [bcc, bcctx] = makeCanvas(512, 512);
  const [bcb, bcbctx] = makeCanvas(512, 512);
  bcctx.fillStyle = '#202423';
  bcctx.fillRect(0, 0, 512, 512);
  bcbctx.fillStyle = '#808080';
  bcbctx.fillRect(0, 0, 512, 512);

  // Heavy steel beam ribbing across ceiling
  bcctx.fillStyle = '#151817';
  bcctx.fillRect(0, 0, 512, 28);
  bcctx.fillRect(0, 242, 512, 28);
  bcctx.fillRect(0, 0, 22, 512);
  bcbctx.fillStyle = '#c8c8c8';
  bcbctx.fillRect(0, 0, 512, 28);
  bcbctx.fillRect(0, 242, 512, 28);

  for (let i = 0; i < 45; i++) {
    const x = bsmRand() * 512;
    const y = bsmRand() * 512;
    const r = 16 + bsmRand() * 48;
    const g = bcctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(42, 32, 22, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bcctx.fillStyle = g;
    bcctx.fillRect(x - r, y - r, r * 2, r * 2);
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
