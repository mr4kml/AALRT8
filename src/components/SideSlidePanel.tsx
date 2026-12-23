import { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import {
  ENERGY_COMPARISON_ROWS,
  SENSOR_DATA,
  WORKFLOW_STEPS,
} from '../data/defaultDeck';
import { SlideData } from '../types/deck';
import {
  BASELINE_PARAMS,
  COMFORT_PARAMS,
  computeQuinticProfile,
  sampleAtTime,
} from '../utils/quinticPhysics';
import { EditableText } from './TemplateMotifs';

interface SideSlidePanelProps {
  slide: SlideData;
  editMode: boolean;
  onUpdateField: (key: string, value: string) => void;
  onNext: () => void;
  onRestart: () => void;
}

/** Compact inline SIT emblem for card headers */
function MiniSitLogo({ darkText = false }: { darkText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      <svg width="20" height="14" viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <path d="M32 30L32 5" stroke="#F05A22" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M27 31L11 16" stroke="#F05A22" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M37 31L53 16" stroke="#F05A22" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M21 34L6 31" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path d="M43 34L58 31" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path
          d="M32 29L35 36L43 36L35.5 39L32 45L28.5 39L21 36L29 36L32 29Z"
          fill={darkText ? '#0B333D' : '#E6EFEE'}
        />
      </svg>
      <span
        className={`font-display text-[13px] font-bold tracking-tight ${
          darkText ? 'text-[#0B333D]' : 'text-[#E7F0EF]'
        }`}
      >
        SIT
      </span>
    </span>
  );
}

/** Interactive Speed / Accel / Jerk chart sized crisply for side panel */
function SideProfileChart() {
  const [metric, setMetric] = useState<'v' | 'a' | 'j'>('v');
  const [hoverT, setHoverT] = useState<number | null>(null);
  const base = useMemo(() => computeQuinticProfile(BASELINE_PARAMS, 160), []);
  const comf = useMemo(() => computeQuinticProfile(COMFORT_PARAMS, 160), []);

  const meta = {
    v: { min: 0, max: 11.8, unit: 'm/s' },
    a: { min: -0.95, max: 0.95, unit: 'm/s²' },
    j: { min: -0.13, max: 0.13, unit: 'm/s³' },
  }[metric];

  const toX = (t: number) => 36 + (t / 120) * 380;
  const toY = (val: number) => 14 + ((meta.max - val) / (meta.max - meta.min)) * 144;

  const mkPath = (samples: typeof base.samples) => {
    const pts = samples.map((s) => `${toX(s.t).toFixed(1)},${toY(s[metric]).toFixed(1)}`);
    const last = samples[samples.length - 1].t;
    if (last < 120) {
      pts.push(`${toX(last).toFixed(1)},${toY(0).toFixed(1)}`);
      pts.push(`${toX(120).toFixed(1)},${toY(0).toFixed(1)}`);
    }
    return `M ${pts.join(' L ')}`;
  };

  const bH = hoverT !== null ? sampleAtTime(base, hoverT) : null;
  const cH = hoverT !== null ? sampleAtTime(comf, hoverT) : null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-[11.5px] text-[#CFE0DD]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-[2.5px] bg-[#F05A22] rounded-full inline-block" /> Baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-[2.5px] bg-[#DCE8E6] rounded-full inline-block" /> Comfort
          </span>
        </div>
        <div className="flex gap-1 p-0.5 rounded-lg bg-[#051F26] border border-[#CFE0DD]/15">
          {(['v', 'a', 'j'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                metric === m ? 'bg-[#F05A22] text-white' : 'text-[#B8CECC] hover:text-white'
              }`}
            >
              {m === 'v' ? 'Speed' : m === 'a' ? 'Accel' : 'Jerk'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative rounded-xl border border-[#CFE0DD]/16 bg-[#06242b] p-2">
        <svg
          viewBox="0 0 432 180"
          className="w-full h-auto select-none"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const rx = ((e.clientX - rect.left) / rect.width) * 432;
            const t = ((rx - 36) / 380) * 120;
            setHoverT(t >= 0 && t <= 120 ? t : null);
          }}
          onMouseLeave={() => setHoverT(null)}
        >
          <line x1="36" y1={toY(0)} x2="416" y2={toY(0)} stroke="#CFE0DD" strokeOpacity="0.28" />
          {[0, 30, 60, 90, 120].map((tx) => (
            <g key={tx}>
              <line
                x1={toX(tx)}
                y1="14"
                x2={toX(tx)}
                y2="158"
                stroke="#CFE0DD"
                strokeOpacity="0.1"
                strokeDasharray="3 3"
              />
              <text
                x={toX(tx)}
                y="173"
                textAnchor="middle"
                fontSize="10"
                fill="#9FC0C1"
                className="font-mono-data"
              >
                {tx}s
              </text>
            </g>
          ))}
          <text x="42" y="24" fontSize="10" fill="#9FC0C1" className="font-mono-data">
            {meta.unit}
          </text>
          <path d={mkPath(base.samples)} fill="none" stroke="#F05A22" strokeWidth="2.5" strokeLinecap="round" />
          <path d={mkPath(comf.samples)} fill="none" stroke="#DCE8E6" strokeWidth="2.3" strokeLinecap="round" />
          {hoverT !== null && bH && cH && (
            <g>
              <line x1={toX(hoverT)} y1="14" x2={toX(hoverT)} y2="158" stroke="#fff" strokeOpacity="0.38" />
              <circle cx={toX(hoverT)} cy={toY(bH[metric])} r="4" fill="#F05A22" stroke="#fff" strokeWidth="1.2" />
              <circle cx={toX(hoverT)} cy={toY(cH[metric])} r="4" fill="#DCE8E6" stroke="#082B33" strokeWidth="1.2" />
            </g>
          )}
        </svg>
        {hoverT !== null && bH && cH && (
          <div className="absolute top-2.5 right-3 px-2 py-1 rounded-md bg-[#041C23] border border-[#CFE0DD]/20 text-white text-[10.5px] font-mono-data pointer-events-none">
            t={hoverT.toFixed(0)}s · B:{bH[metric].toFixed(metric === 'j' ? 3 : 2)} · C:{cH[metric].toFixed(metric === 'j' ? 3 : 2)}
          </div>
        )}
      </div>
    </div>
  );
}

export function SideSlidePanel({
  slide,
  editMode,
  onUpdateField,
  onNext,
  onRestart,
}: SideSlidePanelProps) {
  const [selectedSensorId, setSelectedSensorId] = useState<string | null>(null);
  const [velocityTab, setVelocityTab] = useState<'both' | 'model1' | 'model2'>('both');
  const f = (key: string, fallback = '') => slide.fields[key] ?? fallback;
  const set = (key: string) => (v: string) => onUpdateField(key, v);

  // ---- SLIDE 01: COVER (Frameless Left-Side Hero over 3D AALRT Train Pedestal) ----
  if (slide.kind === 'cover') {
    return (
      <div className="fixed inset-y-0 left-0 z-20 flex flex-col justify-center pl-8 md:pl-14 pr-6 max-w-[590px] pointer-events-none">
        <div className="pointer-events-auto space-y-5 animate-card-enter">
          <div className="inline-flex items-center gap-3">
            <svg width="46" height="32" viewBox="0 0 64 46" fill="none" aria-hidden="true">
              <path d="M32 30L32 5" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
              <path d="M27 31L11 16" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
              <path d="M37 31L53 16" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
              <path d="M21 34L6 31" stroke="#F05A22" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M43 34L58 31" stroke="#F05A22" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M32 29L35 36L43 36L35.5 39L32 45L28.5 39L21 36L29 36L32 29Z" fill="#E6EFEE" />
            </svg>
            <span className="font-display text-[28px] font-bold text-[#E6EFEE] hero-title-shadow">
              {f('brand', 'SIT')}
            </span>
          </div>

          <EditableText
            as="h1"
            value={f('title')}
            editMode={editMode}
            onChange={set('title')}
            className="font-display text-[40px] md:text-[50px] font-bold leading-[1.06] tracking-tight text-white hero-title-shadow"
          />

          <div className="space-y-1.5 text-[15px] text-[#E7F0EF] hero-title-shadow">
            <div className="font-bold text-[#F05A22] text-[18px]">{f('group')}</div>
            <div className="font-medium text-[#DCE8E6]">{f('members')}</div>
            <div className="text-[13.5px] text-[#B8CECC]">{f('course')}</div>
            <div className="font-mono-data text-[12.5px] text-[#9FC0C1] pt-1">{f('date')}</div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#F05A22] hover:bg-[#DC4C17] text-white font-semibold text-[14.5px] shadow-[0_12px_32px_rgba(240,90,34,0.38)] cursor-pointer"
            >
              Start presentation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- SLIDE 13: THANK YOU (Centered Dark Card over Panoramic 3D Rail Loop) ----
  if (slide.kind === 'closing') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center px-6 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-[700px] rounded-2xl card-closing-dark p-10 md:p-12 animate-card-enter">
          <div className="flex items-start justify-between gap-6 pb-6 border-b border-[#CFE0DD]/14">
            <div>
              <EditableText
                as="h1"
                value={f('title')}
                editMode={editMode}
                onChange={set('title')}
                className="font-display text-[50px] md:text-[58px] font-bold tracking-tight text-white leading-none"
              />
              <EditableText
                as="p"
                value={f('subtitle', 'Questions?')}
                editMode={editMode}
                onChange={set('subtitle')}
                className="font-display text-[26px] font-bold text-[#F05A22] mt-3"
              />
            </div>
            <div className="pt-2 shrink-0">
              <MiniSitLogo />
            </div>
          </div>

          <p className="text-[16px] text-[#DCE8E6] pt-6">{f('meta')}</p>
          <p className="text-[13px] text-[#9FC0C1] mt-1">
            Lencho Terefe · Melkam Asrat · Akmel Seid · Tolesa Ketema · Prof. Abdulkadir Hassen · Dec. 22, 2026
          </p>

          <div className="flex items-center justify-between pt-8 text-[13px]">
            <span className="text-[#9FC0C1]">Calculus I · Fall 2026, Quarter I</span>
            <button
              type="button"
              onClick={onRestart}
              className="font-semibold text-[#F05A22] hover:text-[#FF7844] cursor-pointer"
            >
              Restart deck
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- SIDE-DOCKED CONTENT SLIDES (02–11, including 03 YouTube Video!) ----
  const isLightCard = slide.kind === 'intro' || slide.kind === 'conclusion';

  return (
    <div className="fixed inset-y-0 left-0 z-20 flex items-center pl-5 md:pl-8 pr-4 pt-16 pb-16 pointer-events-none">
      <div
        className={`pointer-events-auto w-[46vw] min-w-[350px] max-w-[580px] max-h-full overflow-y-auto rounded-2xl p-6 md:p-7 animate-card-enter ${
          isLightCard
            ? 'card-main-light card-scroll text-[#0B333D]'
            : 'card-sub-dark card-scroll-dark text-[#E7F0EF]'
        }`}
      >
        {/* Clean inline header */}
        <div
          className={`flex items-center justify-between gap-3 pb-3 mb-4 border-b ${
            isLightCard ? 'border-[#0B333D]/14' : 'border-[#CFE0DD]/14'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <MiniSitLogo darkText={isLightCard} />
            <span className={isLightCard ? 'text-[#0B333D]/25' : 'text-[#CFE0DD]/25'}>|</span>
            <span className="font-mono-data text-[12px] font-semibold text-[#F05A22] shrink-0">
              {slide.code}
            </span>
            <span
              className={`text-[12px] truncate ${
                isLightCard ? 'text-[#31565E]' : 'text-[#B8CECC]'
              }`}
            >
              {slide.shortLabel}
            </span>
          </div>
        </div>

        {/* SLIDE 02: INTRODUCTION */}
        {slide.kind === 'intro' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              lightSurface
              className="font-display text-[32px] font-extrabold text-[#F05A22] tracking-tight leading-none"
            />
            <div className="rounded-xl overflow-hidden border border-[#0B333D]/15 bg-[#082B33]">
              <img
                src="/assets/aalrt-trains.jpg"
                alt="Addis Ababa Light Rail Transit green and blue trains"
                className="w-full h-[215px] object-cover"
              />
              <div className="px-3 py-1.5 text-[11px] text-[#CFE0DD] font-mono-data">
                {f('caption')}
              </div>
            </div>
            <div className="rounded-xl bg-[#0B3A44] text-[#E7F0EF] p-4 space-y-2 text-[13.5px] leading-relaxed">
              <div className="font-bold text-[#F05A22]">{f('objHeading')}</div>
              <p>• {f('bullet1')}</p>
              <p>• {f('bullet2')}</p>
            </div>
            <p className="text-[12.5px] text-[#284E57] leading-relaxed bg-white/75 rounded-xl p-3 border border-[#0B333D]/10">
              <strong className="text-[#F05A22]">{f('appLabel')}</strong> {f('appBody')}
            </p>
          </div>
        )}

        {/* SLIDE 03: YOUTUBE VIDEO (Placed right before Methodology!) */}
        {slide.kind === 'video' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title', 'AALRT Field Video')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[28px] font-bold text-white leading-tight"
            />
            <p className="text-[13.5px] text-[#B8CECC] leading-relaxed">
              {f('subtitle', 'Addis Ababa Light Rail Transit — corridor video before Methodology.')}
            </p>
            <div className="w-full aspect-video rounded-xl overflow-hidden border border-[#CFE0DD]/20 bg-black shadow-xl">
              <iframe
                src={f('embedUrl', 'https://www.youtube.com/embed/FCZjG2hmuFk?rel=0')}
                title="Addis Ababa Light Rail Transit Video"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <a
                href={f('videoUrl', 'https://www.youtube.com/watch?v=FCZjG2hmuFk')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#F05A22] hover:text-[#FF7A48]"
              >
                Watch on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F05A22] hover:bg-[#DC4C17] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Next: Methodology
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 04: METHODOLOGY — DATA & SIGNAL PROCESSING */}
        {slide.kind === 'methodology-signal' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[26px] font-bold text-white leading-tight"
            />
            <div className="grid grid-cols-2 gap-2">
              {WORKFLOW_STEPS.map((w) => (
                <div
                  key={w.step}
                  className={`rounded-lg px-2.5 py-2 text-[11.5px] font-semibold flex items-center gap-2 ${
                    w.accent ? 'bg-[#F05A22] text-white' : 'bg-[#103D47] text-[#E7F0EF] border border-[#CFE0DD]/14'
                  }`}
                >
                  <span className="font-mono-data">{w.step}</span>
                  <span className="truncate">{w.label}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-4 space-y-2 text-[13px] text-[#DCE8E6] leading-relaxed">
              <div className="font-bold text-[#F05A22]">{f('leftHeading')}</div>
              <p>• {f('left1')}</p>
              <p>• {f('left2')}</p>
              <p>• {f('left3')}</p>
            </div>
            <div className="rounded-xl bg-[#062127] border border-[#CFE0DD]/14 p-4 space-y-2 text-[13px] text-[#DCE8E6] leading-relaxed">
              <div className="font-bold text-[#F05A22]">{f('rightHeading')}</div>
              <div className="font-mono-data text-[12px] text-white bg-[#0A3038] px-3 py-2 rounded-lg space-y-1">
                <div>{f('eq1')}</div>
                <div>{f('eq2')}</div>
              </div>
              <p>• {f('right1')}</p>
              <p>• {f('right2')}</p>
              <p>• {f('right3')}</p>
            </div>
          </div>
        )}

        {/* SLIDE 05: METHODOLOGY — VELOCITY MODELS */}
        {slide.kind === 'methodology-models' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[26px] font-bold text-white leading-tight"
            />
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#051F26] border border-[#CFE0DD]/12">
              {(
                [
                  ['both', 'Both'],
                  ['model1', 'Model 1'],
                  ['model2', 'Model 2'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVelocityTab(id)}
                  className={`py-1.5 text-[11.5px] font-semibold rounded-lg cursor-pointer ${
                    velocityTab === id ? 'bg-[#F05A22] text-white' : 'text-[#B8CECC]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {(velocityTab === 'both' || velocityTab === 'model1') && (
              <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-4 space-y-1.5 text-[12.5px] text-[#DCE8E6] leading-relaxed">
                <div className="font-bold text-[#F05A22]">{f('m1Heading')}</div>
                <p>• {f('m1b1')}</p>
                <p>• {f('m1b2')}</p>
                <p>• {f('m1b3')}</p>
                <p className="font-mono-data text-white font-semibold">• {f('m1b4')}</p>
                <p>• {f('m1b5')}</p>
                <p className="text-[#FFAC8D]"><strong>{f('m1flawLabel')}</strong> {f('m1flawText')}</p>
              </div>
            )}
            {(velocityTab === 'both' || velocityTab === 'model2') && (
              <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-4 space-y-1.5 text-[12.5px] text-[#DCE8E6] leading-relaxed">
                <div className="font-bold text-[#F05A22]">{f('m2Heading')}</div>
                <div className="font-mono-data text-[12px] text-white bg-[#051E24] px-3 py-2 rounded-lg">
                  {f('m2eq')}
                </div>
                <p>• {f('m2b1')}</p>
                <p>• {f('m2b2')}</p>
                <p>• {f('m2b3')}</p>
                <p>• {f('m2b4')}</p>
              </div>
            )}
          </div>
        )}

        {/* SLIDE 06: METHODOLOGY — OPTIMIZATION & ENERGY */}
        {slide.kind === 'methodology-optimization' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[26px] font-bold text-white leading-tight"
            />
            <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-4 space-y-2 text-[12.5px] text-[#DCE8E6] leading-relaxed">
              <div className="font-bold text-[#F05A22]">{f('leftHeading')}</div>
              <div className="font-mono-data text-[12.5px] text-white bg-[#051E24] px-3 py-2 rounded-lg">
                {f('leftEq')}
              </div>
              <p>• {f('l1')}</p>
              <p>• {f('l2')}</p>
              <p>• {f('l3')}</p>
              <p className="text-[#FFAC8D]"><strong>{f('lResultLabel')}</strong> {f('lResultText')}</p>
            </div>
            <div className="rounded-xl bg-[#062127] border border-[#CFE0DD]/14 p-4 space-y-2 text-[12.5px] text-[#DCE8E6] leading-relaxed">
              <div className="font-bold text-[#F05A22]">{f('rightHeading')}</div>
              <div className="font-mono-data text-[11.5px] text-white bg-[#0A3038] px-3 py-2 rounded-lg space-y-1">
                <div>{f('rightEq1')}</div>
                <div>{f('rightEq2')}</div>
              </div>
              <p>• {f('r1')}</p>
              <p>• {f('r2')}</p>
              <p>• {f('r3')}</p>
            </div>
          </div>
        )}

        {/* SLIDE 07: RESULTS — RECORDED SENSOR DATA */}
        {slide.kind === 'results-sensor' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[26px] font-bold text-white leading-tight"
            />
            <div className="rounded-xl overflow-hidden border border-[#CFE0DD]/16">
              <table className="w-full text-[12px] border-collapse">
                <thead>
                  <tr className="bg-[#F05A22] text-white text-left">
                    <th className="py-2 px-2.5 font-semibold">Section</th>
                    <th className="py-2 px-1.5 font-semibold text-right">Dist</th>
                    <th className="py-2 px-1.5 font-semibold text-right">Jerk</th>
                    <th className="py-2 px-2.5 font-semibold text-right">/min</th>
                  </tr>
                </thead>
                <tbody>
                  {SENSOR_DATA.map((row) => {
                    const active = selectedSensorId === row.id || (!selectedSensorId && row.highlight);
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedSensorId(selectedSensorId === row.id ? null : row.id)}
                        className={`cursor-pointer border-t border-[#CFE0DD]/10 ${
                          active ? 'bg-[#17515E]' : 'bg-[#082B33] hover:bg-[#0D3D48]'
                        }`}
                      >
                        <td className="py-2 px-2.5 text-white font-medium">{row.shortLabel}</td>
                        <td className="py-2 px-1.5 text-right font-mono-data text-[#B8CECC]">{row.distance}</td>
                        <td className="py-2 px-1.5 text-right font-mono-data text-white">{row.jerkEvents}</td>
                        <td className={`py-2 px-2.5 text-right font-mono-data ${row.highlight ? 'font-bold text-[#F05A22]' : 'text-white'}`}>
                          {row.perMin}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Compact grouped bar chart */}
            <div className="rounded-xl border border-[#CFE0DD]/14 bg-[#062127] p-3">
              <div className="text-[11.5px] font-semibold text-[#E7F0EF] mb-2">{f('chartTitle')}</div>
              <div className="grid grid-cols-4 gap-3 items-end h-[108px] px-1">
                {SENSOR_DATA.map((row) => (
                  <div key={row.id} className="flex flex-col items-center justify-end gap-1 h-full">
                    <div className="flex items-end gap-1.5 h-[84px]">
                      <div
                        className="w-4 bg-[#F05A22] rounded-t-sm"
                        style={{ height: `${(row.jerkEvents / 13) * 100}%` }}
                        title={`${row.jerkEvents} jerk events`}
                      />
                      <div
                        className="w-4 bg-[#D4E2DF] rounded-t-sm"
                        style={{ height: `${(row.suddenChanges / 13) * 100}%` }}
                        title={`${row.suddenChanges} sudden changes`}
                      />
                    </div>
                    <span className="text-[10px] text-[#B8CECC] truncate w-full text-center">
                      {row.shortLabel.split('–')[0]}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-4 text-[10.5px] text-[#B8CECC] mt-2">
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#F05A22]" /> Jerk events</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#D4E2DF]" /> Sudden changes</span>
              </div>
            </div>
            <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-3 text-[12px] text-[#DCE8E6] leading-relaxed">
              <strong className="text-[#F05A22]">{f('highlightLabel')}</strong> {f('highlightText')}{' '}
              <strong className="text-white">{f('caveatLabel')}</strong> {f('caveatText')}
            </div>
          </div>
        )}

        {/* SLIDE 08: RESULTS — BASELINE VS COMFORT PROFILES */}
        {slide.kind === 'results-profiles' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[25px] font-bold text-white leading-tight"
            />
            <SideProfileChart />
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { val: f('k1Val'), lbl: f('k1Label'), det: f('k1Detail') },
                { val: f('k2Val'), lbl: f('k2Label'), det: f('k2Detail') },
                { val: f('k3Val'), lbl: f('k3Label'), det: f('k3Detail') },
                { val: f('k4Val'), lbl: f('k4Label'), det: f('k4Detail'), accent: true },
              ].map((k) => (
                <div
                  key={k.lbl}
                  className={`rounded-xl p-3 ${
                    k.accent
                      ? 'bg-[#F05A22] text-white'
                      : 'bg-[#0A3038] border border-[#CFE0DD]/14 text-white'
                  }`}
                >
                  <div className="font-mono-data text-[22px] font-bold leading-none">{k.val}</div>
                  <div className="text-[11.5px] font-semibold mt-1">{k.lbl}</div>
                  <div className="font-mono-data text-[10px] opacity-80 mt-0.5">{k.det}</div>
                </div>
              ))}
            </div>
            <p className="text-[11.5px] text-[#9FC0C1]">{f('footnote')}</p>
          </div>
        )}

        {/* SLIDE 09: RESULTS — ENERGY & REGENERATIVE BRAKING */}
        {slide.kind === 'results-energy' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[25px] font-bold text-white leading-tight"
            />
            <div className="rounded-xl overflow-hidden border border-[#CFE0DD]/16">
              <table className="w-full text-[11.5px] border-collapse">
                <thead>
                  <tr className="bg-[#F05A22] text-white text-left">
                    <th className="py-1.5 px-2.5 font-semibold">Measure</th>
                    <th className="py-1.5 px-1.5 font-semibold text-right">Base</th>
                    <th className="py-1.5 px-1.5 font-semibold text-right">Comfort</th>
                    <th className="py-1.5 px-2 font-semibold text-right">Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {ENERGY_COMPARISON_ROWS.map((row, i) => (
                    <tr
                      key={row.measure}
                      className={i % 2 === 0 ? 'bg-[#0A3038]' : 'bg-[#07262d]'}
                    >
                      <td className="py-1.5 px-2.5 text-[#E7F0EF]">{row.measure}</td>
                      <td className="py-1.5 px-1.5 text-right font-mono-data text-[#B8CECC]">{row.baseline}</td>
                      <td className="py-1.5 px-1.5 text-right font-mono-data text-white">{row.comfort}</td>
                      <td className={`py-1.5 px-2 text-right font-mono-data font-semibold ${row.isTradeoff ? 'text-[#FF9566]' : 'text-[#89E0CE]'}`}>
                        {row.change}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-3.5 text-[12px] text-[#DCE8E6] space-y-1">
              <div className="font-bold text-[#F05A22]">{f('regenHeading')}</div>
              <div><strong>{f('regen1Title')}:</strong> <span className="font-mono-data">{f('regen1Val')}</span></div>
              <div><strong>{f('regen2Title')}:</strong> <span className="font-mono-data">{f('regen2Val')}</span></div>
              <p className="italic text-[#9FC0C1] pt-1">{f('regenNote')}</p>
            </div>
            <div className="rounded-xl bg-[#F05A22] text-white p-3.5 text-[12px] leading-relaxed">
              <div className="font-bold mb-0.5">{f('opHeading')}</div>
              {f('opBody')}
            </div>
          </div>
        )}

        {/* SLIDE 10: CONCLUSION */}
        {slide.kind === 'conclusion' && (
          <div className="space-y-3.5">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              lightSurface
              className="font-display text-[32px] font-extrabold text-[#F05A22] tracking-tight leading-none"
            />
            <div className="grid grid-cols-1 gap-2.5">
              {[
                [f('c1Heading'), f('c1Body')],
                [f('c2Heading'), f('c2Body')],
                [f('c3Heading'), f('c3Body')],
                [f('c4Heading'), f('c4Body')],
              ].map(([h, b]) => (
                <div key={h} className="rounded-xl bg-[#0B3A44] text-white p-4">
                  <div className="font-display font-bold text-[#F05A22] text-[16px]">{h}</div>
                  <p className="text-[13px] text-[#DCE8E6] mt-1 leading-snug">{b}</p>
                </div>
              ))}
            </div>
            <p className="text-[11.5px] text-[#3B5E66] leading-snug">{f('footnote')}</p>
          </div>
        )}

        {/* SLIDE 11: FUTURE WORK */}
        {slide.kind === 'future-work' && (
          <div className="space-y-3.5">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[30px] font-extrabold text-[#F05A22] tracking-tight leading-none"
            />
            <div className="grid grid-cols-1 gap-2.5">
              {[
                [f('c1Heading'), f('c1Body')],
                [f('c2Heading'), f('c2Body')],
                [f('c3Heading'), f('c3Body')],
                [f('c4Heading'), f('c4Body')],
              ].map(([h, b]) => (
                <div
                  key={h}
                  className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-4"
                >
                  <div className="font-display font-bold text-[#F05A22] text-[15.5px]">{h}</div>
                  <p className="text-[13px] text-[#DCE8E6] mt-1 leading-snug">{b}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOM USER-ADDED SLIDE */}
        {slide.kind === 'custom' && (
          <div className="space-y-4">
            <EditableText
              as="h2"
              value={f('title', 'New Slide')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[28px] font-bold text-[#F05A22]"
            />
            <div className="rounded-xl bg-[#0A3038] border border-[#CFE0DD]/14 p-4 space-y-2">
              <EditableText
                as="h3"
                value={f('heading', 'Key Point')}
                editMode={editMode}
                onChange={set('heading')}
                className="font-display text-[17px] font-bold text-white"
              />
              <EditableText
                as="p"
                value={f('body', 'Edit this slide content.')}
                editMode={editMode}
                onChange={set('body')}
                className="text-[13.5px] text-[#DCE8E6] leading-relaxed"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
