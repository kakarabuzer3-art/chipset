"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Props = {
  /** 0..6 process step index */
  step: number;
  playing: boolean;
  /** 12x12 mask pattern, row-major */
  pattern: boolean[];
};

/**
 * Interactive 3D EUV lithography scanner (educational model, not to scale).
 * Drag to orbit, scroll to zoom. Beam, resist and printed pattern react to the process step.
 */
export default function Machine3D({ step, playing, pattern }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ step, playing, pattern });
  stateRef.current = { step, playing, pattern };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b16);
    scene.fog = new THREE.Fog(0x070b16, 18, 34);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    let azimuth = 0.7;
    let polar = 1.02;
    let radius = 13.5;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("aria-label", "3D EUV lithography machine. Drag to rotate, scroll to zoom.");

    const resize = () => {
      const w = mount.clientWidth || 640;
      const h = mount.clientHeight || 420;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    scene.add(new THREE.AmbientLight(0x8fb4ff, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(6, 10, 4);
    scene.add(key);
    const rim = new THREE.PointLight(0x38e1ff, 30, 30);
    rim.position.set(-7, 5, -4);
    scene.add(rim);

    const mat = (color: number, roughness = 0.35, metalness = 0.75) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });

    const root = new THREE.Group();
    scene.add(root);

    // Floor grid
    const grid = new THREE.GridHelper(24, 24, 0x1d3a5f, 0x12233d);
    grid.position.y = -2.05;
    root.add(grid);

    // Machine base / vacuum chamber frame
    const base = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.5, 5.4), mat(0x16233c, 0.5, 0.6));
    base.position.y = -1.8;
    root.add(base);
    const columnGeo = new THREE.BoxGeometry(0.35, 5.6, 0.35);
    for (const [x, z] of [[-3.5, -2.4], [3.5, -2.4], [-3.5, 2.4], [3.5, 2.4]] as const) {
      const col = new THREE.Mesh(columnGeo, mat(0x24365a, 0.4, 0.8));
      col.position.set(x, 0.9, z);
      root.add(col);
    }
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 5.4), mat(0x16233c, 0.5, 0.6));
    topFrame.position.y = 3.85;
    root.add(topFrame);

    // Wafer stage + chuck
    const stage = new THREE.Group();
    stage.position.y = -1.35;
    root.add(stage);
    const chuck = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.35, 64), mat(0x2b3f66, 0.3, 0.9));
    stage.add(chuck);

    // Silicon wafer
    const wafer = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 0.09, 96),
      new THREE.MeshStandardMaterial({ color: 0x9db8d9, roughness: 0.18, metalness: 0.95 })
    );
    wafer.position.y = 0.23;
    stage.add(wafer);
    // Wafer notch
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.3), mat(0x070b16, 0.8, 0.2));
    notch.position.set(0, 0.24, 2.28);
    stage.add(notch);

    // Deposited film (visible from step 0)
    const film = new THREE.Mesh(
      new THREE.CylinderGeometry(2.28, 2.28, 0.035, 96),
      new THREE.MeshStandardMaterial({ color: 0xf2b544, roughness: 0.25, metalness: 0.9, transparent: true, opacity: 0.9 })
    );
    film.position.y = 0.295;
    stage.add(film);

    // Photoresist (steps 1..5, removed at strip)
    const resist = new THREE.Mesh(
      new THREE.CylinderGeometry(2.28, 2.28, 0.05, 96),
      new THREE.MeshStandardMaterial({ color: 0x7c4dff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.55 })
    );
    resist.position.y = 0.34;
    stage.add(resist);

    // Printed pattern cells on the wafer (from Mask Lab pattern)
    const cellGeo = new THREE.BoxGeometry(0.3, 0.045, 0.3);
    const cellMat = new THREE.MeshStandardMaterial({ color: 0x38e1ff, roughness: 0.2, metalness: 0.4, emissive: 0x0a4d5c });
    const cells: THREE.Mesh[] = [];
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 12; c++) {
        const x = (c - 5.5) * 0.34;
        const z = (r - 5.5) * 0.34;
        if (Math.hypot(x, z) > 2.05) continue;
        const cell = new THREE.Mesh(cellGeo, cellMat);
        cell.position.set(x, 0.39, z);
        cell.userData.index = r * 12 + c;
        stage.add(cell);
        cells.push(cell);
      }
    }

    // Reticle / mask above wafer
    const maskGroup = new THREE.Group();
    maskGroup.position.y = 2.15;
    root.add(maskGroup);
    const maskFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 3.4), mat(0x33477a, 0.3, 0.9));
    maskGroup.add(maskFrame);
    const maskGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.05, 2.9),
      new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2 })
    );
    maskGlass.position.y = -0.05;
    maskGroup.add(maskGlass);
    const maskCells: THREE.Mesh[] = [];
    const maskCellGeo = new THREE.BoxGeometry(0.19, 0.03, 0.19);
    const maskCellMat = new THREE.MeshStandardMaterial({ color: 0x101828, roughness: 0.4, metalness: 0.6 });
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 12; c++) {
        const cell = new THREE.Mesh(maskCellGeo, maskCellMat);
        cell.position.set((c - 5.5) * 0.22, -0.09, (r - 5.5) * 0.22);
        cell.userData.index = r * 12 + c;
        maskGroup.add(cell);
        maskCells.push(cell);
      }
    }

    // Projection optics barrel between mask and wafer
    const optics = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 1.15, 48, 1, true), mat(0x3d5a8f, 0.25, 0.95));
    optics.position.y = 1.15;
    root.add(optics);
    const mirror = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.08, 48),
      new THREE.MeshStandardMaterial({ color: 0xd8f4ff, roughness: 0.05, metalness: 1 })
    );
    mirror.position.y = 0.72;
    root.add(mirror);

    // EUV source: tin plasma vessel (left top)
    const sourceGroup = new THREE.Group();
    sourceGroup.position.set(-4.6, 3.1, 0);
    root.add(sourceGroup);
    const vessel = new THREE.Mesh(new THREE.SphereGeometry(0.85, 40, 28), mat(0x2b3f66, 0.3, 0.9));
    sourceGroup.add(vessel);
    const plasma = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0xaef3ff })
    );
    sourceGroup.add(plasma);
    const plasmaLight = new THREE.PointLight(0x66eaff, 0, 18);
    sourceGroup.add(plasmaLight);

    // Collector + illuminator mirrors
    const collector = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.1, 40), mat(0xd8f4ff, 0.08, 1));
    collector.position.set(-3.4, 3.1, 0);
    collector.rotation.z = Math.PI / 2;
    root.add(collector);

    // Beam segments (source -> mask -> wafer), shown during exposure
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x66eaff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    const makeBeam = (from: THREE.Vector3, to: THREE.Vector3, r: number) => {
      const dir = new THREE.Vector3().subVectors(to, from);
      const len = dir.length();
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16, 1, true), beamMat);
      beam.position.copy(from).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      root.add(beam);
      return beam;
    };
    const beams = [
      makeBeam(new THREE.Vector3(-4.2, 3.1, 0), new THREE.Vector3(-0.6, 2.35, 0), 0.09),
      makeBeam(new THREE.Vector3(-0.6, 2.35, 0), new THREE.Vector3(0, 1.6, 0), 0.13),
      makeBeam(new THREE.Vector3(0, 0.75, 0), new THREE.Vector3(0, -0.85, 0), 0.3),
    ];

    // Plasma particles
    const particleCount = 260;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = Math.random() * 6 - 1.6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: 0x4fc9e8, size: 0.045, transparent: true, opacity: 0.65 })
    );
    root.add(particles);

    // Orbit controls (drag + wheel + pinch-lite)
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; lastY = e.clientY; el.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      azimuth -= (e.clientX - lastX) * 0.008;
      polar = THREE.MathUtils.clamp(polar - (e.clientY - lastY) * 0.006, 0.35, 1.45);
      lastX = e.clientX; lastY = e.clientY;
    };
    const onUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      radius = THREE.MathUtils.clamp(radius + e.deltaY * 0.01, 8, 20);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { step: s, playing: isPlaying, pattern: pat } = stateRef.current;

      if (isPlaying && !dragging) azimuth += 0.0022;
      camera.position.set(
        radius * Math.sin(polar) * Math.sin(azimuth),
        radius * Math.cos(polar),
        radius * Math.sin(polar) * Math.cos(azimuth)
      );
      camera.lookAt(0, 0.7, 0);

      // Step-driven machine state
      film.visible = s >= 0;
      resist.visible = s >= 1 && s <= 5;
      resist.material.opacity = s === 4 ? 0.3 : 0.55;
      const printed = s >= 3;
      for (const cell of cells) {
        cell.visible = printed && Boolean(pat[cell.userData.index as number]);
        const m = cell.material as THREE.MeshStandardMaterial;
        m.color.set(s >= 5 ? 0xf2b544 : 0x38e1ff);
        m.emissive.set(s >= 5 ? 0x5c3d0a : 0x0a4d5c);
      }
      for (const cell of maskCells) {
        cell.visible = Boolean(pat[cell.userData.index as number]);
      }
      maskGroup.position.y = s === 2 ? 2.0 + Math.sin(t * 2.2) * 0.05 : 2.15;
      maskGroup.position.x = s === 2 ? Math.sin(t * 1.4) * 0.12 : 0;

      const exposing = s === 3;
      for (const beam of beams) beam.visible = exposing;
      beamMat.opacity = exposing ? 0.55 + Math.sin(t * 14) * 0.25 : 0;
      plasma.scale.setScalar(exposing ? 1 + Math.sin(t * 10) * 0.18 : 0.75);
      plasmaLight.intensity = exposing ? 60 + Math.sin(t * 14) * 20 : 6;

      // Wafer stage scans during exposure, gentle idle otherwise
      stage.position.x = exposing && isPlaying ? Math.sin(t * 0.9) * 0.55 : 0;
      stage.position.z = exposing && isPlaying ? Math.cos(t * 0.55) * 0.35 : 0;
      wafer.rotation.y = isPlaying ? t * 0.12 : wafer.rotation.y;
      particles.rotation.y = t * 0.02;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("wheel", onWheel);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const m = obj.material as THREE.Material | THREE.Material[];
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
      });
      mount.removeChild(el);
    };
  }, []);

  return <div ref={mountRef} className="machine3d" role="img" aria-label="Interactive 3D EUV lithography machine model" />;
}
