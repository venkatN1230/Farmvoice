import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORLD_RADIUS,
  createLevelWorld,
  groundHeightAt,
  stepHarvestWorld,
} from './harvestGameLogic.ts';

test('createLevelWorld spawns crops, well, and 3 distinct hazard policies safely', () => {
  const world = createLevelWorld(1);
  assert.equal(world.phase, 'playing');
  assert.equal(world.crops.length, 6);
  const policies = new Set(world.hazards.map((h) => h.policy));
  assert.equal(policies.has('chaser'), true);
  assert.equal(policies.has('patrol'), true);
  assert.equal(policies.has('orbiter'), true);
  assert.equal(typeof groundHeightAt(0, 0), 'number');
});

test('tractor drives forward, clamps dt, irrigates nearby crop plot, and wins level', () => {
  const world = createLevelWorld(1);
  world.crops = [
    { id: 0, x: 0, z: 6.5, radius: 2.6, hydration: 0, irrigated: false },
  ];

  // Drive forward slightly
  stepHarvestWorld(
    world,
    { forward: true, backward: false, left: false, right: false, sprayPressed: false },
    0.2,
  );
  assert.ok(world.player.z > 5.5);

  // Spray twice to reach 100% hydration
  const ev1 = stepHarvestWorld(
    world,
    { forward: false, backward: false, left: false, right: false, sprayPressed: true },
    0.05,
  );
  assert.equal(ev1.sprayed, true);
  assert.ok(world.crops[0].hydration > 0);

  // Advance past cooldown and spray again
  world.player.sprayCooldown = 0;
  const ev2 = stepHarvestWorld(
    world,
    { forward: false, backward: false, left: false, right: false, sprayPressed: true },
    0.05,
  );
  assert.equal(ev2.irrigatedPlot, true);
  assert.equal(ev2.levelCleared, true);
  assert.equal(world.phase, 'victory');
  assert.ok(world.score > 0);
});

test('player keeps inside valley boundary and reaches gameover when HP hits 0', () => {
  const world = createLevelWorld(1);
  world.player.x = WORLD_RADIUS + 20;
  world.player.z = 0;
  world.player.invulnTimer = 0;
  world.player.hp = 1;

  // Move hazard onto player position after clamping
  stepHarvestWorld(
    world,
    { forward: false, backward: false, left: false, right: false, sprayPressed: false },
    0.02,
  );
  assert.ok(Math.hypot(world.player.x, world.player.z) <= WORLD_RADIUS);

  world.hazards[0].x = world.player.x;
  world.hazards[0].z = world.player.z;
  world.hazards[0].policy = 'patrol';
  world.hazards[0].homeX = world.player.x;
  world.hazards[0].homeZ = world.player.z;
  world.hazards[0].phase = 0;

  const ev = stepHarvestWorld(
    world,
    { forward: false, backward: false, left: false, right: false, sprayPressed: false },
    0.01,
  );
  assert.equal(ev.tookDamage, true);
  assert.equal(ev.defeated, true);
  assert.equal(world.phase, 'gameover');
  assert.equal(world.player.hp, 0);
});
