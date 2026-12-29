export interface AutopilotInput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  goalX: number;
  goalZ: number;
  goalGround: number;
  localGround: number;
  route: Float32Array | null;
  routeI: number;
  isAir: boolean;
  isHeli: boolean;
  parkOffset: number;
  vmax: number;
  /** Optional positive left-hand lane offset in meters (Indonesian LHT). */
  laneOffset?: number;
  /** Optional signal stop flag when approaching a red APILL traffic light. */
  stopForSignal?: boolean;
}

export interface AutopilotOutput {
  ix: number;
  iy: number;
  climb: number;
  brake: boolean;
  sprint: boolean;
  arrived: boolean;
  targetX: number;
  targetZ: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const wrapAngle = (a: number): number => {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
};

/** Advance along a polyline route from routeI by dist meters */
export function lookAheadOnRoute(
  x: number,
  z: number,
  route: Float32Array,
  routeI: number,
  lookDist: number,
): { tx: number; tz: number; endDist: number } {
  const n = Math.floor(route.length / 2);
  if (n < 2) {
    return { tx: route[0] ?? x, tz: route[1] ?? z, endDist: 0 };
  }
  let i = Math.max(0, Math.min(n - 2, routeI));
  let ax = route[i * 2], az = route[i * 2 + 1];
  let bx = route[i * 2 + 2], bz = route[i * 2 + 3];
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  let cx = ax + dx * t, cz = az + dz * t;
  let rem = lookDist;
  let endDist = 0;

  while (i < n - 1) {
    const nx = route[i * 2 + 2], nz = route[i * 2 + 3];
    const seg = Math.hypot(nx - cx, nz - cz);
    if (seg >= rem) {
      const k = seg > 1e-4 ? rem / seg : 0;
      const tx = cx + (nx - cx) * k;
      const tz = cz + (nz - cz) * k;
      let tail = seg - rem;
      for (let j = i + 1; j < n - 1; j++) {
        tail += Math.hypot(route[j * 2 + 2] - route[j * 2], route[j * 2 + 3] - route[j * 2 + 1]);
      }
      return { tx, tz, endDist: tail + rem };
    }
    rem -= seg;
    endDist += seg;
    cx = nx;
    cz = nz;
    i++;
  }
  return { tx: cx, tz: cz, endDist };
}

/**
 * Pure autopilot steering & throttle controller.
 * Matches Game.ts yaw sign convention: positive ix turns RIGHT (decreases yaw).
 */
export function computeAutopilot(inp: AutopilotInput): AutopilotOutput {
  const goalDist = Math.hypot(inp.goalX - inp.x, inp.goalZ - inp.z);

  if (inp.isAir) {
    const arrived = goalDist < (inp.isHeli ? 18 : 26) && Math.abs(inp.speed) < 18;
    if (arrived) {
      return { ix: 0, iy: 0, climb: -0.4, brake: true, sprint: false, arrived: true, targetX: inp.goalX, targetZ: inp.goalZ };
    }
    const tgtYaw = Math.atan2(inp.goalX - inp.x, inp.goalZ - inp.z);
    const err = wrapAngle(tgtYaw - inp.yaw);
    const ix = clamp(-err * 1.9, -1, 1);

    const cruiseAlt = Math.max(inp.localGround + (inp.isHeli ? 42 : 70), inp.goalGround + (inp.isHeli ? 42 : 70), inp.isHeli ? 52 : 85);
    const approachAlt = inp.goalGround + inp.parkOffset + (inp.isHeli ? 6 : 12);
    const tgtAlt = goalDist > 120 ? cruiseAlt : approachAlt + ((goalDist / 120) * (cruiseAlt - approachAlt));
    const climb = clamp((tgtAlt - inp.y) * 0.12, -0.85, 0.95);

    const turnSlow = Math.max(0.35, 1 - Math.abs(err) * 0.45);
    const distSlow = goalDist < 120 ? clamp(goalDist / 120, 0.2, 1) : 1;
    const iy = clamp(turnSlow * distSlow, 0, 1);
    const sprint = goalDist > 260 && Math.abs(err) < 0.22;
    return { ix, iy, climb, brake: false, sprint, arrived: false, targetX: inp.goalX, targetZ: inp.goalZ };
  }

  // Land vehicle: follow OSM road route if available, else direct bearing
  const arrived = goalDist < 14;
  if (arrived) {
    return {
      ix: 0,
      iy: 0,
      climb: 0,
      brake: Math.abs(inp.speed) > 1.2,
      sprint: false,
      arrived: Math.abs(inp.speed) < 9,
      targetX: inp.goalX,
      targetZ: inp.goalZ,
    };
  }

  const lookDist = clamp(10 + Math.abs(inp.speed) * 0.65, 10, 26);
  const farDist = lookDist + 18;
  let tx = inp.goalX, tz = inp.goalZ, ftx = inp.goalX, ftz = inp.goalZ;
  let remDist = goalDist;
  if (inp.route && inp.route.length >= 4) {
    const la = lookAheadOnRoute(inp.x, inp.z, inp.route, inp.routeI, lookDist);
    const lf = lookAheadOnRoute(inp.x, inp.z, inp.route, inp.routeI, farDist);
    tx = la.tx; tz = la.tz; ftx = lf.tx; ftz = lf.tz;
    remDist = Math.max(goalDist, la.endDist);
    const lo = inp.laneOffset ?? 0;
    if (lo !== 0) {
      const dx = lf.tx - la.tx, dz = lf.tz - la.tz, len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len;
      // Left perpendicular vector matching Game.ts Indonesian LHT: (uz, -ux)
      tx += uz * lo;
      tz -= ux * lo;
    }
  }

  const tgtYaw = Math.atan2(tx - inp.x, tz - inp.z);
  const err = wrapAngle(tgtYaw - inp.yaw);
  const farYaw = Math.atan2(ftx - inp.x, ftz - inp.z);
  const farErr = Math.abs(wrapAngle(farYaw - inp.yaw));

  // Turn right (ix > 0) when err < 0; turn left (ix < 0) when err > 0
  const ix = clamp(-err * 2.15, -1, 1);

  if (inp.stopForSignal) {
    return { ix: ix * 0.35, iy: 0, climb: 0, brake: Math.abs(inp.speed) > 0.3, sprint: false, arrived: false, targetX: tx, targetZ: tz };
  }

  const curveMax = Math.max(Math.abs(err), farErr * 0.78);
  let targetSpeed = inp.vmax * 0.86;
  if (curveMax > 1.05) targetSpeed = Math.min(targetSpeed, 6.5);
  else if (curveMax > 0.6) targetSpeed = Math.min(targetSpeed, 10.5);
  else if (curveMax > 0.3) targetSpeed = Math.min(targetSpeed, 16.5);

  if (remDist < 48) {
    targetSpeed = Math.min(targetSpeed, Math.max(4.5, (remDist / 48) * 14));
  }

  const tooFast = inp.speed > targetSpeed + 2.5;
  const brake = tooFast;
  const iy = tooFast ? 0 : clamp((targetSpeed - inp.speed) * 0.28 + 0.35, 0.25, 1);
  const sprint = remDist > 160 && curveMax < 0.16 && inp.speed > inp.vmax * 0.72;

  return { ix, iy, climb: 0, brake, sprint, arrived: false, targetX: tx, targetZ: tz };
}
