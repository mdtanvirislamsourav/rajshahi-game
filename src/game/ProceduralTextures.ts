import * as THREE from 'three';

export class ProceduralTextures {
  private cache = new Map<string, THREE.CanvasTexture>();
  private maxAniso = 4;

  setMaxAnisotropy(aniso: number) {
    this.maxAniso = Math.max(1, Math.min(8, aniso));
  }

  private finalize(
    key: string,
    canvas: HTMLCanvasElement,
    repeatX = 1,
    repeatY = 1,
    isColor = true
  ): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAniso;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    this.cache.set(key, tex);
    return tex;
  }

  getGrassTexture(repeatX = 28, repeatY = 28): THREE.CanvasTexture {
    const key = `grass_${repeatX}_${repeatY}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#3f6e38';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = Math.random();
      ctx.fillStyle =
        shade > 0.65 ? '#4e8344' : shade > 0.3 ? '#376130' : '#5b8f4d';
      ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 4);
    }
    return this.finalize(key, c, repeatX, repeatY);
  }

  getCampusLawnTexture(): THREE.CanvasTexture {
    const key = 'campus_lawn';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#48823f';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle mowed stripes
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 16);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#559649' : '#3d7035';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
    }
    return this.finalize(key, c, 6, 6);
  }

  getAsphaltTexture(horizontal = false): THREE.CanvasTexture {
    const key = `asphalt_${horizontal ? 'h' : 'v'}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2d3238';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle aggregate grain
    for (let i = 0; i < 2400; i++) {
      const v = 38 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    if (horizontal) {
      // Shoulder lines along top/bottom
      ctx.fillStyle = '#d4d8dc';
      ctx.fillRect(0, 14, 256, 6);
      ctx.fillRect(0, 236, 256, 6);
      // Dashed yellow center divider
      ctx.fillStyle = '#eab308';
      for (let x = 8; x < 256; x += 64) {
        ctx.fillRect(x, 124, 34, 8);
      }
    } else {
      ctx.fillStyle = '#d4d8dc';
      ctx.fillRect(14, 0, 6, 256);
      ctx.fillRect(236, 0, 6, 256);
      ctx.fillStyle = '#eab308';
      for (let y = 8; y < 256; y += 64) {
        ctx.fillRect(124, y, 8, 34);
      }
    }

    const tex = this.finalize(key, c, horizontal ? 12 : 1, horizontal ? 1 : 12);
    return tex;
  }

  getSidewalkTexture(): THREE.CanvasTexture {
    const key = 'sidewalk';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    return this.finalize(key, c, 8, 8);
  }

  getCampusBrickPath(): THREE.CanvasTexture {
    const key = 'brick_path';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#b45a3d';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      const offset = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = -16; x < 128; x += 32) {
        ctx.fillStyle =
          Math.random() > 0.5 ? '#c46848' : Math.random() > 0.4 ? '#aa5237' : '#d27858';
        ctx.fillRect(x + offset + 1, y + 1, 30, 14);
      }
    }
    return this.finalize(key, c, 4, 4);
  }

  getTerracottaBrick(): THREE.CanvasTexture {
    const key = 'terracotta';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#7e2a21';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      const offset = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = -16; x < 256; x += 32) {
        const tone = Math.random();
        ctx.fillStyle = tone > 0.66 ? '#993429' : tone > 0.33 ? '#882e24' : '#73241c';
        ctx.fillRect(x + offset + 1, y + 1, 30, 14);
      }
    }
    return this.finalize(key, c, 3, 2);
  }

  getSandTexture(): THREE.CanvasTexture {
    const key = 'sand';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#cdb58a';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#d8c39b' : '#bda277';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
    }
    return this.finalize(key, c, 24, 6);
  }

  getWaterTexture(): THREE.CanvasTexture {
    const key = 'water';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1b6d85';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const y = Math.random() * 256;
      const x = Math.random() * 256;
      const w = 24 + Math.random() * 64;
      ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(120,210,235,0.22)' : 'rgba(12,62,80,0.28)';
      ctx.fillRect(x, y, w, 2 + Math.random() * 3);
    }
    return this.finalize(key, c, 14, 8);
  }

  getSignTexture(
    title: string,
    subtitle: string,
    bgColor = '#0f3d28',
    textColor = '#fef3c7',
    accentColor = '#f59e0b'
  ): THREE.CanvasTexture {
    const key = `sign_${title}_${subtitle}_${bgColor}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);

    // Inner decorative border
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 140);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = textColor;
    ctx.font = 'bold 42px "Hind Siliguri", "DM Sans", sans-serif';
    ctx.fillText(title, 256, subtitle ? 64 : 82);

    if (subtitle) {
      ctx.fillStyle = accentColor;
      ctx.font = '600 24px "DM Sans", sans-serif';
      ctx.fillText(subtitle, 256, 114);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = this.maxAniso;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.cache.set(key, tex);
    return tex;
  }

  getBuildingFacadeTexture(
    wallColor: string,
    windowColor: string,
    cols = 6,
    rows = 3
  ): THREE.CanvasTexture {
    const key = `facade_${wallColor}_${windowColor}_${cols}_${rows}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 256, 256);

    // Floor ledges
    const cellW = 256 / cols;
    const cellH = 256 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, r * cellH, 256, 4);
      for (let col = 0; col < cols; col++) {
        const wx = col * cellW + cellW * 0.22;
        const wy = r * cellH + cellH * 0.22;
        const ww = cellW * 0.56;
        const wh = cellH * 0.52;
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        ctx.fillStyle = windowColor;
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle window glare
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(wx, wy, ww * 0.4, wh);
      }
    }
    return this.finalize(key, c, 1, 1);
  }

  getRickshawHoodTexture(): THREE.CanvasTexture {
    const key = 'rickshaw_hood';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#e11d48');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(1, '#10b981');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Folk art inspired floral diamonds
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 6;
    for (let x = 32; x < 256; x += 64) {
      for (let y = 32; y < 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y - 18);
        ctx.lineTo(x + 18, y);
        ctx.lineTo(x, y + 18);
        ctx.lineTo(x - 18, y);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return this.finalize(key, c, 1, 1);
  }

  getCodeScreenTexture(): THREE.CanvasTexture {
    const key = 'code_screen';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 22);
    const colors = ['#38bdf8', '#4ade80', '#facc15', '#f472b6', '#94a3b8'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(16 + (i % 3) * 14, 34 + i * 14, 60 + Math.random() * 120, 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.cache.set(key, tex);
    return tex;
  }

  dispose() {
    this.cache.forEach((t) => t.dispose());
    this.cache.clear();
  }
}
