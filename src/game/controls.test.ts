import test from "node:test";
import assert from "node:assert/strict";
import { GFX_PROFILES, resolveAutoPreset, stepDynamicRatio } from "./graphics";
import { clampOrigin, computeStickVector, followOrigin } from "./joystick";
import { SIGNAL_INTERSECTIONS, signalStateAt } from "./trafficLights";
import { VEHICLES, getVehicleSpec, stepAircraftVy } from "./vehicles";
import { MAJOR_MONUMENTS, isInsideMajorMonument } from "./monuments";
import { computeAutopilot, lookAheadOnRoute, wrapAngle } from "./autopilot";
import { TOLL_GATES, computeTollBarrierLift, isInsideTollPlaza, isTollCrossing, toGateLocal } from "./toll";
import { TOLL_SKIP_ROADS, canAgentUseRoad, checkTollRuleViolation, computeLaneOffset, computeTargetSpeed, isMotoTollRoad } from "./trafficRules";
import { UNDERPASS_BOX, UNDERPASS_FLOOR_Y, isInsideUnderpassClear, sampleUnderpassFloor } from "./underpass";
import {
  BYPASS_BUILDING_SETBACK,
  BYPASS_CARRIAGEWAY_WIDTH,
  computeBypassWidth,
  computeMedianWidth,
  isBypassRoad,
  isBypassSetbackViolation,
  pickBypassStorefrontKind,
  storefrontFrontClearance,
} from "./bypass";

test("graphics presets scale cleanly from low to realistic", () => {
  const order = [GFX_PROFILES.low, GFX_PROFILES.high, GFX_PROFILES.extreme, GFX_PROFILES.realistic];
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i].chunkRadius > order[i - 1].chunkRadius);
    assert.ok(order[i].treeRadius > order[i - 1].treeRadius);
    assert.ok(order[i].grassMax > order[i - 1].grassMax);
    assert.ok(order[i].maxAgents > order[i - 1].maxAgents);
    assert.ok(order[i].shadowSize >= order[i - 1].shadowSize);
    assert.ok(order[i].hiTexSize >= order[i - 1].hiTexSize);
  }
  assert.equal(GFX_PROFILES.low.shadows, false);
  assert.equal(GFX_PROFILES.low.postLevel, 0);
  assert.equal(GFX_PROFILES.high.shadowTrees, false);
  assert.equal(GFX_PROFILES.realistic.postLevel, 2);
  assert.equal(GFX_PROFILES.realistic.shadowSize, 4096);
});

test("resolveAutoPreset picks low for low-end phones and software WebGL", () => {
  assert.equal(resolveAutoPreset({ mobile: false, isSoftwareGl: true, deviceMemory: 16, cores: 12 }), "low");
  assert.equal(resolveAutoPreset({ mobile: true, isSoftwareGl: false, deviceMemory: 3, cores: 8 }), "low");
  assert.equal(resolveAutoPreset({ mobile: true, isSoftwareGl: false, deviceMemory: 4, cores: 8 }), "low");
  assert.equal(resolveAutoPreset({ mobile: true, isSoftwareGl: false, deviceMemory: 8, cores: 8 }), "high");
  assert.equal(resolveAutoPreset({ mobile: false, isSoftwareGl: false, deviceMemory: 16, cores: 8 }), "extreme");
});

test("stepDynamicRatio respects profile bounds", () => {
  const p = GFX_PROFILES.low;
  assert.ok(stepDynamicRatio(0.9, 20, p, 2) < 0.9);
  assert.equal(stepDynamicRatio(p.prMin, 15, p, 2), p.prMin);
  assert.ok(stepDynamicRatio(0.6, 60, p, 2) > 0.6);
  assert.equal(stepDynamicRatio(p.prMax, 60, p, 2), p.prMax);
});

test("computeStickVector applies smooth deadzone, curve, clamp, and sprint", () => {
  const inside = computeStickVector(4, 0, 56, 0.14);
  assert.equal(inside.x, 0);
  assert.equal(inside.y, 0);
  assert.equal(inside.mag, 0);
  assert.equal(inside.sprint, false);

  const mid = computeStickVector(0, -32, 56, 0.14, 1.35);
  assert.ok(mid.y < 0 && mid.y > -0.6);
  assert.equal(mid.sprint, false);
  assert.equal(Math.round(mid.ky), -32);

  const full = computeStickVector(120, 0, 56, 0.14, 1.35);
  assert.equal(Math.round(full.x * 100) / 100, 1);
  assert.equal(Math.round(full.kx), 56);
  assert.equal(full.sprint, true);
});

test("followOrigin pulls center smoothly only beyond slack radius", () => {
  assert.deepEqual(followOrigin(100, 100, 130, 100, 56, 1.12), { cx: 100, cy: 100 });
  const moved = followOrigin(100, 100, 200, 100, 56, 1.12);
  assert.ok(moved.cx > 100 && moved.cx < 200);
  assert.equal(moved.cy, 100);
});

test("signalStateAt cycles cleanly through green, yellow, and all-red with valid countdown", () => {
  const a0 = signalStateAt(0, 0, 0);
  const b0 = signalStateAt(0, 0, 1);
  assert.equal(a0.light, "green");
  assert.equal(b0.light, "red");
  assert.ok(a0.remain >= 1 && b0.remain >= 1);

  const ay = signalStateAt(21, 0, 0);
  const by = signalStateAt(21, 0, 1);
  assert.equal(ay.light, "yellow");
  assert.equal(by.light, "red");

  const ar = signalStateAt(23.5, 0, 0);
  const br = signalStateAt(23.5, 0, 1);
  assert.equal(ar.light, "red");
  assert.equal(br.light, "red");

  const bg = signalStateAt(26, 0, 1);
  const ag = signalStateAt(26, 0, 0);
  assert.equal(bg.light, "green");
  assert.equal(ag.light, "red");

  // Every configured Kuta Selatan intersection has at least 3 approaches
  assert.ok(SIGNAL_INTERSECTIONS.length >= 10);
  for (const s of SIGNAL_INTERSECTIONS) {
    assert.ok(s.dirs.length >= 3, `${s.id} must have >= 3 approaches`);
    assert.ok(s.radius >= 9 && s.radius <= 20, `${s.id} radius out of bounds`);
  }
});

test("garage vehicles include scooter, sports car, motogp, garuda jet, and helicopter", () => {
  const ids = VEHICLES.map((v) => v.id);
  assert.deepEqual(ids, ["scooter", "sports", "motogp", "garuda", "heli"]);
  assert.equal(getVehicleSpec("garuda").air, true);
  assert.equal(getVehicleSpec("heli").air, true);
  assert.equal(getVehicleSpec("sports").air, false);
  assert.equal(getVehicleSpec("motogp").air, false);
  assert.ok(getVehicleSpec("garuda").vmaxBoost > getVehicleSpec("sports").vmaxBoost);
  assert.ok(getVehicleSpec("motogp").vmax > getVehicleSpec("scooter").vmax);
  assert.equal(getVehicleSpec("unknown" as "scooter").id, "scooter");
});

test("stepAircraftVy climbs, descends, and hovers smoothly", () => {
  const up = stepAircraftVy(0, 1, 16, 0.05);
  assert.ok(up > 0 && up <= 16);
  const down = stepAircraftVy(up, -1, 16, 0.2);
  assert.ok(down < up);
  const hover = stepAircraftVy(10, 0, 16, 0.1);
  assert.ok(hover > 0 && hover < 10);
});

test("major monuments define valid clearing zones for all 3 statues", () => {
  const ids = MAJOR_MONUMENTS.map((m) => m.id);
  assert.deepEqual(ids, ["ngurah_rai", "gatotkaca", "nakula_sahadewa"]);
  for (const m of MAJOR_MONUMENTS) {
    assert.equal(isInsideMajorMonument(m.x, m.z), true);
    assert.equal(isInsideMajorMonument(m.x + m.clearR + 10, m.z), false);
    assert.ok(m.solidR > 2 && m.solidR < m.clearR);
  }
});

test("wrapAngle normalizes angles to [-pi, pi]", () => {
  assert.ok(Math.abs(wrapAngle(Math.PI * 2)) < 1e-6);
  assert.ok(Math.abs(wrapAngle(Math.PI * 1.5) + Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(wrapAngle(-Math.PI * 1.5) - Math.PI / 2) < 1e-6);
});

test("lookAheadOnRoute advances along polyline and reports remaining distance", () => {
  const route = new Float32Array([0, 0, 0, 50, 50, 50]);
  const a = lookAheadOnRoute(0, 10, route, 0, 20);
  assert.ok(Math.abs(a.tx) < 0.01 && Math.abs(a.tz - 30) < 0.01);
  assert.ok(Math.abs(a.endDist - 90) < 0.1);
  const b = lookAheadOnRoute(0, 40, route, 0, 25);
  assert.ok(b.tx > 10 && Math.abs(b.tz - 50) < 0.01);
});

test("computeAutopilot steers with Game.ts yaw sign, slows on turns, climbs in air, and arrives cleanly", () => {
  // Facing +Z (yaw = 0); target at (-30, +40) => atan2(-30, 40) < 0 => err < 0 => must turn RIGHT (ix > 0)
  const rightTurn = computeAutopilot({
    x: 0, y: 0, z: 0, yaw: 0, speed: 12,
    goalX: -30, goalZ: 40, goalGround: 0, localGround: 0,
    route: null, routeI: 0, isAir: false, isHeli: false, parkOffset: 0, vmax: 25,
  });
  assert.ok(rightTurn.ix > 0, `expected right steer ix > 0, got ${rightTurn.ix}`);
  assert.equal(rightTurn.arrived, false);

  // Sharp turn with high speed must brake
  const sharp = computeAutopilot({
    x: 0, y: 0, z: 0, yaw: 0, speed: 24,
    goalX: 25, goalZ: 2, goalGround: 0, localGround: 0,
    route: null, routeI: 0, isAir: false, isHeli: false, parkOffset: 0, vmax: 30,
  });
  assert.ok(sharp.ix < 0, `expected left steer ix < 0, got ${sharp.ix}`);
  assert.equal(sharp.brake, true);

  // Land arrival stops and marks arrived
  const landDone = computeAutopilot({
    x: 0, y: 0, z: 0, yaw: 0, speed: 3,
    goalX: 5, goalZ: 5, goalGround: 0, localGround: 0,
    route: null, routeI: 0, isAir: false, isHeli: false, parkOffset: 0, vmax: 25,
  });
  assert.equal(landDone.arrived, true);

  // Helicopter far away climbs toward cruise altitude and throttles forward
  const heliCruise = computeAutopilot({
    x: 0, y: 2, z: 0, yaw: 0, speed: 0,
    goalX: 0, goalZ: 500, goalGround: 10, localGround: 2,
    route: null, routeI: 0, isAir: true, isHeli: true, parkOffset: 0.05, vmax: 34,
  });
  assert.ok(heliCruise.climb > 0.5);
  assert.ok(heliCruise.iy > 0.8);
  assert.equal(heliCruise.arrived, false);
});

test("toll gate helpers lift barrier smoothly and detect crossings within roadway span", () => {
  assert.equal(computeTollBarrierLift(10), 1);
  assert.equal(computeTollBarrierLift(22), 1);
  assert.ok(computeTollBarrierLift(29) > 0.4 && computeTollBarrierLift(29) < 0.6);
  assert.equal(computeTollBarrierLift(40), 0);

  assert.equal(isTollCrossing(-2, 2, 0, 18), true);
  assert.equal(isTollCrossing(2, -1, -5, 18), true);
  assert.equal(isTollCrossing(-5, -1, 0, 18), false);
  assert.equal(isTollCrossing(-2, 2, 25, 18), false);
  assert.equal(isTollCrossing(null, 0, 0, 18), false);

  const g = TOLL_GATES[0];
  const [lx, lz] = toGateLocal(g, g.x + 5, g.z - 3);
  assert.ok(Math.abs(lx - 5) < 0.01 && Math.abs(lz + 3) < 0.01);
  assert.ok(TOLL_GATES.length === 3);
});

test("ngurah rai underpass floor samples tunnel, ramps, and preserves statue clearance", () => {
  const cx = (UNDERPASS_BOX.ax + UNDERPASS_BOX.bx) / 2;
  const cz = (UNDERPASS_BOX.az + UNDERPASS_BOX.bz) / 2;
  assert.equal(sampleUnderpassFloor(cx, cz), UNDERPASS_FLOOR_Y);
  assert.equal(isInsideUnderpassClear(cx, cz), true);

  // North ramp start connects near surface elevation (~5.75 m)
  const northStart = sampleUnderpassFloor(2522, -5372);
  assert.ok(northStart !== null && northStart > 5.0 && northStart < 6.5);

  // South ramp end connects near surface elevation (~6.35 m)
  const southEnd = sampleUnderpassFloor(2422, -5800);
  assert.ok(southEnd !== null && southEnd > 5.5 && southEnd < 7.0);

  // Patung I Gusti Ngurah Rai (2564, -5586) lies cleanly outside the carved corridor
  assert.equal(sampleUnderpassFloor(2564, -5586), null);
  assert.equal(isInsideUnderpassClear(2564, -5586), false);

  // Distant point returns null
  assert.equal(sampleUnderpassFloor(0, 0), null);
});

test("isInsideTollPlaza matches all 3 Gerbang Tol canopies and rejects distant or wrong-altitude points", () => {
  for (const g of TOLL_GATES) {
    assert.equal(isInsideTollPlaza(g.x, g.y, g.z), true, `${g.id} center must be inside plaza`);
    assert.equal(isInsideTollPlaza(g.x, g.y + 5, g.z), false, `${g.id} wrong altitude must be excluded`);
    assert.equal(isInsideTollPlaza(g.x + 200, g.y, g.z + 200), false, `${g.id} distant point must be excluded`);
  }
});

test("trafficRules enforces Indonesian (Bali) LHT lanes, dedicated toll motorcycle decks, and speed limits", () => {
  // Exact OSM motorcycle toll lanes
  for (const id of [2385, 2386, 1652, 1767]) {
    assert.equal(isMotoTollRoad(id, { c: 0, lanes: 1 }), true);
  }
  assert.equal(isMotoTollRoad(1645, { c: 0, lanes: 2 }), false);
  assert.equal(isMotoTollRoad(1651, { c: 0, lanes: 2 }), false);

  // Access separation
  assert.equal(canAgentUseRoad(true, false, 2386, { c: 0, br: true, w: 4, lanes: 1 }), false);
  assert.equal(canAgentUseRoad(false, false, 2386, { c: 0, br: true, w: 4, lanes: 1 }), true);
  assert.equal(canAgentUseRoad(true, false, 1645, { c: 0, br: true, w: 8, lanes: 2 }), true);
  assert.equal(canAgentUseRoad(false, false, 1645, { c: 0, br: true, w: 8, lanes: 2 }), false);
  assert.equal(canAgentUseRoad(false, true, 1645, { c: 0, br: true, w: 8, lanes: 2 }), false);
  for (const skip of TOLL_SKIP_ROADS) {
    assert.equal(canAgentUseRoad(true, false, skip, { c: 0, br: true, w: 8, lanes: 2 }), false);
    assert.equal(canAgentUseRoad(false, false, skip, { c: 0, br: true, w: 8, lanes: 2 }), false);
  }

  // Positive offset = LEFT side of travel direction
  const carOff = computeLaneOffset(8, false, false, false, true, false, 0.5);
  const motoOff = computeLaneOffset(8, false, false, false, false, false, 0.5);
  assert.ok(carOff > 0, `expected positive LEFT offset for car, got ${carOff}`);
  assert.ok(motoOff > carOff, `expected motorcycle further LEFT than car (${motoOff} vs ${carOff})`);

  // Speed limits on Tol Bali Mandara & plaza slowdown
  assert.ok(computeTargetSpeed(0, false, false, true, 1, false) <= 11.1);
  assert.ok(computeTargetSpeed(0, true, false, false, 1, false) <= 22.2);
  assert.ok(computeTargetSpeed(0, true, false, false, 1, true) <= 5.0);

  // Violation checks
  assert.equal(checkTollRuleViolation(2386, { c: 0, ow: true, lanes: 1 }, 0, 0, false, 10), "none");
  assert.equal(checkTollRuleViolation(2386, { c: 0, ow: true, lanes: 1 }, Math.PI, 0, false, 10), "wrong-way");
  assert.equal(checkTollRuleViolation(1645, { c: 0, ow: true, lanes: 2 }, 0, 0, false, 10), "moto-in-car-lane");
  assert.equal(checkTollRuleViolation(2386, { c: 0, ow: true, lanes: 1 }, 0, 0, true, 10), "car-in-moto-lane");
  assert.equal(checkTollRuleViolation(1645, { c: 0, ow: true, lanes: 2 }, 0, 0, true, 1), "none");
});

test("computeAutopilot shifts target LEFT for LHT laneOffset and brakes on red traffic signal", () => {
  const route = new Float32Array([0, 0, 0, 100, 0, 200]);
  const center = computeAutopilot({
    x: 0, y: 0, z: 0, yaw: 0, speed: 10,
    goalX: 0, goalZ: 200, goalGround: 0, localGround: 0,
    route, routeI: 0, isAir: false, isHeli: false, parkOffset: 0, vmax: 20,
    laneOffset: 0,
  });
  const left = computeAutopilot({
    x: 0, y: 0, z: 0, yaw: 0, speed: 10,
    goalX: 0, goalZ: 200, goalGround: 0, localGround: 0,
    route, routeI: 0, isAir: false, isHeli: false, parkOffset: 0, vmax: 20,
    laneOffset: 2.0,
  });
  // Moving +Z (south), LEFT is +X
  assert.ok(left.targetX > center.targetX + 1.5, `expected LEFT shift +X (${left.targetX} vs ${center.targetX})`);

  const red = computeAutopilot({
    x: 0, y: 0, z: 0, yaw: 0, speed: 10,
    goalX: 0, goalZ: 200, goalGround: 0, localGround: 0,
    route, routeI: 0, isAir: false, isHeli: false, parkOffset: 0, vmax: 20,
    stopForSignal: true,
  });
  assert.equal(red.iy, 0);
  assert.equal(red.brake, true);
});

test("clampOrigin keeps floating joystick strictly inside control zone bounds", () => {
  assert.deepEqual(clampOrigin(80, 620, 48, 120, 560, 720), { cx: 80, cy: 620 });
  assert.deepEqual(clampOrigin(80, 120, 48, 120, 560, 720), { cx: 80, cy: 560 });
  assert.deepEqual(clampOrigin(10, 900, 48, 120, 560, 720), { cx: 48, cy: 720 });
  assert.deepEqual(clampOrigin(240, 300, 48, 120, 560, 720), { cx: 120, cy: 560 });
});

test("bypass helpers enforce 2.5x carriageway width, median bounds, >= 2 m setback, and storefront cycle", () => {
  assert.equal(isBypassRoad({ c: 1, br: false, ow: true }, "Jalan Bypass Ngurah Rai"), true);
  assert.equal(isBypassRoad({ c: 1, br: false, ow: true }, "Jalan By Pass Nusa Dua"), true);
  assert.equal(isBypassRoad({ c: 1, br: true, ow: true }, "Jalan Bypass Ngurah Rai"), false);
  assert.equal(isBypassRoad({ c: 3, br: false, ow: true }, "Jalan Bypass Ngurah Rai"), false);
  assert.equal(isBypassRoad({ c: 1, br: false, ow: false }, "Jalan Uluwatu"), false);

  assert.equal(computeBypassWidth(6.72), BYPASS_CARRIAGEWAY_WIDTH);
  assert.equal(computeBypassWidth(10.5), 10.5);

  assert.equal(isBypassSetbackViolation(5.9, 8.0), true);
  assert.equal(isBypassSetbackViolation(6.0, 8.0), false);
  assert.equal(isBypassSetbackViolation(8.0, 8.0), false);

  const mw = computeMedianWidth(9.8, 8.0);
  assert.ok(mw !== null && Math.abs(mw - 1.8) < 0.01);
  assert.equal(computeMedianWidth(5.0, 8.0), null);
  assert.equal(computeMedianWidth(20.0, 8.0), null);

  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const kind = pickBypassStorefrontKind(i);
    seen.add(kind);
    assert.ok(storefrontFrontClearance(8.0, kind) >= BYPASS_BUILDING_SETBACK, `${kind} front clearance < 2m`);
  }
  assert.equal(seen.size, 6);
  for (const req of ["alfamart", "indomaret", "pertamina", "bca", "ruko", "ruko-resto"]) {
    assert.ok(seen.has(req), `missing storefront kind: ${req}`);
  }
});

