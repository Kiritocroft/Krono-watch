import * as THREE from 'three';

export interface XRayUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  u_time: THREE.IUniform<number>;
  u_accent: THREE.IUniform<THREE.Color>;
  u_edgeColor: THREE.IUniform<THREE.Color>;
  u_accentWeight: THREE.IUniform<number>;
  u_opacity: THREE.IUniform<number>;
}

export function createXRayShaderMaterial(options: {
  accentWeight?: number;
  edgeHex?: number;
  accentHex?: number;
  opacity?: number;
}): THREE.ShaderMaterial {
  const uniforms: XRayUniforms = {
    u_time: { value: 0 },
    u_accent: { value: new THREE.Color(options.accentHex ?? 0xf59e0b) },
    u_edgeColor: { value: new THREE.Color(options.edgeHex ?? 0xe8e4dc) },
    u_accentWeight: { value: options.accentWeight ?? 0.12 },
    u_opacity: { value: options.opacity ?? 0.92 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        vec4 mvPosition = viewMatrix * worldPosition;
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      precision highp float;

      uniform float u_time;
      uniform vec3 u_accent;
      uniform vec3 u_edgeColor;
      uniform float u_accentWeight;
      uniform float u_opacity;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.15);

        float contour = smoothstep(0.92, 0.99, abs(sin(vWorldPos.z * 26.0)));
        float scanWave = smoothstep(0.86, 1.0, cos((vWorldPos.y * 1.4 - u_time * 1.15) * 3.14159));

        vec3 baseTint = mix(u_edgeColor, u_accent, clamp(u_accentWeight + scanWave * 0.45, 0.0, 1.0));
        float energy = 0.09 + fresnel * 0.92 + contour * 0.18 + scanWave * 0.22;
        float alpha = clamp((0.1 + fresnel * 0.78 + contour * 0.14) * u_opacity, 0.0, 0.96);

        gl_FragColor = vec4(baseTint * energy, alpha);
      }
    `,
  });
}

export function createSapphireCrystalMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      u_rimColor: { value: new THREE.Color(0xffffff) },
      u_tint: { value: new THREE.Color(0xcbd5e1) },
      u_intensity: { value: 0.32 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec3 u_rimColor;
      uniform vec3 u_tint;
      uniform float u_intensity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 3.4);
        float sheen = smoothstep(0.65, 0.98, ndotv) * 0.04;
        vec3 col = mix(u_tint, u_rimColor, rim);
        float alpha = clamp((rim * 0.52 + sheen) * u_intensity, 0.0, 0.55);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createReticleBackdropMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      u_time: { value: 0 },
      u_lineColor: { value: new THREE.Color(0x181614) },
      u_accentColor: { value: new THREE.Color(0xa63a17) },
      u_lineAlpha: { value: 0.12 },
      u_explode: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float u_time;
      uniform vec3 u_lineColor;
      uniform vec3 u_accentColor;
      uniform float u_lineAlpha;
      uniform float u_explode;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        float ringOuter = 1.0 - smoothstep(0.0025, 0.006, abs(r - 0.78));
        float ringMid = 1.0 - smoothstep(0.002, 0.005, abs(r - 0.56));
        float ringInner = 1.0 - smoothstep(0.002, 0.005, abs(r - 0.34));

        // 60 radial vernier degree ticks between 0.78 and 0.83
        float tickWave = abs(sin(angle * 30.0));
        float majorWave = abs(sin(angle * 6.0));
        float inTickBand = step(0.78, r) * step(r, 0.825);
        float inMajorBand = step(0.78, r) * step(r, 0.86);
        float minorTicks = smoothstep(0.96, 0.995, tickWave) * inTickBand;
        float majorTicks = smoothstep(0.985, 0.999, majorWave) * inMajorBand;

        float crossX = (1.0 - smoothstep(0.0015, 0.004, abs(p.y))) * step(0.84, abs(p.x)) * step(abs(p.x), 0.95);
        float crossY = (1.0 - smoothstep(0.0015, 0.004, abs(p.x))) * step(0.84, abs(p.y)) * step(abs(p.y), 0.95);

        float activeArc = smoothstep(0.996, 1.0, cos(angle - u_time * 0.4)) * step(0.755, r) * step(r, 0.78);

        float mask = clamp(ringOuter + ringMid * 0.65 + ringInner * 0.5 + minorTicks * 0.8 + majorTicks + crossX + crossY, 0.0, 1.0);
        vec3 col = mix(u_lineColor, u_accentColor, clamp(majorTicks * 0.55 + activeArc + u_explode * ringInner * 0.7, 0.0, 1.0));
        float alpha = clamp((mask * u_lineAlpha) + activeArc * 0.45, 0.0, 0.65);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
