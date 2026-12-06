import * as THREE from 'three';

export function createCotesDeGeneveTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const stripes = 14;
  const stripeW = size / stripes;

  for (let i = 0; i < stripes; i++) {
    const x0 = i * stripeW;
    const grad = ctx.createLinearGradient(x0, 0, x0 + stripeW, 0);
    grad.addColorStop(0, '#4f4f54');
    grad.addColorStop(0.14, '#dcdce0');
    grad.addColorStop(0.5, '#9c9ca4');
    grad.addColorStop(0.88, '#e2e2e8');
    grad.addColorStop(1, '#3e3e44');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, stripeW, size);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let y = -size; y < size * 2; y += 5) {
      ctx.beginPath();
      ctx.arc(x0 + stripeW * 0.5, y, stripeW * 0.85, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.6, 1.6);
  texture.needsUpdate = true;
  return texture;
}

export function createPerlageTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#36363c';
  ctx.fillRect(0, 0, size, size);

  const step = 28;
  for (let y = 0; y <= size + step; y += step * 0.72) {
    const rowOffset = Math.round(y / step) % 2 === 0 ? 0 : step * 0.5;
    for (let x = -step; x <= size + step; x += step) {
      const cx = x + rowOffset;
      const g = ctx.createRadialGradient(cx, y, 1, cx, y, step * 0.52);
      g.addColorStop(0, 'rgba(220, 220, 230, 0.42)');
      g.addColorStop(0.45, 'rgba(130, 130, 140, 0.18)');
      g.addColorStop(0.85, 'rgba(240, 240, 248, 0.28)');
      g.addColorStop(1, 'rgba(30, 30, 36, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, y, step * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1.5);
  texture.needsUpdate = true;
  return texture;
}

export function createRadialSunburstTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.fillStyle = '#a4a4aa';
  ctx.fillRect(0, 0, size, size);

  for (let r = 6; r < half; r += 2) {
    const shade = 148 + Math.round(Math.sin(r * 0.75) * 44 + Math.cos(r * 1.8) * 18);
    ctx.strokeStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createHorologyEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x3a3a42);

  // Calibrated luxury macro softbox tent so flat plates & bevels reflect studio light cleanly
  const softboxConfigs: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number, number];
    color: number;
    intensity: number;
  }> = [
    { pos: [0, 7, 8], rot: [-0.45, 0, 0], scale: [16, 6, 1], color: 0xfffcf5, intensity: 4.5 },
    { pos: [-7, 4, 7], rot: [0, 0.75, 0], scale: [8, 12, 1], color: 0xf4eee4, intensity: 3.1 },
    { pos: [8, -2, 7], rot: [0, -0.78, 0], scale: [7, 11, 1], color: 0xffe9c7, intensity: 2.8 },
    { pos: [0, -7, 6], rot: [0.65, 0, 0], scale: [14, 5, 1], color: 0xd0d6e0, intensity: 2.2 },
    { pos: [0, 0, 10], rot: [0, Math.PI, 0], scale: [10, 4, 1], color: 0xf7f5f0, intensity: 2.4 },
    { pos: [0, 0, -9], rot: [0, 0, 0], scale: [18, 18, 1], color: 0x52525c, intensity: 1.4 },
  ];

  const boxGeo = new THREE.PlaneGeometry(1, 1);
  const tempMaterials: THREE.Material[] = [];

  for (const cfg of softboxConfigs) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cfg.color).multiplyScalar(cfg.intensity),
      side: THREE.DoubleSide,
    });
    tempMaterials.push(mat);
    const panel = new THREE.Mesh(boxGeo, mat);
    panel.position.set(...cfg.pos);
    panel.rotation.set(...cfg.rot);
    panel.scale.set(...cfg.scale);
    envScene.add(panel);
  }

  const rt = pmrem.fromScene(envScene, 0.03);
  boxGeo.dispose();
  for (const m of tempMaterials) m.dispose();
  pmrem.dispose();

  return rt.texture;
}
