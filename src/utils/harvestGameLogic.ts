export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type HazardPolicy = 'chaser' | 'patrol' | 'orbiter';

export interface CropPlotState {
  id: number;
  x: number;
  z: number;
  radius: number;
  hydration: number; // 0 to 100
  irrigated: boolean;
}

export interface HazardEntityState {
  id: number;
  policy: HazardPolicy;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  homeX: number;
  homeZ: number;
  phase: number;
  telegraphTimer: number; // >0 means visible warning before dash/burst
  activeSpeed: number;
}

export interface TractorPlayerState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  water: number; // 0 to 100
  hp: number; // 0 to 3
  maxHp: number;
  invulnTimer: number;
  sprayCooldown: number;
}

export interface HarvestWorldState {
  phase: GamePhase;
  level: number;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  elapsedTime: number;
  cropsIrrigatedTotal: number;
  hitstopTimer: number;
  shakeTrauma: number;
  player: TractorPlayerState;
  wellPos: { x: number; z: number; radius: number };
  crops: CropPlotState[];
  hazards: HazardEntityState[];
}

export interface HarvestInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprayPressed: boolean;
}

export interface StepEvents {
  irrigatedPlot: boolean;
  refilledWater: boolean;
  tookDamage: boolean;
  sprayed: boolean;
  levelCleared: boolean;
  defeated: boolean;
}

export const WORLD_RADIUS = 38;

export function groundHeightAt(x: number, z: number): number {
  const distSq = x * x + z * z;
  const rimBlend = Math.max(0, (Math.sqrt(distSq) - 30) * 0.08);
  const gentleRoll = Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.25;
  return gentleRoll + rimBlend;
}

export function createLevelWorld(
  level: number,
  carryScore = 0,
  bestScore = 0,
  carryCrops = 0,
): HarvestWorldState {
  const safeLevel = Math.max(1, Math.min(10, Math.round(level)));
  const cropCount = Math.min(10, 4 + safeLevel * 2);
  const crops: CropPlotState[] = [];

  for (let i = 0; i < cropCount; i++) {
    const angle = (i / cropCount) * Math.PI * 2 + safeLevel * 0.35;
    const ringRadius = 11 + (i % 2) * 8.5;
    crops.push({
      id: i,
      x: Math.cos(angle) * ringRadius,
      z: Math.sin(angle) * ringRadius,
      radius: 2.6,
      hydration: 0,
      irrigated: false,
    });
  }

  // 3 genuinely distinct enemy/hazard policies: Chaser, Patrol, Orbiter
  const hazardSpeedScale = 1 + (safeLevel - 1) * 0.16;
  const hazards: HazardEntityState[] = [
    {
      id: 0,
      policy: 'chaser',
      x: -18,
      z: -16,
      vx: 0,
      vz: 0,
      radius: 1.45,
      homeX: -18,
      homeZ: -16,
      phase: 0,
      telegraphTimer: 0,
      activeSpeed: 4.3 * hazardSpeedScale,
    },
    {
      id: 1,
      policy: 'patrol',
      x: 16,
      z: -12,
      vx: 0,
      vz: 0,
      radius: 1.55,
      homeX: 16,
      homeZ: 0,
      phase: 0.4,
      telegraphTimer: 0,
      activeSpeed: 5.5 * hazardSpeedScale,
    },
    {
      id: 2,
      policy: 'orbiter',
      x: 0,
      z: 20,
      vx: 0,
      vz: 0,
      radius: 1.65,
      homeX: 0,
      homeZ: 0,
      phase: 1.2,
      telegraphTimer: 0,
      activeSpeed: 4.8 * hazardSpeedScale,
    },
  ];

  if (safeLevel >= 2) {
    hazards.push({
      id: 3,
      policy: 'patrol',
      x: -16,
      z: 14,
      vx: 0,
      vz: 0,
      radius: 1.55,
      homeX: -16,
      homeZ: 0,
      phase: 2.1,
      telegraphTimer: 0,
      activeSpeed: 5.8 * hazardSpeedScale,
    });
  }

  if (safeLevel >= 3) {
    hazards.push({
      id: 4,
      policy: 'chaser',
      x: 20,
      z: 18,
      vx: 0,
      vz: 0,
      radius: 1.45,
      homeX: 20,
      homeZ: 18,
      phase: 3.1,
      telegraphTimer: 0,
      activeSpeed: 4.7 * hazardSpeedScale,
    });
  }

  return {
    phase: 'playing',
    level: safeLevel,
    score: carryScore,
    bestScore: Math.max(bestScore, carryScore),
    combo: 1,
    comboTimer: 0,
    elapsedTime: 0,
    cropsIrrigatedTotal: carryCrops,
    hitstopTimer: 0,
    shakeTrauma: 0,
    player: {
      x: 0,
      z: 5.5,
      heading: 0,
      speed: 0,
      water: 100,
      hp: 3,
      maxHp: 3,
      invulnTimer: 1.0,
      sprayCooldown: 0,
    },
    wellPos: { x: 0, z: -2.5, radius: 4.0 },
    crops,
    hazards,
  };
}

export function stepHarvestWorld(
  world: HarvestWorldState,
  input: HarvestInputState,
  rawDt: number,
): StepEvents {
  const events: StepEvents = {
    irrigatedPlot: false,
    refilledWater: false,
    tookDamage: false,
    sprayed: false,
    levelCleared: false,
    defeated: false,
  };

  if (world.phase !== 'playing') return events;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 1.8);

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return events;
  }

  world.elapsedTime += dt;
  const p = world.player;

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.sprayCooldown > 0) p.sprayCooldown = Math.max(0, p.sprayCooldown - dt);
  if (world.comboTimer > 0) {
    world.comboTimer = Math.max(0, world.comboTimer - dt);
    if (world.comboTimer === 0) world.combo = 1;
  }

  // Tractor driving physics
  const accel = 22;
  const maxFwd = 11.5;
  const maxRev = -5.5;
  const turnRate = 2.6;

  if (input.forward) {
    p.speed = Math.min(maxFwd, p.speed + accel * dt);
  } else if (input.backward) {
    p.speed = Math.max(maxRev, p.speed - accel * dt);
  } else {
    const drag = Math.exp(-5.5 * dt);
    p.speed *= drag;
    if (Math.abs(p.speed) < 0.05) p.speed = 0;
  }

  const steerDir = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  if (steerDir !== 0) {
    const speedFactor = Math.abs(p.speed) > 0.3 ? Math.sign(p.speed) : 1;
    p.heading += steerDir * turnRate * speedFactor * dt;
  }

  p.x += Math.sin(p.heading) * p.speed * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;

  // Keep tractor inside valley perimeter
  const distFromCenter = Math.hypot(p.x, p.z);
  const maxR = WORLD_RADIUS - 2;
  if (distFromCenter > maxR) {
    const scale = maxR / distFromCenter;
    p.x *= scale;
    p.z *= scale;
    p.speed *= 0.4;
  }

  // Well water refill
  const distWell = Math.hypot(p.x - world.wellPos.x, p.z - world.wellPos.z);
  if (distWell <= world.wellPos.radius && p.water < 100) {
    const before = p.water;
    p.water = Math.min(100, p.water + 48 * dt);
    if (Math.floor(p.water / 25) > Math.floor(before / 25) || p.water === 100) {
      events.refilledWater = true;
    }
  }

  // Water spray action (edge-triggered or held with cooldown)
  if (input.sprayPressed && p.sprayCooldown <= 0 && p.water >= 10) {
    p.sprayCooldown = 0.28;
    p.water = Math.max(0, p.water - 12);
    events.sprayed = true;

    for (const plot of world.crops) {
      if (plot.irrigated) continue;
      const d = Math.hypot(p.x - plot.x, p.z - plot.z);
      if (d <= plot.radius + 3.2) {
        plot.hydration = Math.min(100, plot.hydration + 55);
        if (plot.hydration >= 100) {
          plot.irrigated = true;
          world.cropsIrrigatedTotal += 1;
          const pts = 100 * world.combo;
          world.score += pts;
          world.bestScore = Math.max(world.bestScore, world.score);
          world.combo = Math.min(5, world.combo + 1);
          world.comboTimer = 8.0;
          events.irrigatedPlot = true;
        }
      }
    }
  }

  // Check Victory
  if (world.crops.every((c) => c.irrigated)) {
    world.score += 250 * world.level;
    world.bestScore = Math.max(world.bestScore, world.score);
    world.phase = 'victory';
    events.levelCleared = true;
    return events;
  }

  // Update 3 distinct hazard AI policies
  for (const h of world.hazards) {
    h.phase += dt;
    if (h.policy === 'chaser') {
      const dx = p.x - h.x;
      const dz = p.z - h.z;
      const dist = Math.hypot(dx, dz) || 1;
      // Opening 10s grace + telegraph before lunging when within 9m
      if (world.elapsedTime < 3.0) {
        h.x += Math.cos(h.phase) * 1.4 * dt;
        h.z += Math.sin(h.phase) * 1.4 * dt;
      } else if (dist < 9.0 && h.telegraphTimer <= 0 && Math.sin(h.phase * 1.7) > 0.85) {
        h.telegraphTimer = 0.45;
      } else if (h.telegraphTimer > 0) {
        h.telegraphTimer = Math.max(0, h.telegraphTimer - dt);
        h.vx = (dx / dist) * h.activeSpeed * 1.35;
        h.vz = (dz / dist) * h.activeSpeed * 1.35;
      } else {
        h.vx = (dx / dist) * h.activeSpeed * 0.68;
        h.vz = (dz / dist) * h.activeSpeed * 0.68;
        h.x += h.vx * dt;
        h.z += h.vz * dt;
      }
    } else if (h.policy === 'patrol') {
      // Sweeps back and forth along Z lane around homeX
      const laneZ = Math.sin(h.phase * 0.95) * 20;
      const targetZ = h.homeZ + laneZ;
      const dz = targetZ - h.z;
      h.vz = Math.sign(dz) * Math.min(h.activeSpeed, Math.abs(dz) * 4);
      h.z += h.vz * dt;
      h.x = h.homeX + Math.sin(h.phase * 1.8) * 2.5;
    } else {
      // Orbiter: wide circular sweeping whirlwind around farm valley
      const orbitR = 14 + Math.sin(h.phase * 0.7) * 5.5;
      const angle = h.phase * (h.activeSpeed / 15);
      const nx = Math.cos(angle) * orbitR;
      const nz = Math.sin(angle) * orbitR;
      h.vx = (nx - h.x) / Math.max(dt, 0.001);
      h.vz = (nz - h.z) / Math.max(dt, 0.001);
      h.x = nx;
      h.z = nz;
    }

    // Check collision with tractor
    const hitDist = Math.hypot(p.x - h.x, p.z - h.z);
    if (hitDist < h.radius + 1.45 && p.invulnTimer <= 0) {
      p.hp = Math.max(0, p.hp - 1);
      p.invulnTimer = 1.6;
      world.hitstopTimer = 0.06;
      world.shakeTrauma = 1.0;
      world.combo = 1;
      events.tookDamage = true;

      // Knockback impulse away from hazard
      const nx = (p.x - h.x) / (hitDist || 1);
      const nz = (p.z - h.z) / (hitDist || 1);
      p.x += nx * 2.2;
      p.z += nz * 2.2;
      p.speed = -2.5;

      if (p.hp <= 0) {
        world.phase = 'gameover';
        events.defeated = true;
        return events;
      }
    }
  }

  return events;
}
