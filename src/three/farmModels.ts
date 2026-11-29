import * as THREE from 'three';

export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const r = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(r)) {
        return true;
      }
    }
  } catch {
    // Fallback
  }
  return false;
}

export function createProceduralBumpTexture(kind: 'soil' | 'metal' | 'crop'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = kind === 'metal' ? 1.2 : 2 + Math.random() * 4;
      const shade =
        kind === 'soil'
          ? 90 + Math.floor(Math.random() * 85)
          : kind === 'crop'
            ? 100 + Math.floor(Math.random() * 90)
            : 118 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (kind === 'soil') {
      ctx.strokeStyle = 'rgba(65,65,65,0.28)';
      ctx.lineWidth = 4;
      for (let y = 16; y < size; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createContactShadow(radius: number): THREE.Mesh {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(10, 20, 12, 0.55)');
    grad.addColorStop(0.65, 'rgba(10, 20, 12, 0.22)');
    grad.addColorStop(1, 'rgba(10, 20, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  return mesh;
}

export interface TractorRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  waterTankMat: THREE.MeshStandardMaterial;
}

export function buildProceduralTractor(metalBump?: THREE.Texture): TractorRig {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const bodyPaintMat = new THREE.MeshStandardMaterial({
    color: 0x1b5e3a,
    roughness: 0.24,
    metalness: 0.2,
    bumpMap: metalBump ?? null,
    bumpScale: 0.015,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x262d28,
    roughness: 0.78,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e0db,
    roughness: 0.22,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e1c,
    roughness: 0.9,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    roughness: 0.35,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbfe2e8,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.6,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffe494,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const waterTankMat = new THREE.MeshStandardMaterial({
    color: 0x3b9ae1,
    roughness: 0.3,
    metalness: 0.1,
  });

  // 1. Primary chassis spine
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 2.7), chassisMat);
  chassis.position.set(0, 0.58, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // 2. Sculpted beveled tractor hood via ExtrudeGeometry
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.46, 0);
  hoodShape.lineTo(0.46, 0);
  hoodShape.lineTo(0.4, 0.62);
  hoodShape.lineTo(-0.4, 0.62);
  hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  const hood = new THREE.Mesh(hoodGeo, bodyPaintMat);
  hood.position.set(0, 0.72, 0.08);
  hood.castShadow = true;
  hood.name = 'Diesel Engine Hood';
  group.add(hood);

  // 3. Grille + Dual Headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.08), chromeMat);
  grille.position.set(0, 1.0, 1.48);
  group.add(grille);

  [-0.36, 0.36].forEach((xOffset) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(xOffset, 1.02, 1.44);
    group.add(lamp);
  });

  // 4. Exhaust Stack
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 12), chromeMat);
  exhaust.position.set(0.35, 1.65, 0.82);
  exhaust.castShadow = true;
  exhaust.name = 'Vertical Exhaust Stack';
  group.add(exhaust);

  // 5. Cab Rollbar + Canopy Roof + Windshield
  const cabPosts = [
    [-0.5, -0.88],
    [0.5, -0.88],
    [-0.5, -0.15],
    [0.5, -0.15],
  ];
  cabPosts.forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8), chassisMat);
    post.position.set(px, 1.55, pz);
    group.add(post);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 1.08), bodyPaintMat);
  roof.position.set(0, 2.14, -0.52);
  roof.castShadow = true;
  roof.name = 'ROPS Safety Canopy';
  group.add(roof);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.65), glassMat);
  windshield.position.set(0, 1.65, -0.15);
  group.add(windshield);

  // 6. Operator Seat & Steering Wheel
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.42), chassisMat);
  seat.position.set(0, 1.08, -0.68);
  group.add(seat);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), chassisMat);
  steering.rotation.x = Math.PI * 0.32;
  steering.position.set(0, 1.35, -0.25);
  group.add(steering);

  // 7. Rear Oversized Wheels + Front Steerable Wheels
  const wheelConfigs = [
    { x: -0.78, y: 0.56, z: -0.78, r: 0.56, w: 0.36 },
    { x: 0.78, y: 0.56, z: -0.78, r: 0.56, w: 0.36 },
    { x: -0.68, y: 0.36, z: 1.05, r: 0.36, w: 0.24 },
    { x: 0.68, y: 0.36, z: 1.05, r: 0.36, w: 0.24 },
  ];
  wheelConfigs.forEach((wc, idx) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wc.r, wc.r, wc.w, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wc.x, wc.y, wc.z);
    tire.castShadow = true;
    tire.name = idx < 2 ? 'Rear Drive Wheel' : 'Front Steer Wheel';
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wc.r * 0.54, wc.r * 0.54, wc.w + 0.03, 14),
      rimMat,
    );
    tire.add(rim);
    group.add(tire);
    wheels.push(tire);
  });

  // 8. Mounted Water Sprayer Tank (Rear Hitch)
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.92, 16), waterTankMat);
  tank.rotation.z = Math.PI / 2;
  tank.position.set(0, 1.02, -1.55);
  tank.castShadow = true;
  tank.name = 'Irrigation Water Tank';
  group.add(tank);

  return { group, wheels, waterTankMat };
}

export function buildCentrifugalPump(metalBump?: THREE.Texture): THREE.Group {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x293b34,
    roughness: 0.65,
    metalness: 0.45,
    bumpMap: metalBump ?? null,
    bumpScale: 0.02,
  });
  const motorMat = new THREE.MeshStandardMaterial({
    color: 0x1b5e3a,
    roughness: 0.32,
    metalness: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.28,
    metalness: 0.8,
  });
  const pipeMat = new THREE.MeshStandardMaterial({
    color: 0xb8c4bc,
    roughness: 0.35,
    metalness: 0.72,
  });

  // 1. Heavy Cast-Iron Skid Base
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 1.5), ironMat);
  base.position.set(0, 0.12, 0);
  base.castShadow = true;
  base.name = 'Cast-Iron Skid Base';
  group.add(base);

  // 2. Electric Motor Housing + Cooling Fins
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.15, 20), motorMat);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(-0.48, 0.78, 0);
  motor.castShadow = true;
  motor.name = 'Electric Induction Motor';
  group.add(motor);

  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.04, 20), motorMat);
    fin.rotation.z = Math.PI / 2;
    fin.position.set(-0.48 + i * 0.14, 0.78, 0);
    group.add(fin);
  }

  // 3. Drive Coupling & Shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), brassMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0.24, 0.78, 0);
  group.add(shaft);

  // 4. Volute Impeller Chamber
  const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.38, 22), ironMat);
  volute.rotation.z = Math.PI / 2;
  volute.position.set(0.65, 0.78, 0);
  volute.castShadow = true;
  volute.name = 'Centrifugal Volute Chamber';
  group.add(volute);

  // 5. Suction Inlet Pipe & Flange
  const suction = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 16), pipeMat);
  suction.rotation.z = Math.PI / 2;
  suction.position.set(1.06, 0.78, 0);
  suction.name = 'Suction Inlet Pipe';
  group.add(suction);

  // 6. Vertical Discharge Pipe + Pressure Gauge
  const discharge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.95, 16), pipeMat);
  discharge.position.set(0.65, 1.52, 0);
  discharge.castShadow = true;
  discharge.name = 'High-Pressure Discharge Riser';
  group.add(discharge);

  const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), brassMat);
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(0.65, 1.65, 0.24);
  gauge.name = 'Pressure Gauge';
  group.add(gauge);

  // 7. Terminal Switch Box
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.34), brassMat);
  box.position.set(-0.48, 1.38, 0);
  box.name = 'Starter Capacitor Box';
  group.add(box);

  return group;
}

export function buildWindmillWell(): { group: THREE.Group; rotor: THREE.Group; waterGlowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x8f8a7c,
    roughness: 0.88,
    metalness: 0.05,
  });
  const waterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22a6e0,
    emissive: 0x1680b8,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.1,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x5c665f,
    roughness: 0.45,
    metalness: 0.65,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe4,
    roughness: 0.42,
    metalness: 0.2,
  });

  // 1. Stone Well Curb using LatheGeometry
  const points = [
    new THREE.Vector2(1.4, 0),
    new THREE.Vector2(2.2, 0),
    new THREE.Vector2(2.2, 0.72),
    new THREE.Vector2(1.72, 0.72),
    new THREE.Vector2(1.72, 0.25),
    new THREE.Vector2(0.01, 0.25),
  ];
  const wellBase = new THREE.Mesh(new THREE.LatheGeometry(points, 24), stoneMat);
  wellBase.castShadow = true;
  wellBase.receiveShadow = true;
  wellBase.name = 'Stone Irrigation Well';
  group.add(wellBase);

  // 2. Water Surface Disc
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), waterGlowMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.56;
  group.add(water);

  // 3. 4 Angled Tower Legs behind the well
  const legs = [
    [-0.9, -2.5],
    [0.9, -2.5],
    [-0.9, -4.1],
    [0.9, -4.1],
  ];
  legs.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.2, 8), steelMat);
    leg.position.set(lx * 0.6, 3.5, (lz + 3.3) * 0.6 - 3.3);
    leg.rotation.z = lx > 0 ? 0.08 : -0.08;
    leg.rotation.x = lz > -3.3 ? -0.08 : 0.08;
    leg.castShadow = true;
    group.add(leg);
  });

  // 4. Nacelle Head
  const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.3, 12), steelMat);
  nacelle.rotation.x = Math.PI / 2;
  nacelle.position.set(0, 7.0, -3.3);
  group.add(nacelle);

  // 5. Rotating Rotor Hub + 6 Blades
  const rotor = new THREE.Group();
  rotor.position.set(0, 7.0, -2.55);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), bladeMat);
  rotor.add(hub);

  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.2, 0.04), bladeMat);
    const angle = (i / 6) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 1.15, Math.sin(angle) * 1.15, 0);
    blade.rotation.z = angle - Math.PI / 2;
    blade.rotation.y = 0.24;
    blade.castShadow = true;
    rotor.add(blade);
  }
  group.add(rotor);

  return { group, rotor, waterGlowMat };
}

export function buildFarmBarn(): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xb64b35, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b443e, roughness: 0.7 });
  const siloMat = new THREE.MeshStandardMaterial({ color: 0xc9d0c8, roughness: 0.38, metalness: 0.5 });

  // Main barn body
  const body = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 10), wallMat);
  body.position.set(0, 2.1, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Pitched prism roof via ExtrudeGeometry
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-4.6, 0);
  roofShape.lineTo(4.6, 0);
  roofShape.lineTo(0, 2.6);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 10.6,
    bevelEnabled: false,
  });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 4.18, -5.3);
  roof.castShadow = true;
  group.add(roof);

  // Double white door trim
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.0, 0.2), trimMat);
  door.position.set(0, 1.5, 5.05);
  group.add(door);

  // Silo cylinder + dome
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 7.8, 18), siloMat);
  silo.position.set(5.6, 3.9, -2.0);
  silo.castShadow = true;
  group.add(silo);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    siloMat,
  );
  dome.position.set(5.6, 7.8, -2.0);
  group.add(dome);

  return group;
}
