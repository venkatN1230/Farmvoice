import { ArrowLeft, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildCentrifugalPump,
  buildProceduralTractor,
  buildWindmillWell,
  createContactShadow,
  createProceduralBumpTexture,
  detectSoftwareWebGL,
} from '../three/farmModels';

type EquipmentId = 'tractor' | 'pump' | 'windmill';

const EQUIPMENT_SPECS: Record<
  EquipmentId,
  { title: string; subtitle: string; summary: string }
> = {
  tractor: {
    title: 'Compact 35 HP Utility Tractor',
    subtitle: 'Click any highlighted component or drag to orbit 360°',
    summary:
      'Features beveled engine cowling, vertical exhaust with rain cap, ROPS safety canopy, hydraulic water tank, and high-lug rear drive tires.',
  },
  pump: {
    title: 'Centrifugal Surface Irrigation Pump',
    subtitle: 'Drag to inspect motor fins, volute chamber, and suction flange',
    summary:
      'Direct-coupled electric induction motor driving a cast-iron volute chamber, pressure gauge riser, and priming check flange.',
  },
  windmill: {
    title: 'Wind-Assisted Borewell & Cistern',
    subtitle: 'Observe steady rotor torque and circular stone well head',
    summary:
      'Elevated 6-blade wind rotor coupled to a reciprocating pump rod supplying fresh groundwater into the stone catchment well.',
  },
};

export function Scene3DView({ onBackHome }: { onBackHome: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedEq, setSelectedEq] = useState<EquipmentId>('tractor');
  const [clickedPart, setClickedPart] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const selectedEqRef = useRef<EquipmentId>('tractor');
  const resetCamRef = useRef<(() => void) | null>(null);

  selectedEqRef.current = selectedEq;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbe8df);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(skyColor, 18, 65);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(5.4, 3.2, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 2.6;
    controls.maxDistance = 16;
    controls.target.set(0, 1.0, 0);

    // Warm key sun + cool hemisphere sky/ground contrast
    const hemi = new THREE.HemisphereLight(0xd2e8f8, 0x6f684c, 0.75);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
    sun.position.set(9, 13, 8);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -8;
      sun.shadow.camera.right = 8;
      sun.shadow.camera.top = 8;
      sun.shadow.camera.bottom = -8;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    // Procedural soil & turf floor
    const soilBump = createProceduralBumpTexture('soil');
    soilBump.repeat.set(10, 10);
    const metalBump = createProceduralBumpTexture('metal');
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x6f8b5a,
      roughness: 0.92,
      metalness: 0.02,
      bumpMap: soilBump,
      bumpScale: 0.08,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(45, 48), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Stone pedestal platform
    const padMat = new THREE.MeshStandardMaterial({ color: 0xc2c6bc, roughness: 0.85 });
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.14, 36), padMat);
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    scene.add(pad);

    // Build 3 selectable multi-part models
    const tractorRig = buildProceduralTractor(metalBump);
    tractorRig.group.position.y = 0.14;
    const tractorShadow = createContactShadow(2.4);
    tractorShadow.position.y = 0.145;
    tractorRig.group.add(tractorShadow);
    scene.add(tractorRig.group);

    const pumpGroup = buildCentrifugalPump(metalBump);
    pumpGroup.position.y = 0.14;
    pumpGroup.visible = false;
    scene.add(pumpGroup);

    const windmillRig = buildWindmillWell();
    windmillRig.group.position.set(0, 0.14, 1.4);
    windmillRig.group.scale.setScalar(0.62);
    windmillRig.group.visible = false;
    scene.add(windmillRig.group);

    const interactables: THREE.Object3D[] = [tractorRig.group, pumpGroup, windmillRig.group];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    resetCamRef.current = () => {
      camera.position.set(5.4, 3.2, 6.2);
      controls.target.set(0, 1.0, 0);
      controls.update();
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const currentRoot =
        selectedEqRef.current === 'tractor'
          ? tractorRig.group
          : selectedEqRef.current === 'pump'
            ? pumpGroup
            : windmillRig.group;
      const hits = raycaster.intersectObjects(currentRoot.children, true);
      const named = hits.find((h) => h.object.name);
      if (named) {
        setClickedPart(named.object.name);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let rafId = 0;
    let timerId: number | null = null;
    let prevTime = performance.now();
    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      const mode = selectedEqRef.current;
      tractorRig.group.visible = mode === 'tractor';
      pumpGroup.visible = mode === 'pump';
      windmillRig.group.visible = mode === 'windmill';

      if (mode === 'windmill') {
        windmillRig.rotor.rotation.z += dt * 1.4;
      } else if (mode === 'tractor') {
        tractorRig.group.rotation.y += dt * 0.14;
      } else {
        pumpGroup.rotation.y += dt * 0.16;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 32);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    void interactables;
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      soilBump.dispose();
      metalBump.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  const spec = EQUIPMENT_SPECS[selectedEq];

  return (
    <div className="fixed inset-0 z-40 bg-[#DBE8DF] overflow-hidden select-none">
      {/* Isolated 3D WebGL Viewport */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top Overlay Controls (no backdrop-filter over WebGL) */}
      <div className="fixed top-4 left-4 right-4 pointer-events-none flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="pointer-events-auto min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F7F8F5]/95 border border-[#C6D5C0] text-sm font-medium text-[#1A261E] hover:bg-white flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to FarmVoice</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => resetCamRef.current?.()}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F7F8F5]/95 border border-[#C6D5C0] text-sm font-medium text-[#1A261E] hover:bg-white flex items-center gap-1.5 shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset View</span>
          </button>
        </div>
      </div>

      {/* Compact Collapsible Bottom Dock (<= 15% height, solid fill, zero backdrop-filter) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[min(780px,calc(100%-2rem))] pointer-events-auto">
        <div className="bg-[#F7F8F5] border border-[#C6D5C0] rounded-2xl shadow-md px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {(['tractor', 'pump', 'windmill'] as EquipmentId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelectedEq(id);
                    setClickedPart(null);
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                    selectedEq === id
                      ? 'bg-[#1B5E3A] text-white'
                      : 'bg-[#E8EFE6] text-[#1A261E] hover:bg-[#D8E5D4]'
                  }`}
                >
                  {id === 'tractor'
                    ? 'Utility Tractor'
                    : id === 'pump'
                      ? 'Water Pump'
                      : 'Windmill Well'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              aria-label={dockOpen ? 'Collapse details' : 'Expand details'}
              className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#526056] hover:bg-[#E8EFE6] flex items-center gap-1"
            >
              <span>{dockOpen ? 'Hide Info' : 'Show Info'}</span>
              {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>

          {dockOpen && (
            <div className="mt-2.5 pt-2.5 border-t border-[#DCE4D8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
              <div>
                <p className="font-semibold text-[#1A261E]">
                  {spec.title}
                  {clickedPart ? ` — Selected: ${clickedPart}` : ''}
                </p>
                <p className="text-[#526056] mt-0.5">{spec.summary}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
