// embraceUniverse.js — a persistent white cosmos born from the embrace.
// It is deliberately independent of the dance/dissolution timeline: once awakened, it keeps evolving.
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
function rng(seed = 91827) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function createEmbraceUniverse(scene, { mobile = false } = {}) {
  const random = rng(), group = new THREE.Group(); group.name = 'embrace-born-universe'; scene.add(group);
  const count = mobile ? 260 : 560, positions = new Float32Array(count * 3), colors = new Float32Array(count * 3), sizes = new Float32Array(count);
  const data = [];
  for (let i = 0; i < count; i++) {
    const theta = random() * TAU, z = random() * 2 - 1, radial = Math.sqrt(1 - z * z);
    const dir = new THREE.Vector3(Math.cos(theta) * radial, z, Math.sin(theta) * radial);
    const phase = random(), speed = .12 + random() * .23, spread = .45 + random() * 4.5;
    data.push({ dir, phase, speed, spread, wobble: random() * TAU });
    colors.set([.88 + random() * .12, .93 + random() * .07, 1], i * 3); sizes[i] = .45 + random() * 1.4;
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3)); geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uPixelRatio: { value: 1 } },
    vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uTime,uOpacity,uPixelRatio; varying vec3 vColor; varying float vAlpha; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uPixelRatio*(150.0/max(1.0,-mv.z)); vColor=aColor; vAlpha=uOpacity*(.55+.45*sin(uTime*.7+aSize*9.0)); }`,
    fragmentShader: `varying vec3 vColor; varying float vAlpha; void main(){ float d=length(gl_PointCoord-.5); float a=1.0-smoothstep(.08,.5,d); gl_FragColor=vec4(vColor,a*a*vAlpha); }` });
  const dust = new THREE.Points(geometry, material); dust.frustumCulled = false; dust.renderOrder = 8; group.add(dust);

  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .0035 + i * .001, 5, 112), ringMat);
    ring.rotation.set(.45 + i * .72, i * 1.9, .2 + i * .4); ring.renderOrder = 7; group.add(ring); rings.push(ring);
  }
  const haloMat = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,.42)'); g.addColorStop(.22,'rgba(220,238,255,.18)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new THREE.Sprite(haloMat); halo.scale.set(2.2, 2.2, 1); halo.position.y = .15; halo.renderOrder = 6; group.add(halo);

  let elapsed = 0, lastReunionTime = 0, amount = 0;
  return {
    group,
    update(dt, reunionState, pixelRatio = 1, transformationState = null) {
      const rt = reunionState?.time ?? 0;
      if (rt < lastReunionTime - .5) { elapsed = 0; amount = 0; }
      lastReunionTime = rt; elapsed += Math.min(.05, Math.max(0, dt));
      const hug = smooth((rt - 30.65) / 2.5);
      // The cosmic field stays alive after the hug, including while the typography dissolves.
      const dissolveBoost = transformationState?.started ? .12 : 0;
      amount += (clamp(hug + dissolveBoost) - amount) * (1 - Math.exp(-dt * 1.8));
      const pK = reunionState?.positions?.kritika, pD = reunionState?.positions?.cindrella;
      if (pK && pD) group.position.set((pK.x + pD.x) * .5, 1.02, (pK.z + pD.z) * .5);
      group.visible = amount > .005; material.uniforms.uTime.value = elapsed; material.uniforms.uOpacity.value = amount * .92; material.uniforms.uPixelRatio.value = pixelRatio;
      const a = geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const d = data[i], age = (d.phase + elapsed * d.speed * .075) % 1;
        const radius = .22 + age * d.spread * (1 + .18 * Math.sin(elapsed * .5 + d.wobble));
        const flutter = .045 * Math.sin(elapsed * .8 + d.wobble + age * 8);
        a[i * 3] = d.dir.x * radius + flutter;
        a[i * 3 + 1] = d.dir.y * radius + .08 * Math.sin(elapsed * .65 + d.wobble);
        a[i * 3 + 2] = d.dir.z * radius + flutter * .6;
      }
      geometry.attributes.position.needsUpdate = true;
      rings.forEach((r, i) => {
        const pulse = (elapsed * (.09 + i * .025) + i / 3) % 1;
        const scale = (.55 + pulse * (2.5 + i * .55)) * amount;
        r.scale.setScalar(Math.max(.001, scale)); r.rotation.x += dt * (.08 + i * .025); r.rotation.y += dt * (.11 + i * .02);
        r.material.opacity = amount * (.16 + .12 * (1 - pulse));
      });
      halo.material.opacity = amount * (.3 + .12 * Math.sin(elapsed * .8)); halo.scale.setScalar(2.2 + amount * (.45 + .16 * Math.sin(elapsed * .55)));
    },
    reset() { elapsed = 0; lastReunionTime = 0; amount = 0; group.visible = false; material.uniforms.uOpacity.value = 0; rings.forEach(r => r.material.opacity = 0); halo.material.opacity = 0; },
    dispose() { scene.remove(group); geometry.dispose(); material.dispose(); rings.forEach(r => { r.geometry.dispose(); r.material.dispose(); }); haloMat.map.dispose(); haloMat.dispose(); }
  };
}
