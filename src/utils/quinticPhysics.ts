export interface ProfileParams {
  distance: number; // meters
  cruiseSpeed: number; // m/s
  ta: number; // accel transition duration (s)
  tb: number; // braking transition duration (s)
}

export interface SamplePoint {
  t: number;
  v: number; // m/s
  a: number; // m/s²
  j: number; // m/s³
  x: number; // m
}

export interface ProfileMetrics {
  totalTime: number;
  tc: number; // cruise duration (s)
  maxAccel: number;
  maxDecel: number;
  maxJerk: number;
  rmsAccel: number;
  rmsJerk: number;
  kineticEnergyKwh: number;
  tractionEnergyKwh: number;
  regenMinKwh: number;
  regenMaxKwh: number;
  netMinKwh: number;
  netMaxKwh: number;
  samples: SamplePoint[];
  effectiveTa: number;
  effectiveTb: number;
  effectiveV: number;
}

// Effective loaded mass from Slide 5 (published AALRT rolling-stock data)
export const EFFECTIVE_MASS_KG = 63640;
export const REGEN_ETA_MIN = 0.2564;
export const REGEN_ETA_MAX = 0.2941;

// Exact canonical parameters from Slides 4, 5, 7, 8 (Abo Junction – Saris, D = 621.45 m)
export const BASELINE_PARAMS: ProfileParams = {
  distance: 621.45,
  cruiseSpeed: 10.894,
  ta: 27.494,
  tb: 23.909,
};

export const COMFORT_PARAMS: ProfileParams = {
  distance: 621.45,
  cruiseSpeed: 7.779,
  ta: 31.976,
  tb: 31.976,
};

/** Quintic polynomial f(u) = 10u³ - 15u⁴ + 6u⁵ */
export function quintic(u: number): number {
  const u3 = u * u * u;
  return u3 * (10 + u * (-15 + 6 * u));
}

/** First derivative f'(u) = 30u² - 60u³ + 30u⁴ */
export function quinticPrime(u: number): number {
  const u2 = u * u;
  return 30 * u2 * (1 - 2 * u + u2);
}

/** Second derivative f''(u) = 60u - 180u² + 120u³ */
export function quinticSecond(u: number): number {
  return 60 * u * (1 - 3 * u + 2 * u * u);
}

/**
 * Evaluates a C² smooth quintic velocity profile covering exact distance D.
 * Since ∫₀¹ f(u) du = 0.5, total distance is D = 0.5·V·ta + V·tc + 0.5·V·tb.
 * If ta + tb would exceed the distance budget at V, V is capped or transitions scaled smoothly.
 */
export function computeQuinticProfile(params: ProfileParams, steps = 400): ProfileMetrics {
  const D = Math.max(100, params.distance);
  let V = Math.max(2, params.cruiseSpeed);
  let ta = Math.max(4, params.ta);
  let tb = Math.max(4, params.tb);

  // If zero-cruise distance exceeds D, scale transition times down symmetrically so tc >= 0
  const minTransitionDist = 0.5 * V * (ta + tb);
  if (minTransitionDist > D) {
    const scale = D / minTransitionDist;
    ta *= scale;
    tb *= scale;
  }

  const tc = Math.max(0, (D - 0.5 * V * (ta + tb)) / V);
  const T = ta + tc + tb;

  const samples: SamplePoint[] = [];
  let sumA2 = 0;
  let sumJ2 = 0;
  let maxA = 0;
  let maxDecel = 0;
  let maxJ = 0;
  let tractionJoules = 0;
  let x = 0;
  const dt = T / steps;

  // Davis-type rolling + aerodynamic resistance calibrated to Slide 8 traction energy
  // (Baseline Et = 1.669 kWh, Comfort Et = 0.921 kWh at Me = 63,640 kg)
  const fr = (v: number) => 905 + 34.03 * v * v;

  let prevV = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    let v = 0;
    let a = 0;
    let j = 0;

    if (t <= ta) {
      const u = t / ta;
      v = V * quintic(u);
      a = (V / ta) * quinticPrime(u);
      j = (V / (ta * ta)) * quinticSecond(u);
    } else if (t <= ta + tc) {
      v = V;
      a = 0;
      j = 0;
    } else {
      const u = Math.min(1, (t - ta - tc) / tb);
      v = V * (1 - quintic(u));
      a = -(V / tb) * quinticPrime(u);
      j = -(V / (tb * tb)) * quinticSecond(u);
    }

    if (i > 0) {
      x += 0.5 * (prevV + v) * dt;
      const force = EFFECTIVE_MASS_KG * a + fr(v);
      const power = force * v;
      if (power > 0) {
        tractionJoules += power * dt;
      }
      sumA2 += a * a;
      sumJ2 += j * j;
    }
    prevV = v;

    if (a > maxA) maxA = a;
    if (-a > maxDecel) maxDecel = -a;
    if (Math.abs(j) > maxJ) maxJ = Math.abs(j);

    samples.push({ t, v, a, j, x });
  }

  const rmsAccel = Math.sqrt(sumA2 / steps);
  const rmsJerk = Math.sqrt(sumJ2 / steps);

  const kineticEnergyKwh = (0.5 * EFFECTIVE_MASS_KG * V * V) / 3_600_000;
  const tractionEnergyKwh = tractionJoules / 3_600_000;
  const regenMinKwh = REGEN_ETA_MIN * kineticEnergyKwh;
  const regenMaxKwh = REGEN_ETA_MAX * kineticEnergyKwh;

  return {
    totalTime: T,
    tc,
    maxAccel: maxA,
    maxDecel,
    maxJerk: maxJ,
    rmsAccel,
    rmsJerk,
    kineticEnergyKwh,
    tractionEnergyKwh,
    regenMinKwh,
    regenMaxKwh,
    netMinKwh: Math.max(0, tractionEnergyKwh - regenMaxKwh),
    netMaxKwh: Math.max(0, tractionEnergyKwh - regenMinKwh),
    samples,
    effectiveTa: ta,
    effectiveTb: tb,
    effectiveV: V,
  };
}

/** Sample velocity/accel/jerk at arbitrary time t using exact closed-form quintic equation */
export function sampleAtTime(metrics: ProfileMetrics, t: number): { v: number; a: number; j: number; x: number; phase: 'Acceleration' | 'Cruise' | 'Braking' | 'Stopped' } {
  const { effectiveTa: ta, effectiveTb: tb, effectiveV: V, tc, totalTime: T } = metrics;
  if (t <= 0) return { v: 0, a: 0, j: 0, x: 0, phase: 'Stopped' };
  if (t >= T) return { v: 0, a: 0, j: 0, x: metrics.samples[metrics.samples.length - 1]?.x ?? 0, phase: 'Stopped' };

  // Find closest precomputed sample for x
  const ratio = t / T;
  const idx = Math.min(metrics.samples.length - 1, Math.floor(ratio * (metrics.samples.length - 1)));
  const x = metrics.samples[idx].x;

  if (t <= ta) {
    const u = t / ta;
    return {
      v: V * quintic(u),
      a: (V / ta) * quinticPrime(u),
      j: (V / (ta * ta)) * quinticSecond(u),
      x,
      phase: 'Acceleration',
    };
  }
  if (t <= ta + tc) {
    return { v: V, a: 0, j: 0, x, phase: 'Cruise' };
  }
  const u = Math.min(1, (t - ta - tc) / tb);
  return {
    v: V * (1 - quintic(u)),
    a: -(V / tb) * quinticPrime(u),
    j: -(V / (tb * tb)) * quinticSecond(u),
    x,
    phase: 'Braking',
  };
}
