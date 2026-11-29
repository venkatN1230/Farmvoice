import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useFirebase } from '../contexts/FirebaseContext';
import { fetchTopLeaderboard, submitGameScoreToFirestore } from '../lib/firebase';
import type { LeaderboardRecord } from '../types';
import {
  buildFarmBarn,
  buildProceduralTractor,
  buildWindmillWell,
  createContactShadow,
  createProceduralBumpTexture,
  detectSoftwareWebGL,
} from '../three/farmModels';
import {
  WORLD_RADIUS,
  createLevelWorld,
  groundHeightAt,
  stepHarvestWorld,
  type HarvestInputState,
  type HarvestWorldState,
} from '../utils/harvestGameLogic';
import { soundFx } from '../utils/soundFx';

interface HudSnapshot {
  phase: HarvestWorldState['phase'];
  level: number;
  score: number;
  bestScore: number;
  combo: number;
  hp: number;
  maxHp: number;
  water: number;
  irrigatedCount: number;
  totalCrops: number;
  elapsedTime: number;
}

const MAX_PARTICLES = 64;

export function HarvestGameView({
  autoStart = false,
  onExitGame,
}: {
  autoStart?: boolean;
  onExitGame: () => void;
}) {
  const { user } = useFirebase();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const waterBarRef = useRef<HTMLDivElement | null>(null);

  const initialAuto =
    autoStart ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1');

  const [hud, setHud] = useState<HudSnapshot>({
    phase: initialAuto ? 'playing' : 'title',
    level: 1,
    score: 0,
    bestScore: 0,
    combo: 1,
    hp: 3,
    maxHp: 3,
    water: 100,
    irrigatedCount: 0,
    totalCrops: 6,
    elapsedTime: 0,
  });
  const [muted, setMuted] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>([]);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  const worldRef = useRef<HarvestWorldState>(createLevelWorld(1));
  if (!initialAuto && worldRef.current.phase === 'playing' && hud.phase === 'title') {
    worldRef.current.phase = 'title';
  }

  const inputRef = useRef<HarvestInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprayPressed: false,
  });

  const userRef = useRef(user);
  userRef.current = user;

  const syncBodyState = useCallback((phase: HarvestWorldState['phase']) => {
    document.body.dataset.state =
      phase === 'victory' || phase === 'gameover' ? 'gameover' : phase;
  }, []);

  useEffect(() => {
    syncBodyState(hud.phase);
    return () => {
      delete document.body.dataset.state;
    };
  }, [hud.phase, syncBodyState]);

  const startOrRestartLevel = useCallback(
    (levelNum: number, carryScore = 0, carryCrops = 0) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const next = createLevelWorld(
        levelNum,
        carryScore,
        worldRef.current.bestScore,
        carryCrops,
      );
      next.phase = 'playing';
      worldRef.current = next;
      setScoreSubmitted(false);
      syncBodyState('playing');
      setHud({
        phase: 'playing',
        level: next.level,
        score: next.score,
        bestScore: next.bestScore,
        combo: next.combo,
        hp: next.player.hp,
        maxHp: next.player.maxHp,
        water: next.player.water,
        irrigatedCount: 0,
        totalCrops: next.crops.length,
        elapsedTime: 0,
      });
    },
    [syncBodyState],
  );

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase === 'playing') {
      w.phase = 'paused';
      syncBodyState('paused');
      setHud((prev) => ({ ...prev, phase: 'paused' }));
    } else if (w.phase === 'paused') {
      w.phase = 'playing';
      syncBodyState('playing');
      setHud((prev) => ({ ...prev, phase: 'playing' }));
    }
  }, [syncBodyState]);

  const toggleMute = useCallback(() => {
    soundFx.muted = !soundFx.muted;
    setMuted(soundFx.muted);
  }, []);

  // Submit score & refresh leaderboard when reaching victory/gameover
  useEffect(() => {
    if ((hud.phase === 'victory' || hud.phase === 'gameover') && user?.emailVerified && !scoreSubmitted) {
      setScoreSubmitted(true);
      const w = worldRef.current;
      void submitGameScoreToFirestore({
        userId: user.uid,
        playerName: user.displayName || user.email?.split('@')[0] || 'Farmer',
        score: w.score,
        level: w.level,
        cropsIrrigated: w.cropsIrrigatedTotal,
      })
        .then(() => fetchTopLeaderboard())
        .then((rows) => setLeaderboard(rows))
        .catch(() => {});
    } else if ((hud.phase === 'victory' || hud.phase === 'gameover') && user) {
      void fetchTopLeaderboard()
        .then((rows) => setLeaderboard(rows))
        .catch(() => {});
    }
  }, [hud.phase, scoreSubmitted, user]);

  // Keyboard bindings & window blur release
  useEffect(() => {
    const clearInputs = () => {
      inputRef.current.forward = false;
      inputRef.current.backward = false;
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.sprayPressed = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const phase = worldRef.current.phase;
      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startOrRestartLevel(1, 0, 0);
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phase === 'playing' || phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }
      if (e.code === 'KeyR' && (phase === 'playing' || phase === 'paused')) {
        startOrRestartLevel(1, 0, 0);
        return;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') inputRef.current.forward = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.backward = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = true;
      if (e.code === 'Space') {
        e.preventDefault();
        inputRef.current.sprayPressed = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') inputRef.current.forward = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.backward = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = false;
      if (e.code === 'Space') inputRef.current.sprayPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [startOrRestartLevel, toggleMute, togglePause]);

  // Isolated Three.js WebGL Mount & 60Hz Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyHex = 0xd3e4d9;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, 0.013);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 160);
    camera.position.set(16, 11, 22);

    // Warm golden sun + cool sky/ground HemisphereLight contrast
    const hemi = new THREE.HemisphereLight(0xcbe8fa, 0x6c6848, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe9c2, 2.2);
    sun.position.set(22, 32, 18);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -36;
      sun.shadow.camera.right = 36;
      sun.shadow.camera.top = 36;
      sun.shadow.camera.bottom = -36;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    // Continuous Valley Terrain extending beyond playable zone (no boxed void walls)
    const soilBump = createProceduralBumpTexture('soil');
    soilBump.repeat.set(18, 18);
    const metalBump = createProceduralBumpTexture('metal');
    const terrainGeo = new THREE.PlaneGeometry(140, 140, 36, 36);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x678852,
      roughness: 0.94,
      metalness: 0.02,
      bumpMap: soilBump,
      bumpScale: 0.09,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // Perimeter Natural Tree Grove (InstancedMesh)
    const treeCount = 44;
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 2.8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4632, roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(1.9, 4.4, 8);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2c633b, roughness: 0.85 });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.07;
      const dist = WORLD_RADIUS + 2.5 + (i % 4) * 3.8;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      const ty = groundHeightAt(tx, tz);
      const s = 0.85 + (i % 5) * 0.09;

      dummy.position.set(tx, ty + 1.4 * s, tz);
      dummy.scale.set(s, s, s);
      dummy.rotation.y = i * 0.9;
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, ty + 4.0 * s, tz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.35 + ((i % 4) - 1.5) * 0.02, 0.42, 0.28 + (i % 3) * 0.04);
      crownInst.setColorAt(i, tint);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    scene.add(trunkInst, crownInst);

    // Landmark Barn + Silo in north vista
    const barn = buildFarmBarn();
    barn.position.set(-14, groundHeightAt(-14, -27), -27);
    barn.rotation.y = 0.25;
    scene.add(barn);

    // Central Windmill Refill Well
    const windmill = buildWindmillWell();
    windmill.group.position.set(0, groundHeightAt(0, -2.5), -2.5);
    scene.add(windmill.group);

    // Well Glowing Refill Ring
    const wellRing = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 3.85, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
    );
    wellRing.rotation.x = -Math.PI / 2;
    wellRing.position.set(0, groundHeightAt(0, -2.5) + 0.05, -2.5);
    scene.add(wellRing);

    // Player Procedural Tractor + Contact Shadow
    const tractor = buildProceduralTractor(metalBump);
    const tractorShadow = createContactShadow(2.2);
    tractor.group.add(tractorShadow);
    scene.add(tractor.group);

    // Dynamic Crop Plot Meshes (synced with current level's crops)
    const cropGroup = new THREE.Group();
    scene.add(cropGroup);
    const cropMeshes = new Map<
      number,
      {
        root: THREE.Group;
        leaves: THREE.Mesh[];
        ringMat: THREE.MeshBasicMaterial;
        leafMat: THREE.MeshStandardMaterial;
      }
    >();

    const syncCropMeshes = (world: HarvestWorldState) => {
      const neededIds = new Set(world.crops.map((c) => c.id));
      for (const [id, entry] of cropMeshes.entries()) {
        if (!neededIds.has(id)) {
          cropGroup.remove(entry.root);
          cropMeshes.delete(id);
        }
      }
      for (const plot of world.crops) {
        if (!cropMeshes.has(plot.id)) {
          const root = new THREE.Group();
          const gy = groundHeightAt(plot.x, plot.z);
          root.position.set(plot.x, gy, plot.z);

          const bed = new THREE.Mesh(
            new THREE.CylinderGeometry(2.35, 2.55, 0.2, 16),
            new THREE.MeshStandardMaterial({ color: 0x5c442d, roughness: 0.92 }),
          );
          bed.position.y = 0.1;
          bed.receiveShadow = true;
          root.add(bed);

          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xeab308,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.78,
          });
          const ring = new THREE.Mesh(new THREE.RingGeometry(2.55, 2.8, 24), ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.06;
          root.add(ring);

          const leafMat = new THREE.MeshStandardMaterial({ color: 0x9b8b42, roughness: 0.7 });
          const leaves: THREE.Mesh[] = [];
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2;
            const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.35, 6), leafMat);
            stalk.position.set(Math.cos(ang) * 0.95, 0.75, Math.sin(ang) * 0.95);
            stalk.castShadow = true;
            root.add(stalk);
            leaves.push(stalk);
          }

          cropGroup.add(root);
          cropMeshes.set(plot.id, { root, leaves, ringMat, leafMat });
        }
      }
    };

    // Dynamic Hazard Meshes (3 distinct visual silhouettes matching AI policies)
    const hazardGroup = new THREE.Group();
    scene.add(hazardGroup);
    const hazardMeshes = new Map<
      number,
      { root: THREE.Group; ringMat: THREE.MeshBasicMaterial; bodyMat: THREE.MeshStandardMaterial }
    >();

    const syncHazardMeshes = (world: HarvestWorldState) => {
      const neededIds = new Set(world.hazards.map((h) => h.id));
      for (const [id, entry] of hazardMeshes.entries()) {
        if (!neededIds.has(id)) {
          hazardGroup.remove(entry.root);
          hazardMeshes.delete(id);
        }
      }
      for (const h of world.hazards) {
        if (!hazardMeshes.has(h.id)) {
          const root = new THREE.Group();
          const shadow = createContactShadow(h.radius * 1.15);
          root.add(shadow);

          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xef4444,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.35,
          });
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(h.radius * 0.9, h.radius * 1.18, 22),
            ringMat,
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.05;
          root.add(ring);

          let bodyMat: THREE.MeshStandardMaterial;
          if (h.policy === 'chaser') {
            // Wild Boar Chaser (crimson/tusks multi-part)
            bodyMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 });
            const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 1.75), bodyMat);
            torso.position.y = 0.72;
            const snout = new THREE.Mesh(
              new THREE.CylinderGeometry(0.28, 0.36, 0.45, 10),
              new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 }),
            );
            snout.rotation.x = Math.PI / 2;
            snout.position.set(0, 0.65, 1.0);
            const crest = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.45, 1.2), bodyMat);
            crest.position.set(0, 1.2, 0.1);
            root.add(torso, snout, crest);
          } else if (h.policy === 'patrol') {
            // Rolling Spiked Hay Bale Patroller
            bodyMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.88 });
            const bale = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.35, 14), bodyMat);
            bale.rotation.z = Math.PI / 2;
            bale.position.y = 1.05;
            const band = new THREE.Mesh(
              new THREE.TorusGeometry(1.07, 0.06, 8, 18),
              new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }),
            );
            band.rotation.y = Math.PI / 2;
            band.position.y = 1.05;
            root.add(bale, band);
          } else {
            // Dust-Devil Whirlwind Orbiter (spinning stacked cones)
            bodyMat = new THREE.MeshStandardMaterial({
              color: 0xb45309,
              roughness: 0.5,
              transparent: true,
              opacity: 0.88,
            });
            const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 12), bodyMat);
            cone1.rotation.x = Math.PI;
            cone1.position.y = 1.25;
            const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 10), bodyMat);
            cone2.position.y = 2.0;
            root.add(cone1, cone2);
          }

          hazardGroup.add(root);
          hazardMeshes.set(h.id, { root, ringMat, bodyMat });
        }
      }
    };

    // Zero-GC Pooled Particle Ring Buffer (InstancedMesh)
    const pGeo = new THREE.SphereGeometry(0.16, 6, 6);
    const pMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    pMesh.frustumCulled = false;
    scene.add(pMesh);

    const pData = Array.from({ length: MAX_PARTICLES }, () => ({
      life: 0,
      maxLife: 0.5,
      x: 0,
      y: -20,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
    }));
    let pCursor = 0;

    const spawnBurst = (x: number, y: number, z: number, count: number, colorHex: number) => {
      const c = new THREE.Color(colorHex);
      for (let i = 0; i < count; i++) {
        const slot = pData[pCursor];
        pCursor = (pCursor + 1) % MAX_PARTICLES;
        slot.life = 0.45 + Math.random() * 0.25;
        slot.maxLife = slot.life;
        slot.x = x + (Math.random() - 0.5) * 0.8;
        slot.y = y;
        slot.z = z + (Math.random() - 0.5) * 0.8;
        const a = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 3.8;
        slot.vx = Math.cos(a) * spd;
        slot.vy = 2.5 + Math.random() * 3.5;
        slot.vz = Math.sin(a) * spd;
        pMesh.setColorAt(pCursor, c);
      }
      if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    };

    // Scratch vectors allocated once outside animation loop
    const desiredCamPos = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const particleDummy = new THREE.Object3D();

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let rafId = 0;
    let timerId: number | null = null;
    let prevMs = performance.now();
    let lastHudSyncMs = 0;
    let lastSyncedPhase: HarvestWorldState['phase'] = worldRef.current.phase;
    let disposed = false;

    const animate = (nowMs: number) => {
      if (disposed) return;
      const rawDt = Math.min((nowMs - prevMs) / 1000, 0.05);
      prevMs = nowMs;

      const world = worldRef.current;
      syncCropMeshes(world);
      syncHazardMeshes(world);

      // Windmill always rotates calmly
      windmill.rotor.rotation.z += rawDt * 1.5;

      if (world.phase === 'title') {
        const t = nowMs * 0.00028;
        camera.position.set(Math.cos(t) * 23, 10.5, Math.sin(t) * 23);
        camera.lookAt(0, 1.5, 0);
      } else {
        const events = stepHarvestWorld(world, inputRef.current, rawDt);

        if (events.sprayed) {
          soundFx.playSpray();
          spawnBurst(
            world.player.x + Math.sin(world.player.heading) * 1.4,
            groundHeightAt(world.player.x, world.player.z) + 1.1,
            world.player.z + Math.cos(world.player.heading) * 1.4,
            8,
            0x38bdf8,
          );
        }
        if (events.refilledWater) {
          soundFx.playRefill();
        }
        if (events.irrigatedPlot) {
          soundFx.playBloom(world.combo);
          spawnBurst(
            world.player.x,
            groundHeightAt(world.player.x, world.player.z) + 1.4,
            world.player.z,
            16,
            0x4ade80,
          );
        }
        if (events.tookDamage) {
          soundFx.playHit();
          spawnBurst(
            world.player.x,
            groundHeightAt(world.player.x, world.player.z) + 1.2,
            world.player.z,
            18,
            0xf87171,
          );
        }
        if (events.levelCleared) {
          soundFx.playVictory();
        }
        if (events.defeated) {
          soundFx.playDefeat();
        }

        // Smooth camera follow + trauma shake
        const py = groundHeightAt(world.player.x, world.player.z);
        const camBack = 10.5;
        const camUp = 7.4;
        desiredCamPos.set(
          world.player.x - Math.sin(world.player.heading) * camBack,
          py + camUp,
          world.player.z - Math.cos(world.player.heading) * camBack,
        );
        const damp = 1 - Math.exp(-5.5 * rawDt);
        camera.position.lerp(desiredCamPos, damp);

        const shake = world.shakeTrauma * world.shakeTrauma * 0.45;
        if (shake > 0.005) {
          camera.position.x += (Math.random() - 0.5) * shake;
          camera.position.y += (Math.random() - 0.5) * shake;
        }
        lookTarget.set(world.player.x, py + 1.4, world.player.z);
        camera.lookAt(lookTarget);

        // Update tractor mesh
        tractor.group.position.set(world.player.x, py, world.player.z);
        tractor.group.rotation.y = world.player.heading;
        for (const wheel of tractor.wheels) {
          wheel.rotation.x += world.player.speed * rawDt * 1.4;
        }
        // Flash tractor tank opacity subtly during invulnerability frames
        tractor.waterTankMat.emissive.setHex(
          world.player.invulnTimer > 0 && Math.floor(nowMs / 90) % 2 === 0 ? 0xef4444 : 0x000000,
        );
      }

      // Sync crops visuals
      for (const plot of world.crops) {
        const entry = cropMeshes.get(plot.id);
        if (!entry) continue;
        if (plot.irrigated) {
          entry.leafMat.color.setHex(0x22c55e);
          entry.ringMat.color.setHex(0x22c55e);
          entry.ringMat.opacity = 0.85;
          for (const leaf of entry.leaves) {
            leaf.scale.set(1.15, 1.35, 1.15);
          }
        } else {
          const t = plot.hydration / 100;
          entry.leafMat.color.setHex(t > 0 ? 0x84cc16 : 0x9b8b42);
          entry.ringMat.color.setHex(0xeab308);
          for (const leaf of entry.leaves) {
            const s = 0.85 + t * 0.35;
            leaf.scale.set(s, s, s);
          }
        }
      }

      // Sync hazards visuals
      for (const h of world.hazards) {
        const entry = hazardMeshes.get(h.id);
        if (!entry) continue;
        const hy = groundHeightAt(h.x, h.z);
        entry.root.position.set(h.x, hy, h.z);
        if (h.policy === 'chaser') {
          entry.root.rotation.y = Math.atan2(h.vx, h.vz || 0.001);
        } else {
          entry.root.rotation.y += rawDt * 3.5;
        }
        entry.ringMat.opacity = h.telegraphTimer > 0 ? 0.92 : 0.35;
        entry.bodyMat.emissive.setHex(h.telegraphTimer > 0 ? 0xfbbf24 : 0x000000);
      }

      // Update pooled particles in-place
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = pData[i];
        if (p.life > 0) {
          p.life = Math.max(0, p.life - rawDt);
          p.vy -= 9.5 * rawDt;
          p.x += p.vx * rawDt;
          p.y += p.vy * rawDt;
          p.z += p.vz * rawDt;
          const s = (p.life / p.maxLife) * 1.1;
          particleDummy.position.set(p.x, p.y, p.z);
          particleDummy.scale.setScalar(s);
        } else {
          particleDummy.position.set(0, -30, 0);
          particleDummy.scale.setScalar(0.001);
        }
        particleDummy.updateMatrix();
        pMesh.setMatrixAt(i, particleDummy.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;

      // Update high-frequency water bar via direct DOM ref
      if (waterBarRef.current) {
        waterBarRef.current.style.transform = `scaleX(${Math.max(0, world.player.water / 100)})`;
      }

      // Throttle React HUD updates to ~10Hz or phase changes
      if (nowMs - lastHudSyncMs > 100 || world.phase !== lastSyncedPhase) {
        lastHudSyncMs = nowMs;
        lastSyncedPhase = world.phase;
        const irrigatedCount = world.crops.filter((c) => c.irrigated).length;
        setHud({
          phase: world.phase,
          level: world.level,
          score: world.score,
          bestScore: world.bestScore,
          combo: world.combo,
          hp: world.player.hp,
          maxHp: world.player.maxHp,
          water: world.player.water,
          irrigatedCount,
          totalCrops: world.crops.length,
          elapsedTime: world.elapsedTime,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(animate);
        }, 28);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      resizeObs.disconnect();
      soilBump.dispose();
      metalBump.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#D3E4D9] overflow-hidden select-none">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* TITLE SCREEN OVERLAY */}
      {hud.phase === 'title' && (
        <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-6 sm:p-10">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onExitGame}
              className="pointer-events-auto min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F8F5] border border-[#C6D5C0] text-sm font-semibold text-[#1A261E] hover:bg-white shadow-sm"
            >
              Exit to FarmVoice
            </button>
          </div>

          {/* Left/Upper Negative Space Title Lockup & Start CTA */}
          <div className="max-w-lg space-y-5 pointer-events-auto">
            <svg
              viewBox="0 0 420 118"
              className="w-full max-w-[380px] h-auto drop-shadow-sm"
              role="img"
              aria-label="Harvest Run 3D"
            >
              <rect x="4" y="8" width="412" height="102" rx="18" fill="#143D26" fillOpacity="0.92" />
              <rect x="10" y="14" width="400" height="90" rx="14" fill="none" stroke="#E6B84C" strokeWidth="2" />
              <text
                x="210"
                y="56"
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="800"
                fontSize="34"
                letterSpacing="1.5"
              >
                HARVEST RUN
              </text>
              <text
                x="210"
                y="86"
                textAnchor="middle"
                fill="#E6B84C"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="700"
                fontSize="16"
                letterSpacing="4"
              >
                IRRIGATION VALLEY 3D
              </text>
            </svg>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={() => startOrRestartLevel(1, 0, 0)}
                className="min-h-[54px] px-8 py-3 rounded-xl bg-[#1B5E3A] hover:bg-[#14482C] text-white font-bold text-lg shadow-md border-2 border-[#E6B84C] transition-transform active:scale-95"
              >
                Start Irrigation Run
              </button>
            </div>
          </div>

          {/* Single Flat Control Hint in Safe Bottom Margin */}
          <p className="text-center text-xs sm:text-sm font-semibold text-[#143D26] tracking-wide">
            WASD / Arrows Drive · Space Irrigate Plots · Refill at Windmill Well · Esc Pause
          </p>
        </div>
      )}

      {/* PLAYING HUD (>= 85% unobstructed viewport, zero backdrop-filter) */}
      {hud.phase === 'playing' && (
        <div className="fixed inset-0 pointer-events-none p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left HUD Cluster: Tractor Vitality, Water Gauge, Score & Progress */}
            <div className="bg-[#143D26]/90 text-white rounded-2xl px-4 py-3 border border-[#E6B84C]/60 shadow-md space-y-2 min-w-[210px]">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5" aria-label={`Vitality ${hud.hp} of ${hud.maxHp}`}>
                  {Array.from({ length: hud.maxHp }).map((_, i) => (
                    <svg key={i} viewBox="0 0 24 24" className="w-5 h-5">
                      <path
                        d="M12 21s-7-4.5-9.2-9C1.1 8.4 3.4 4.5 7 4.5c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.6 0 5.9 3.9 4.2 7.5C19 16.5 12 21 12 21z"
                        fill={i < hud.hp ? '#E6B84C' : 'none'}
                        stroke="#F7F8F5"
                        strokeWidth="2"
                      />
                    </svg>
                  ))}
                </div>
                <span className="text-xs font-bold tracking-wider uppercase text-[#D6E8DC] tabular-nums">
                  LVL {hud.level}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#D6E8DC] mb-1">
                  <span>Water Tank</span>
                  <span className="tabular-nums">{Math.round(hud.water)}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#0A2416] overflow-hidden border border-[#2D6A49]">
                  <div
                    ref={waterBarRef}
                    className="h-full w-full bg-[#38BDF8] origin-left transition-transform duration-75"
                    style={{ transform: `scaleX(${Math.max(0, hud.water / 100)})` }}
                  />
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-3 pt-0.5">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#B6D4C0]">
                    Score
                  </span>
                  <span className="text-2xl font-bold tabular-nums leading-none">
                    {Math.round(hud.score)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] uppercase tracking-wider text-[#B6D4C0]">
                    Plots
                  </span>
                  <span className="text-lg font-bold tabular-nums leading-none text-[#E6B84C]">
                    {hud.irrigatedCount}/{hud.totalCrops}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-Right Compact Utility Buttons */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                aria-label={muted ? 'Unmute [M]' : 'Mute [M]'}
                className="w-10 h-10 rounded-xl bg-[#143D26]/90 text-white border border-[#E6B84C]/50 flex items-center justify-center text-xs font-bold hover:bg-[#1B5E3A]"
              >
                {muted ? 'MUTE' : 'SFX'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePause();
                }}
                aria-label="Pause [P]"
                className="w-10 h-10 rounded-xl bg-[#143D26]/90 text-white border border-[#E6B84C]/50 flex items-center justify-center text-xs font-bold hover:bg-[#1B5E3A]"
              >
                II
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  startOrRestartLevel(1, 0, 0);
                }}
                aria-label="Restart [R]"
                className="w-10 h-10 rounded-xl bg-[#143D26]/90 text-white border border-[#E6B84C]/50 flex items-center justify-center text-xs font-bold hover:bg-[#1B5E3A]"
              >
                R
              </button>
              <button
                type="button"
                onClick={onExitGame}
                className="h-10 px-3 rounded-xl bg-[#F7F8F5] text-[#1A261E] border border-[#C6D5C0] text-xs font-semibold hover:bg-white"
              >
                Exit
              </button>
            </div>
          </div>

          {/* Mobile Touch Controls (Hidden on Desktop) */}
          <div className="md:hidden pointer-events-auto flex items-end justify-between gap-4 pb-2">
            <div className="grid grid-cols-3 gap-1.5 w-36">
              <div />
              <button
                type="button"
                onPointerDown={() => (inputRef.current.forward = true)}
                onPointerUp={() => (inputRef.current.forward = false)}
                onPointerLeave={() => (inputRef.current.forward = false)}
                className="h-11 rounded-xl bg-[#143D26]/90 text-white font-bold text-sm"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => (inputRef.current.left = true)}
                onPointerUp={() => (inputRef.current.left = false)}
                onPointerLeave={() => (inputRef.current.left = false)}
                className="h-11 rounded-xl bg-[#143D26]/90 text-white font-bold text-sm"
              >
                ◀
              </button>
              <button
                type="button"
                onPointerDown={() => (inputRef.current.backward = true)}
                onPointerUp={() => (inputRef.current.backward = false)}
                onPointerLeave={() => (inputRef.current.backward = false)}
                className="h-11 rounded-xl bg-[#143D26]/90 text-white font-bold text-sm"
              >
                ▼
              </button>
              <button
                type="button"
                onPointerDown={() => (inputRef.current.right = true)}
                onPointerUp={() => (inputRef.current.right = false)}
                onPointerLeave={() => (inputRef.current.right = false)}
                className="h-11 rounded-xl bg-[#143D26]/90 text-white font-bold text-sm"
              >
                ▶
              </button>
            </div>

            <button
              type="button"
              onPointerDown={() => (inputRef.current.sprayPressed = true)}
              onPointerUp={() => (inputRef.current.sprayPressed = false)}
              onPointerLeave={() => (inputRef.current.sprayPressed = false)}
              className="h-14 px-5 rounded-full bg-[#38BDF8] text-[#0A2416] font-extrabold text-sm shadow-md"
            >
              SPRAY
            </button>
          </div>
        </div>
      )}

      {/* PAUSED MODAL */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 bg-[#0D2618]/70 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#F7F8F5] border-2 border-[#1B5E3A] rounded-2xl p-6 text-center space-y-5 shadow-xl">
            <h2 className="text-2xl font-bold text-[#1A261E]">Game Paused</h2>
            <div className="grid grid-cols-2 gap-3 text-left bg-white rounded-xl p-3 border border-[#DCE4D8]">
              <div>
                <span className="text-[11px] uppercase text-[#526056]">Score</span>
                <p className="text-xl font-bold tabular-nums text-[#1A261E]">{Math.round(hud.score)}</p>
              </div>
              <div>
                <span className="text-[11px] uppercase text-[#526056]">Plots</span>
                <p className="text-xl font-bold tabular-nums text-[#1B5E3A]">
                  {hud.irrigatedCount}/{hud.totalCrops}
                </p>
              </div>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full min-h-[46px] rounded-xl bg-[#1B5E3A] text-white font-semibold hover:bg-[#14482C]"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => startOrRestartLevel(1, 0, 0)}
                className="w-full min-h-[44px] rounded-xl bg-white border border-[#DCE4D8] text-[#1A261E] font-medium hover:bg-[#EEF3EC]"
              >
                Restart Level 1
              </button>
              <button
                type="button"
                onClick={onExitGame}
                className="w-full min-h-[44px] rounded-xl bg-white border border-[#DCE4D8] text-[#526056] font-medium hover:text-[#1A261E]"
              >
                Exit to FarmVoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {(hud.phase === 'victory' || hud.phase === 'gameover') && (
        <div className="fixed inset-0 bg-[#0D2618]/75 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#F7F8F5] border-2 border-[#E6B84C] rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-[#1A261E]">
                {hud.phase === 'victory'
                  ? `Valley Level ${hud.level} Irrigated`
                  : 'Tractor Out of Commission'}
              </h2>
              <p className="text-sm text-[#526056]">
                {hud.phase === 'victory'
                  ? 'All parched plots hydrated before hazard overload.'
                  : 'Too many collisions with valley hazards.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 bg-white rounded-xl p-3.5 border border-[#DCE4D8] text-center">
              <div>
                <span className="block text-[11px] uppercase text-[#526056]">Score</span>
                <span className="text-xl font-bold tabular-nums text-[#1A261E]">
                  {Math.round(hud.score)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] uppercase text-[#526056]">Best</span>
                <span className="text-xl font-bold tabular-nums text-[#1B5E3A]">
                  {Math.round(hud.bestScore)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] uppercase text-[#526056]">
                  {hud.phase === 'victory' ? 'Time' : 'Plots'}
                </span>
                <span className="text-xl font-bold tabular-nums text-[#1A261E]">
                  {hud.phase === 'victory'
                    ? `${Math.round(hud.elapsedTime)}s`
                    : `${hud.irrigatedCount}/${hud.totalCrops}`}
                </span>
              </div>
            </div>

            {leaderboard.length > 0 && (
              <div className="bg-white rounded-xl p-3 border border-[#DCE4D8] space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#526056]">
                  Top Harvest Valley Scores
                </p>
                {leaderboard.slice(0, 4).map((row, idx) => (
                  <div key={row.id} className="flex items-center justify-between text-xs text-[#1A261E]">
                    <span>
                      {idx + 1}. {row.playerName} (Lvl {row.level})
                    </span>
                    <span className="font-bold tabular-nums">{row.score}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {hud.phase === 'victory' ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={() =>
                    startOrRestartLevel(
                      hud.level + 1,
                      hud.score,
                      worldRef.current.cropsIrrigatedTotal,
                    )
                  }
                  className="flex-1 min-h-[48px] rounded-xl bg-[#1B5E3A] text-white font-bold hover:bg-[#14482C]"
                >
                  Next Level ({hud.level + 1})
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startOrRestartLevel(1, 0, 0)}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#1B5E3A] text-white font-bold hover:bg-[#14482C]"
                >
                  Try Again
                </button>
              )}
              <button
                type="button"
                onClick={onExitGame}
                className="min-h-[48px] px-5 rounded-xl bg-white border border-[#DCE4D8] text-[#1A261E] font-medium hover:bg-[#EEF3EC]"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
