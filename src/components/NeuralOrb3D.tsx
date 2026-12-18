import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface NeuralOrb3DProps {
  size?: 'sm' | 'md' | 'lg' | 'hero';
  active?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<NeuralOrb3DProps['size']>, string> = {
  sm: 'w-28 h-28',
  md: 'w-44 h-44 md:w-52 md:h-52',
  lg: 'w-56 h-56 md:w-72 md:h-72',
  hero: 'w-60 h-60 sm:w-80 sm:h-80 lg:w-96 lg:h-96',
};

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function NeuralOrb3D({ size = 'md', active = false, className = '' }: NeuralOrb3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 120);
    const height = Math.max(container.clientHeight, 120);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 5.05);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Procedural studio reflection map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Three-point dramatic dark-studio lighting rig
    const hemiLight = new THREE.HemisphereLight('#38bdf8', '#1e1b4b', 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#c4b5fd', 1.45);
    keyLight.position.set(4.2, 4.8, 3.8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#00f0ff', 2.8, 16);
    rimLight.position.set(-4.0, -1.6, 3.2);
    scene.add(rimLight);

    const violetBackLight = new THREE.PointLight('#9333ea', 3.2, 16);
    violetBackLight.position.set(3.4, 2.0, -3.2);
    scene.add(violetBackLight);

    // Composite multi-part Neural Orb group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Deep obsidian-violet metallic core
    const coreGeo = new THREE.IcosahedronGeometry(0.92, 4);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: '#1e1040',
      emissive: '#6d28d9',
      emissiveIntensity: 0.58,
      metalness: 0.86,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.9,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // 2. Inner crystalline cyan core pulse
    const innerGeo = new THREE.OctahedronGeometry(0.54, 1);
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#0891b2',
      emissive: '#00f0ff',
      emissiveIntensity: 0.95,
      metalness: 0.45,
      roughness: 0.18,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    rootGroup.add(innerMesh);

    // 3. Faceted geodesic synaptic lattice
    const latticeGeo = new THREE.IcosahedronGeometry(1.16, 2);
    const latticeMat = new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const latticeMesh = new THREE.Mesh(latticeGeo, latticeMat);
    rootGroup.add(latticeMesh);

    // 4. Outer dark-tinted glass containment shell
    const shellGeo = new THREE.SphereGeometry(1.27, 36, 36);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: '#6d28d9',
      metalness: 0.12,
      roughness: 0.08,
      transparent: true,
      opacity: isSoftwareGl ? 0.11 : 0.14,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.renderOrder = 3;
    rootGroup.add(shellMesh);

    // 5. Primary machined titanium gyroscope ring + glowing cyan track
    const ring1Group = new THREE.Group();
    const ring1Geo = new THREE.TorusGeometry(1.56, 0.032, 16, 96);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#0e7490',
      emissiveIntensity: 0.35,
      metalness: 0.95,
      roughness: 0.22,
    });
    const ring1Mesh = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1Group.add(ring1Mesh);

    const ring1AccentGeo = new THREE.TorusGeometry(1.56, 0.01, 10, 96);
    const ring1AccentMat = new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      transparent: true,
      opacity: 0.85,
    });
    const ring1Accent = new THREE.Mesh(ring1AccentGeo, ring1AccentMat);
    ring1Accent.position.z = 0.028;
    ring1Group.add(ring1Accent);

    // Crisp micro-nodes locked directly onto the primary gyroscope ring
    const nodeCount = 24;
    const nodeGeo = new THREE.SphereGeometry(0.022, 8, 8);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: '#00f0ff',
      emissive: '#00f0ff',
      emissiveIntensity: 1.15,
      metalness: 0.4,
      roughness: 0.2,
    });
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(angle) * 1.56, Math.sin(angle) * 1.56, 0.032);
      const s = i % 6 === 0 ? 1.45 : 0.72;
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      nodesMesh.setMatrixAt(i, _dummy.matrix);
      _color.set(i % 6 === 0 ? '#a855f7' : '#00f0ff');
      nodesMesh.setColorAt(i, _color);
    }
    nodesMesh.instanceMatrix.needsUpdate = true;
    if (nodesMesh.instanceColor) nodesMesh.instanceColor.needsUpdate = true;
    nodesMesh.computeBoundingSphere();
    ring1Group.add(nodesMesh);

    ring1Group.rotation.set(Math.PI / 3.0, 0.24, 0);
    rootGroup.add(ring1Group);

    // 6. Secondary violet counter-rotating orbital ring
    const ring2Group = new THREE.Group();
    const ring2Geo = new THREE.TorusGeometry(1.76, 0.02, 14, 96);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: '#3b0764',
      emissive: '#a855f7',
      emissiveIntensity: 0.72,
      metalness: 0.85,
      roughness: 0.25,
    });
    const ring2Mesh = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2Group.add(ring2Mesh);
    ring2Group.rotation.set(-Math.PI / 3.3, -0.35, 0.16);
    rootGroup.add(ring2Group);

    // 7. Subtle distant starfield halo
    const particleCount = 48;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.96 + (i % 4) * 0.16;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      _color.set(i % 3 === 0 ? '#00f0ff' : '#a855f7');
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.032,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    rootGroup.add(dustPoints);

    // 9. Pointer subtle parallax target (smoothed via damp)
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = Math.max(container.clientWidth, 120);
      const h = Math.max(container.clientHeight, 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 90);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 100);
      }
    }

    const renderFrame = (dt: number) => {
      elapsed += dt;
      const speed = prefersReducedMotion ? 0 : activeRef.current ? 1.55 : 0.8;

      coreMesh.rotation.y += dt * 0.36 * speed;
      innerMesh.rotation.x -= dt * 0.52 * speed;
      innerMesh.rotation.y += dt * 0.45 * speed;
      latticeMesh.rotation.y -= dt * 0.24 * speed;
      latticeMesh.rotation.x += dt * 0.14 * speed;
      ring1Group.rotation.z += dt * 0.44 * speed;
      ring2Group.rotation.z -= dt * 0.34 * speed;
      dustPoints.rotation.y -= dt * 0.1 * speed;

      const breath = prefersReducedMotion ? 1 : 1 + Math.sin(elapsed * 2.1) * (activeRef.current ? 0.035 : 0.02);
      coreMesh.scale.setScalar(breath);
      coreMat.emissiveIntensity = activeRef.current ? 0.72 : 0.52;

      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, pointerX, 3.2, dt || 0.016);
      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, pointerY, 3.2, dt || 0.016);
      rootGroup.position.y = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.08;

      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      renderFrame(dt);
      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      latticeGeo.dispose();
      latticeMat.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring1AccentGeo.dispose();
      ring1AccentMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      envTarget.texture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`relative ${SIZE_CLASS[size]} flex items-center justify-center select-none ${className}`}
      data-testid="neural-orb-canvas"
      data-orb-state={active ? 'active' : 'idle'}
    >
      <div
        className="pointer-events-none absolute inset-4 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(180,77,255,0.28) 0%, rgba(0,240,255,0.12) 45%, transparent 72%)',
        }}
      />
      <div ref={containerRef} className="w-full h-full relative z-10" aria-label="Animated 3D Neural Orb" />
    </div>
  );
}
