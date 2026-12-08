'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createArmoredWarrior,
  createDarkArmoryMaterials,
  createFloatingMask,
  createHoodedSentinel,
} from '@/lib/three/dark-armory';

export function DarkArmoryCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050a08);
    scene.fog = new THREE.FogExp2(0x07110d, 0.075);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(0, 1.75, 9.8);
    camera.lookAt(0, 1.55, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.borderRadius = '0.75rem';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9bb7a0, 0x090d0b, 1.25));
    const key = new THREE.SpotLight(0xd8e2d0, 150, 22, Math.PI / 5, 0.65, 1.4);
    key.position.set(-4, 7, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);

    const green = new THREE.PointLight(0x3e9b50, 65, 13, 2);
    green.position.set(3, 2, 1);
    scene.add(green);

    const rim = new THREE.DirectionalLight(0x9fb7a1, 2.2);
    rim.position.set(2, 4, -5);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x07100c, roughness: 0.96, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.02;
    floor.receiveShadow = true;
    scene.add(floor);

    const MAT = createDarkArmoryMaterials();
    const left = createArmoredWarrior(MAT);
    left.root.position.set(-2.15, -0.55, -1.6);
    left.root.rotation.y = 0.18;
    left.root.scale.setScalar(1.02);
    scene.add(left.root);

    const right = createHoodedSentinel(MAT);
    right.root.position.set(2.15, -0.55, -1.9);
    right.root.rotation.y = -0.2;
    right.root.scale.setScalar(0.94);
    scene.add(right.root);

    const maskPivot = new THREE.Group();
    maskPivot.position.set(0, 1.55, 1.35);
    scene.add(maskPivot);
    const mask = createFloatingMask(MAT);
    mask.root.scale.setScalar(1.02);
    maskPivot.add(mask.root);

    const particleCount = 300;
    const positions = new Float32Array(particleCount * 3);
    const speeds: number[] = [];
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 13;
      positions[i * 3 + 1] = Math.random() * 7 - 1.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
      speeds.push(0.12 + Math.random() * 0.35);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: 0x8ebc82,
        size: 0.03,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    scene.add(particles);

    const pointer = new THREE.Vector2(0, 0);
    const target = new THREE.Vector2(0, 0);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      target.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      target.y = (0.5 - (e.clientY - rect.top) / rect.height) * 2;
    };
    const onPointerLeave = () => target.set(0, 0);

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.04);
      const t = clock.elapsedTime;
      pointer.lerp(target, 0.045);

      maskPivot.position.y = 1.55 + Math.sin(t * 1.15) * 0.105;
      mask.root.rotation.y = Math.sin(t * 0.38) * 0.12 + pointer.x * 0.23;
      mask.root.rotation.x = -pointer.y * 0.12 + Math.sin(t * 0.55) * 0.025;
      mask.root.rotation.z = Math.sin(t * 0.7) * 0.025;

      for (const eyeData of mask.eyes) {
        eyeData.eye.position.x = eyeData.baseX + pointer.x * 0.055;
        eyeData.eye.position.y = 0.02 + pointer.y * 0.035;
        eyeData.pupil.position.x = eyeData.baseX + pointer.x * 0.075;
        eyeData.pupil.position.y = 0.02 + pointer.y * 0.045;
      }

      left.root.position.y = -0.55 + Math.sin(t * 0.9) * 0.025;
      right.root.position.y = -0.55 + Math.sin(t * 0.82 + 1.4) * 0.03;
      left.root.rotation.z = Math.sin(t * 0.7) * 0.012;
      right.root.rotation.z = Math.sin(t * 0.6 + 1) * 0.014;
      left.cape.rotation.z = Math.sin(t * 0.8) * 0.035;
      right.cape.rotation.z = Math.sin(t * 0.75 + 1) * 0.04;

      camera.position.x = pointer.x * 0.16;
      camera.position.y = 1.75 + pointer.y * 0.08;
      camera.lookAt(pointer.x * 0.12, 1.55 + pointer.y * 0.04, 0);

      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i) + speeds[i] * dt;
        if (y > 5.8) y = -1.2;
        posAttr.setY(i, y);
        posAttr.setX(i, posAttr.getX(i) + Math.sin(t * 0.3 + i) * 0.0007);
      }
      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-80 w-full max-w-[440px] overflow-hidden rounded-xl border border-glow/30 bg-[#050a08] shadow-[0_0_40px_rgba(57,255,136,0.14)] sm:h-96"
      role="img"
      aria-label="Interactive Three.js Dark Armory 3D scene with armored sentinel, hooded sentinel, and eye-tracking steel mask"
    />
  );
}
