import * as THREE from 'three';

export interface GearSpec {
  teeth: number;
  pitchRadius: number;
  thickness: number;
  spokes?: number;
  hubRadius?: number;
  rimWidth?: number;
  boreRadius?: number;
}

export function createSpokedGearGeometry(spec: GearSpec): THREE.ExtrudeGeometry {
  const {
    teeth,
    pitchRadius,
    thickness,
    spokes = 5,
    hubRadius = pitchRadius * 0.24,
    rimWidth = pitchRadius * 0.14,
    boreRadius = pitchRadius * 0.08,
  } = spec;

  const moduleSize = (pitchRadius * 2) / teeth;
  const addendum = moduleSize * 0.85;
  const dedendum = moduleSize * 1.05;
  const outerR = pitchRadius + addendum;
  const rootR = Math.max(pitchRadius - dedendum, hubRadius + rimWidth + 0.05);

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const base = i * step;
    const a0 = base;
    const a1 = base + step * 0.18;
    const a2 = base + step * 0.34;
    const a3 = base + step * 0.54;
    const a4 = base + step * 0.7;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const innerRimR = rootR - rimWidth;
  if (spokes > 0 && innerRimR > hubRadius + 0.08) {
    const sectorAngle = (Math.PI * 2) / spokes;
    const spokePad = Math.min(0.18, sectorAngle * 0.19);
    const segments = 8;

    for (let s = 0; s < spokes; s++) {
      const start = s * sectorAngle + spokePad;
      const end = (s + 1) * sectorAngle - spokePad;
      if (end <= start + 0.06) continue;

      const hole = new THREE.Path();
      for (let k = 0; k <= segments; k++) {
        const t = start + ((end - start) * k) / segments;
        const x = Math.cos(t) * innerRimR;
        const y = Math.sin(t) * innerRimR;
        if (k === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      for (let k = segments; k >= 0; k--) {
        const t = start + ((end - start) * k) / segments;
        hole.lineTo(Math.cos(t) * hubRadius, Math.sin(t) * hubRadius);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  if (boreRadius > 0.01) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.014, thickness * 0.25),
    bevelSize: Math.min(0.01, moduleSize * 0.25),
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

export function createEscapeWheelGeometry(
  teeth: number,
  outerR: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const rootR = outerR * 0.68;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const x0 = Math.cos(a) * rootR;
    const y0 = Math.sin(a) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);

    // Swept Swiss club-tooth silhouette
    const tipLead = a + step * 0.44;
    const tipTrail = a + step * 0.56;
    const undercut = a + step * 0.34;
    shape.lineTo(Math.cos(tipLead) * outerR, Math.sin(tipLead) * outerR);
    shape.lineTo(Math.cos(tipTrail) * (outerR * 0.96), Math.sin(tipTrail) * (outerR * 0.96));
    shape.lineTo(Math.cos(undercut) * (rootR * 1.03), Math.sin(undercut) * (rootR * 1.03));
  }
  shape.closePath();

  const innerR = rootR * 0.84;
  const hubR = outerR * 0.22;
  const spokes = 3;
  const sector = (Math.PI * 2) / spokes;
  for (let s = 0; s < spokes; s++) {
    const aStart = s * sector + 0.16;
    const aEnd = (s + 1) * sector - 0.16;
    const hole = new THREE.Path();
    for (let k = 0; k <= 8; k++) {
      const t = aStart + ((aEnd - aStart) * k) / 8;
      const x = Math.cos(t) * innerR;
      const y = Math.sin(t) * innerR;
      if (k === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
    for (let k = 8; k >= 0; k--) {
      const t = aStart + ((aEnd - aStart) * k) / 8;
      hole.lineTo(Math.cos(t) * hubR, Math.sin(t) * hubR);
    }
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createOpenworkedMainplateGeometry(
  outerRadius: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);

  // 6 o'clock flying tourbillon aperture
  const tourbillonHole = new THREE.Path();
  tourbillonHole.absarc(0, -0.92, 0.88, 0, Math.PI * 2, true);
  shape.holes.push(tourbillonHole);

  // Upper-left twin barrel skeleton cutout
  const barrelHole = new THREE.Path();
  barrelHole.absarc(-0.82, 0.82, 0.62, 0, Math.PI * 2, true);
  shape.holes.push(barrelHole);

  // Upper-right gear train architectural aperture
  const trainHole = new THREE.Path();
  trainHole.absarc(0.95, 0.56, 0.5, 0, Math.PI * 2, true);
  shape.holes.push(trainHole);

  // Center jewel bore
  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0.16, 0.22, 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 64,
  });
  geo.center();
  return geo;
}

export function createTourbillonCageGeometry(
  radius: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);

  const innerR = radius * 0.86;
  const hubR = radius * 0.2;
  const arms = 3;
  const sector = (Math.PI * 2) / arms;

  for (let i = 0; i < arms; i++) {
    const start = i * sector + 0.14;
    const end = (i + 1) * sector - 0.14;
    const hole = new THREE.Path();
    for (let k = 0; k <= 12; k++) {
      const t = start + ((end - start) * k) / 12;
      const x = Math.cos(t) * innerR;
      const y = Math.sin(t) * innerR;
      if (k === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
    for (let k = 12; k >= 0; k--) {
      const t = start + ((end - start) * k) / 12;
      hole.lineTo(Math.cos(t) * hubR, Math.sin(t) * hubR);
    }
    hole.closePath();
    shape.holes.push(hole);
  }

  const centerBore = new THREE.Path();
  centerBore.absarc(0, 0, radius * 0.09, 0, Math.PI * 2, true);
  shape.holes.push(centerBore);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 40,
  });
  geo.center();
  return geo;
}

export function createArchimedeanHairspringGeometry(
  turns: number,
  innerR: number,
  outerR: number,
  tubeRadius: number
): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const totalSteps = turns * 42;
  for (let i = 0; i <= totalSteps; i++) {
    const u = i / totalSteps;
    const angle = u * turns * Math.PI * 2;
    const r = innerR + (outerR - innerR) * u;
    points.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, totalSteps, tubeRadius, 6, false);
}

export function createDauphineHandGeometry(
  length: number,
  baseHalfWidth: number,
  tailLength: number,
  ridgeHeight: number
): THREE.BufferGeometry {
  // Faceted diamond prism so left and right halves reflect contrasting studio light
  const vertices = new Float32Array([
    0, length, 0,
    -baseHalfWidth, 0, 0,
    0, 0, ridgeHeight,

    0, length, 0,
    0, 0, ridgeHeight,
    baseHalfWidth, 0, 0,

    0, -tailLength, 0,
    0, 0, ridgeHeight,
    -baseHalfWidth, 0, 0,

    0, -tailLength, 0,
    baseHalfWidth, 0, 0,
    0, 0, ridgeHeight,

    0, length, 0,
    baseHalfWidth, 0, 0,
    -baseHalfWidth, 0, 0,

    0, -tailLength, 0,
    -baseHalfWidth, 0, 0,
    baseHalfWidth, 0, 0,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createUpperBridgeGeometry(thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.86, 0.28);
  shape.quadraticCurveTo(-1.02, 0.56, 0.0, 0.42);
  shape.quadraticCurveTo(1.02, 0.28, 1.86, 0.58);
  shape.lineTo(1.94, 0.3);
  shape.quadraticCurveTo(1.02, -0.02, 0.0, 0.02);
  shape.quadraticCurveTo(-1.02, 0.06, -1.94, -0.06);
  shape.closePath();

  const centerBore = new THREE.Path();
  centerBore.absarc(0, 0.21, 0.14, 0, Math.PI * 2, true);
  shape.holes.push(centerBore);

  // Sculptural skeletonized weight-reduction windows along both bridge wings
  const leftWindow = new THREE.Path();
  leftWindow.moveTo(-1.42, 0.22);
  leftWindow.lineTo(-0.46, 0.28);
  leftWindow.lineTo(-0.48, 0.12);
  leftWindow.lineTo(-1.44, 0.08);
  leftWindow.closePath();
  shape.holes.push(leftWindow);

  const rightWindow = new THREE.Path();
  rightWindow.moveTo(0.46, 0.28);
  rightWindow.lineTo(1.42, 0.38);
  rightWindow.lineTo(1.44, 0.22);
  rightWindow.lineTo(0.48, 0.12);
  rightWindow.closePath();
  shape.holes.push(rightWindow);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 36,
  });
  geo.center();
  return geo;
}

export function createWatchLugGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, 0);
  shape.lineTo(0.22, 0);
  shape.lineTo(0.14, 0.66);
  shape.quadraticCurveTo(0, 0.74, -0.14, 0.66);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

