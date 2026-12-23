import { useMemo, useState } from 'react';
import {
  BASELINE_PARAMS,
  COMFORT_PARAMS,
  computeQuinticProfile,
  sampleAtTime,
} from '../utils/quinticPhysics';

export type CurveMetric = 'v' | 'a' | 'j';

const METRIC_META: Record<CurveMetric, { label: string; unit: string; minY: number; maxY: number; ticks: number[] }> = {
  v: { label: 'Velocity v(t)', unit: 'm/s', minY: 0, maxY: 11.5, ticks: [0, 2, 4, 6, 8, 10] },
  a: { label: 'Acceleration a(t)', unit: 'm/s²', minY: -0.95, maxY: 0.95, ticks: [-0.8, -0.4, 0, 0.4, 0.8] },
  j: { label: 'Jerk j(t)', unit: 'm/s³', minY: -0.13, maxY: 0.13, ticks: [-0.1, -0.05, 0, 0.05, 0.1] },
};

export function VelocityComparisonChart() {
  const [metric, setMetric] = useState<CurveMetric>('v');
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  const baseline = useMemo(() => computeQuinticProfile(BASELINE_PARAMS, 240), []);
  const comfort = useMemo(() => computeQuinticProfile(COMFORT_PARAMS, 240), []);

  const meta = METRIC_META[metric];
  const width = 680;
  const height = 430;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxX = 120;

  const toX = (t: number) => padL + (t / maxX) * plotW;
  const toY = (val: number) => padT + ((meta.maxY - val) / (meta.maxY - meta.minY)) * plotH;

  const buildPath = (samples: typeof baseline.samples) => {
    const pts = samples.map((s) => `${toX(s.t).toFixed(1)},${toY(s[metric]).toFixed(1)}`);
    // Extend flat zero segment to t=120 for velocity/accel/jerk clarity like PDF
    const lastT = samples[samples.length - 1].t;
    if (lastT < maxX) {
      pts.push(`${toX(lastT).toFixed(1)},${toY(0).toFixed(1)}`);
      pts.push(`${toX(maxX).toFixed(1)},${toY(0).toFixed(1)}`);
    }
    return `M ${pts.join(' L ')}`;
  };

  const basePath = useMemo(() => buildPath(baseline.samples), [baseline, metric]);
  const comfortPath = useMemo(() => buildPath(comfort.samples), [comfort, metric]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const t = ((relX - padL) / plotW) * maxX;
    if (t >= 0 && t <= maxX) {
      setHoverTime(t);
    } else {
      setHoverTime(null);
    }
  };

  const baseHover = hoverTime !== null ? sampleAtTime(baseline, hoverTime) : null;
  const comfortHover = hoverTime !== null ? sampleAtTime(comfort, hoverTime) : null;

  return (
    <div className="flex flex-col w-full h-full">
      {/* Legend + Metric switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#DCE7E6]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-[2.5px] bg-[#CFE0DD] inline-block rounded-full" />
            Comfort-priority <span className="font-mono-data opacity-80">(V=7.78 m/s, T=111.86 s)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-[2.5px] bg-[#F05A22] inline-block rounded-full" />
            Baseline <span className="font-mono-data opacity-80">(V=10.89 m/s, T=82.75 s)</span>
          </span>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#062E36] border border-[#CFE0DD]/15 no-print">
          {(['v', 'a', 'j'] as CurveMetric[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metric === m
                  ? 'bg-[#F05A22] text-white'
                  : 'text-[#B8CECC] hover:text-white'
              }`}
            >
              {m === 'v' ? 'Speed' : m === 'a' ? 'Accel' : 'Jerk'}
            </button>
          ))}
        </div>
      </div>

      {/* Main SVG Plot */}
      <div className="relative flex-1 min-h-0">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverTime(null)}
          role="img"
          aria-label={`Comparison chart of Baseline and Comfort-priority ${meta.label}`}
        >
          {/* Dashed coordinate grid matching Slide 7 PDF */}
          {Array.from({ length: 25 }, (_, i) => i * 5).map((tx) => (
            <line
              key={`vx-${tx}`}
              x1={toX(tx)}
              y1={padT}
              x2={toX(tx)}
              y2={padT + plotH}
              stroke="#B8CECC"
              strokeOpacity="0.18"
              strokeDasharray="3 4"
            />
          ))}

          {meta.ticks.map((ty) => (
            <g key={`hy-${ty}`}>
              <line
                x1={padL}
                y1={toY(ty)}
                x2={padL + plotW}
                y2={toY(ty)}
                stroke={ty === 0 ? '#DCE7E6' : '#B8CECC'}
                strokeOpacity={ty === 0 ? 0.42 : 0.18}
                strokeDasharray={ty === 0 ? undefined : '3 4'}
              />
              <text
                x={padL - 8}
                y={toY(ty) + 4}
                textAnchor="end"
                fill="#C8DAD8"
                fontSize="11.5"
                className="font-mono-data"
              >
                {ty}
              </text>
            </g>
          ))}

          {/* X-axis ticks */}
          {Array.from({ length: 25 }, (_, i) => i * 5).map((tx) => (
            <text
              key={`xl-${tx}`}
              x={toX(tx)}
              y={height - 10}
              textAnchor="middle"
              fill="#C8DAD8"
              fontSize="10.5"
              className="font-mono-data"
            >
              {tx}
            </text>
          ))}

          {/* Axis unit indicator */}
          <text
            x={padL + 6}
            y={padT + 14}
            fill="#9FC0C1"
            fontSize="11"
            className="font-mono-data"
          >
            {meta.unit}
          </text>

          {/* Baseline curve (Signal Orange) */}
          <path
            d={basePath}
            fill="none"
            stroke="#F05A22"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Comfort-priority curve (Mist Sage) */}
          <path
            d={comfortPath}
            fill="none"
            stroke="#DCE8E6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Crosshair Scrubber */}
          {hoverTime !== null && baseHover && comfortHover && (
            <g>
              <line
                x1={toX(hoverTime)}
                y1={padT}
                x2={toX(hoverTime)}
                y2={padT + plotH}
                stroke="#FFFFFF"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <circle
                cx={toX(hoverTime)}
                cy={toY(baseHover[metric])}
                r="5"
                fill="#F05A22"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <circle
                cx={toX(hoverTime)}
                cy={toY(comfortHover[metric])}
                r="5"
                fill="#DCE8E6"
                stroke="#0A3942"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>

        {/* Floating crosshair readout */}
        {hoverTime !== null && baseHover && comfortHover && (
          <div
            className="absolute top-2 right-4 px-3 py-2 rounded-lg bg-[#05262E]/95 border border-[#CFE0DD]/20 text-[12px] pointer-events-none shadow-lg"
          >
            <div className="font-mono-data text-[#9FC0C1] mb-1">
              t = {hoverTime.toFixed(1)} s
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#F05A22]">Baseline</span>
              <span className="font-mono-data text-white">
                {baseHover[metric].toFixed(metric === 'j' ? 4 : 2)} {meta.unit}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#DCE8E6]">Comfort</span>
              <span className="font-mono-data text-white">
                {comfortHover[metric].toFixed(metric === 'j' ? 4 : 2)} {meta.unit}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
