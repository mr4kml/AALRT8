import { useState } from 'react';
import { ExternalLink, Maximize2 } from 'lucide-react';
import { ENERGY_COMPARISON_ROWS, SENSOR_DATA, WORKFLOW_STEPS } from '../data/defaultDeck';
import { SlideData } from '../types/deck';
import { SensorBarChart } from './SensorBarChart';
import {
  ClosingCircleGrid,
  CornerBlueprintOrnament,
  EditableText,
} from './TemplateMotifs';
import { VelocityComparisonChart } from './VelocityComparisonChart';

const SIMULATION_ASSET_URL = '/assets/aistudio/index_d498d4ee.html';

interface SlideRendererProps {
  slide: SlideData;
  editMode?: boolean;
  onUpdateField?: (key: string, value: string) => void;
  interactive?: boolean;
  onExpandSimulation?: () => void;
}

export function SlideRenderer({
  slide,
  editMode = false,
  onUpdateField,
  interactive = true,
  onExpandSimulation,
}: SlideRendererProps) {
  const [activeWorkflow, setActiveWorkflow] = useState<number | null>(null);
  const [selectedSensorId, setSelectedSensorId] = useState<string | null>(null);
  const [showQuinticPreview, setShowQuinticPreview] = useState(false);

  const f = (key: string, fallback = '') => slide.fields[key] ?? fallback;
  const set = (key: string) => (next: string) => onUpdateField?.(key, next);

  switch (slide.kind) {
    /* -------------------- SLIDE 1: COVER -------------------- */
    case 'cover':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden bg-[#062931] text-[#E3ECEB]">
          {/* Exact extracted SIT cover background image with geometric circles, crosshair & logo */}
          <img
            src="/assets/sit-cover-bg.jpg"
            alt="Shaggar Institute of Technology cover background"
            className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#041f26]/35 pointer-events-none" />

          <div className="relative z-10 h-full flex flex-col justify-between px-[68px] pt-[172px] pb-[44px]">
            <div className="max-w-[1060px]">
              <EditableText
                as="h1"
                value={f('title')}
                editMode={editMode}
                onChange={set('title')}
                className="font-display text-[56px] font-bold leading-[1.12] tracking-[-0.02em] text-[#DCE7E6] [text-wrap:balance]"
              />
            </div>

            <div className="mt-auto pt-12 pb-8 flex flex-col gap-5">
              <EditableText
                as="div"
                value={f('group')}
                editMode={editMode}
                onChange={set('group')}
                className="font-display text-[30px] font-bold text-[#DCE7E6] tracking-tight"
              />
              <EditableText
                as="p"
                value={f('members')}
                editMode={editMode}
                onChange={set('members')}
                className="font-display text-[22px] font-semibold text-[#E2ECEB]"
              />
              <EditableText
                as="p"
                value={f('course')}
                editMode={editMode}
                onChange={set('course')}
                className="text-[19px] text-[#C6D8D6]"
              />
            </div>

            <EditableText
              as="div"
              value={f('date')}
              editMode={editMode}
              onChange={set('date')}
              className="text-[17px] font-semibold text-[#B7CECC]"
            />
          </div>
        </div>
      );

    /* -------------------- SLIDE 2: INTRODUCTION -------------------- */
    case 'intro':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden bg-[#CFE0DD] text-[#0B3942] px-[56px] py-[44px] flex flex-col justify-between">
          <EditableText
            as="h2"
            value={f('title')}
            editMode={editMode}
            onChange={set('title')}
            lightSurface
            className="font-display text-[42px] font-extrabold tracking-[0.01em] text-[#F05A22] leading-none mb-6"
          />

          <div className="grid grid-cols-[1.58fr_1fr] gap-10 items-stretch flex-1 min-h-0">
            {/* Exact extracted AALRT train photo from PDF */}
            <div className="relative rounded-md overflow-hidden border border-[#0B3942]/15 bg-[#9BB6B5] shadow-md flex flex-col">
              <img
                src="/assets/aalrt-trains.jpg"
                alt="Green and blue Addis Ababa Light Rail Transit trains at a station platform"
                className="w-full h-full object-cover object-center"
              />
            </div>

            {/* Dark teal Objective panel */}
            <div className="slide-surface-card-solid rounded-[20px] px-9 py-10 text-[#E5EFEE] flex flex-col justify-center">
              <EditableText
                as="h3"
                value={f('objHeading')}
                editMode={editMode}
                onChange={set('objHeading')}
                className="font-display text-[28px] font-bold text-[#F05A22] mb-6"
              />
              <ul className="space-y-6 text-[21.5px] leading-[1.45] text-[#DCE8E6]">
                <li className="flex gap-3">
                  <span className="text-[#DCE8E6] mt-0.5 shrink-0">•</span>
                  <EditableText
                    as="span"
                    value={f('bullet1')}
                    editMode={editMode}
                    onChange={set('bullet1')}
                  />
                </li>
                <li className="flex gap-3">
                  <span className="text-[#DCE8E6] mt-0.5 shrink-0">•</span>
                  <EditableText
                    as="span"
                    value={f('bullet2')}
                    editMode={editMode}
                    onChange={set('bullet2')}
                  />
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Applications Strip */}
          <div className="mt-7 rounded-xl bg-[#E9F1F0] border border-[#0B3942]/10 shadow-sm px-7 py-5 text-[20px] leading-[1.45] text-[#0D3C46]">
            <EditableText
              as="span"
              value={f('appLabel')}
              editMode={editMode}
              onChange={set('appLabel')}
              lightSurface
              className="font-display font-bold text-[#F05A22] mr-2"
            />
            <EditableText
              as="span"
              value={f('appBody')}
              editMode={editMode}
              onChange={set('appBody')}
              lightSurface
            />
          </div>
        </div>
      );

    /* -------------------- SLIDE 3: METHODOLOGY — DATA & SIGNAL PROCESSING -------------------- */
    case 'methodology-signal':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[84px] py-[48px] flex flex-col">
          <div className="pl-[188px]">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[42px] font-bold tracking-tight text-[#DCE7E6] leading-tight"
            />
            <div className="slide-heading-rule w-[360px] mt-4" />
          </div>

          {/* 4-Step Interactive Pipeline */}
          <div className="flex items-center justify-between gap-2 mt-10 mb-5">
            {WORKFLOW_STEPS.map((step, idx) => (
              <div key={step.step} className="flex items-center flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => interactive && setActiveWorkflow(activeWorkflow === idx ? null : idx)}
                  className={`w-full h-[70px] rounded-md px-4 flex items-center justify-center gap-3 text-center transition-transform duration-150 ${
                    interactive ? 'cursor-pointer hover:-translate-y-0.5' : ''
                  } ${
                    step.accent
                      ? 'slide-surface-orange text-white'
                      : 'slide-surface-card text-[#DCE8E6]'
                  } ${activeWorkflow === idx ? 'ring-2 ring-white/75' : ''}`}
                >
                  <span className="font-display text-[22px] font-bold">{step.step}</span>
                  <span className="font-display text-[17.5px] font-semibold leading-tight">
                    {step.label}
                  </span>
                </button>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <span className="mx-2 text-[#CFE0DD]/75 text-[22px] select-none shrink-0" aria-hidden="true">
                    →
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Contextual step detail strip when a step is clicked */}
          {activeWorkflow !== null && (
            <div className="mb-3 px-4 py-2 rounded-lg bg-[#062C34] border border-[#CFE0DD]/20 text-[14px] text-[#DCE8E6] flex items-center justify-between">
              <span>
                <strong className="text-[#F05A22] mr-2">
                  Step {WORKFLOW_STEPS[activeWorkflow].step} ({WORKFLOW_STEPS[activeWorkflow].label}):
                </strong>
                {WORKFLOW_STEPS[activeWorkflow].detail}
              </span>
              <button
                type="button"
                onClick={() => setActiveWorkflow(null)}
                className="text-[#9FC0C1] hover:text-white text-[12px] ml-4 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}

          {/* Two Content Cards */}
          <div className="grid grid-cols-2 gap-8 flex-1 min-h-0 mt-1">
            <div className="slide-surface-card rounded-[20px] px-8 py-8 flex flex-col">
              <EditableText
                as="h3"
                value={f('leftHeading')}
                editMode={editMode}
                onChange={set('leftHeading')}
                className="font-display text-[28px] font-bold text-[#F05A22] mb-6"
              />
              <ul className="space-y-6 text-[21px] leading-[1.45] text-[#D7E4E2]">
                <li className="flex gap-3">
                  <span className="shrink-0">•</span>
                  <EditableText as="span" value={f('left1')} editMode={editMode} onChange={set('left1')} />
                </li>
                <li className="flex gap-3">
                  <span className="shrink-0">•</span>
                  <EditableText as="span" value={f('left2')} editMode={editMode} onChange={set('left2')} />
                </li>
                <li className="flex gap-3">
                  <span className="shrink-0">•</span>
                  <EditableText as="span" value={f('left3')} editMode={editMode} onChange={set('left3')} />
                </li>
              </ul>
            </div>

            <div className="slide-surface-card rounded-[20px] px-8 py-8 flex flex-col">
              <EditableText
                as="h3"
                value={f('rightHeading')}
                editMode={editMode}
                onChange={set('rightHeading')}
                className="font-display text-[28px] font-bold text-[#F05A22] mb-5"
              />
              <div className="font-mono-data text-[18.5px] font-semibold text-white mb-4">
                <EditableText as="div" value={f('eq1')} editMode={editMode} onChange={set('eq1')} />
              </div>
              <div className="font-mono-data text-[18.5px] font-semibold text-white mb-6">
                <EditableText as="div" value={f('eq2')} editMode={editMode} onChange={set('eq2')} />
              </div>
              <ul className="space-y-4 text-[20px] leading-[1.42] text-[#D7E4E2]">
                <li className="flex gap-3">
                  <span className="shrink-0">•</span>
                  <EditableText as="span" value={f('right1')} editMode={editMode} onChange={set('right1')} />
                </li>
                <li className="flex gap-3">
                  <span className="shrink-0">•</span>
                  <EditableText as="span" value={f('right2')} editMode={editMode} onChange={set('right2')} />
                </li>
                <li className="flex gap-3">
                  <span className="shrink-0">•</span>
                  <EditableText as="span" value={f('right3')} editMode={editMode} onChange={set('right3')} />
                </li>
              </ul>
            </div>
          </div>
        </div>
      );

    /* -------------------- SLIDE 4: METHODOLOGY — VELOCITY MODELS -------------------- */
    case 'methodology-models':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[84px] py-[48px] flex flex-col">
          <CornerBlueprintOrnament />

          <div className="relative z-10 pl-[188px] flex items-end justify-between">
            <div>
              <EditableText
                as="h2"
                value={f('title')}
                editMode={editMode}
                onChange={set('title')}
                className="font-display text-[42px] font-bold tracking-tight text-[#DCE7E6] leading-tight"
              />
              <div className="slide-heading-rule w-[360px] mt-4" />
            </div>

            {interactive && (
              <button
                type="button"
                onClick={() => setShowQuinticPreview((p) => !p)}
                className="px-3 py-1.5 rounded-lg border border-[#CFE0DD]/25 text-[12px] font-medium text-[#DCE7E6] hover:bg-[#145864] transition-colors cursor-pointer no-print"
              >
                {showQuinticPreview ? 'Hide Shape Sketch' : 'Compare Curve Shape'}
              </button>
            )}
          </div>

          {showQuinticPreview && (
            <div className="relative z-10 mt-5 slide-surface-card rounded-xl px-6 py-3 flex items-center justify-between gap-8">
              <div className="text-[13px] text-[#DCE7E6] max-w-[360px]">
                <strong className="text-[#F05A22]">Piecewise linear</strong> has sharp slope corners (infinite jerk spike).
                <strong className="text-white ml-1">Quintic f(u)</strong> smoothly joins zero velocity, acceleration, and jerk.
              </div>
              <svg viewBox="0 0 420 74" className="w-[420px] h-[74px] shrink-0">
                <line x1="12" y1="62" x2="408" y2="62" stroke="#9FC0C1" strokeOpacity="0.3" />
                <polyline
                  points="20,62 96,14 290,14 388,62"
                  fill="none"
                  stroke="#F05A22"
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                />
                <path
                  d="M20,62 C55,62 65,14 96,14 L290,14 C326,14 345,62 388,62"
                  fill="none"
                  stroke="#E7F0EF"
                  strokeWidth="2.6"
                />
                <text x="96" y="10" fill="#F05A22" fontSize="9.5" textAnchor="middle">corner (j→∞)</text>
                <text x="290" y="10" fill="#E7F0EF" fontSize="9.5" textAnchor="middle">C² smooth</text>
              </svg>
            </div>
          )}

          <div className={`relative z-10 grid grid-cols-2 gap-8 flex-1 min-h-0 ${showQuinticPreview ? 'mt-5' : 'mt-12'}`}>
            {/* Model 1 Card */}
            <div className="slide-surface-card rounded-[20px] px-8 py-8 flex flex-col">
              <EditableText
                as="h3"
                value={f('m1Heading')}
                editMode={editMode}
                onChange={set('m1Heading')}
                className="font-display text-[27px] font-bold text-[#F05A22] mb-5"
              />
              <ul className="space-y-4 text-[19.5px] leading-[1.42] text-[#D7E4E2]">
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m1b1')} editMode={editMode} onChange={set('m1b1')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m1b2')} editMode={editMode} onChange={set('m1b2')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m1b3')} editMode={editMode} onChange={set('m1b3')} /></li>
                <li className="flex gap-2.5 font-semibold text-white"><span>•</span><EditableText as="span" value={f('m1b4')} editMode={editMode} onChange={set('m1b4')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m1b5')} editMode={editMode} onChange={set('m1b5')} /></li>
                <li className="flex gap-2.5 pt-1">
                  <span>•</span>
                  <span>
                    <strong className="text-[#F05A22] mr-1">{f('m1flawLabel')}</strong>
                    <EditableText as="span" value={f('m1flawText')} editMode={editMode} onChange={set('m1flawText')} />
                  </span>
                </li>
              </ul>
            </div>

            {/* Model 2 Card */}
            <div className="slide-surface-card rounded-[20px] px-8 py-8 flex flex-col">
              <EditableText
                as="h3"
                value={f('m2Heading')}
                editMode={editMode}
                onChange={set('m2Heading')}
                className="font-display text-[27px] font-bold text-[#F05A22] mb-4"
              />
              <div className="font-mono-data text-[18px] font-semibold text-white mb-5">
                <EditableText as="div" value={f('m2eq')} editMode={editMode} onChange={set('m2eq')} />
              </div>
              <ul className="space-y-4 text-[19.5px] leading-[1.42] text-[#D7E4E2]">
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m2b1')} editMode={editMode} onChange={set('m2b1')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m2b2')} editMode={editMode} onChange={set('m2b2')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m2b3')} editMode={editMode} onChange={set('m2b3')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m2b4')} editMode={editMode} onChange={set('m2b4')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('m2b5')} editMode={editMode} onChange={set('m2b5')} /></li>
              </ul>
            </div>
          </div>
        </div>
      );

    /* -------------------- SLIDE 5: METHODOLOGY — OPTIMIZATION & ENERGY -------------------- */
    case 'methodology-optimization':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[84px] py-[48px] flex flex-col">
          <CornerBlueprintOrnament />

          <div className="relative z-10 pl-[188px]">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[42px] font-bold tracking-tight text-[#DCE7E6] leading-tight"
            />
            <div className="slide-heading-rule w-[360px] mt-4" />
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-8 flex-1 min-h-0 mt-12">
            {/* Comfort-Time-Energy Objective */}
            <div className="slide-surface-card rounded-[20px] px-8 py-8 flex flex-col">
              <EditableText
                as="h3"
                value={f('leftHeading')}
                editMode={editMode}
                onChange={set('leftHeading')}
                className="font-display text-[26px] font-bold text-[#F05A22] mb-4"
              />
              <div className="font-mono-data text-[18px] font-semibold text-white mb-5">
                <EditableText as="div" value={f('leftEq')} editMode={editMode} onChange={set('leftEq')} />
              </div>
              <ul className="space-y-4 text-[19px] leading-[1.42] text-[#D7E4E2]">
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('l1')} editMode={editMode} onChange={set('l1')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('l2')} editMode={editMode} onChange={set('l2')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('l3')} editMode={editMode} onChange={set('l3')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('l4')} editMode={editMode} onChange={set('l4')} /></li>
                <li className="flex gap-2.5 pt-1">
                  <span>•</span>
                  <span>
                    <strong className="text-[#F05A22] mr-1">{f('lResultLabel')}</strong>
                    <EditableText as="span" value={f('lResultText')} editMode={editMode} onChange={set('lResultText')} />
                  </span>
                </li>
              </ul>
            </div>

            {/* Energy & Regeneration */}
            <div className="slide-surface-card rounded-[20px] px-8 py-8 flex flex-col">
              <EditableText
                as="h3"
                value={f('rightHeading')}
                editMode={editMode}
                onChange={set('rightHeading')}
                className="font-display text-[26px] font-bold text-[#F05A22] mb-4"
              />
              <div className="space-y-2.5 font-mono-data text-[17px] font-semibold text-white mb-7">
                <EditableText as="div" value={f('rightEq1')} editMode={editMode} onChange={set('rightEq1')} />
                <EditableText as="div" value={f('rightEq2')} editMode={editMode} onChange={set('rightEq2')} />
              </div>
              <ul className="space-y-5 text-[19.5px] leading-[1.45] text-[#D7E4E2]">
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('r1')} editMode={editMode} onChange={set('r1')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('r2')} editMode={editMode} onChange={set('r2')} /></li>
                <li className="flex gap-2.5"><span>•</span><EditableText as="span" value={f('r3')} editMode={editMode} onChange={set('r3')} /></li>
              </ul>
            </div>
          </div>
        </div>
      );

    /* -------------------- SLIDE 6: RESULTS — RECORDED SENSOR DATA -------------------- */
    case 'results-sensor':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[80px] py-[48px] flex flex-col justify-between">
          <div className="pl-[188px]">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[42px] font-bold tracking-tight text-[#DCE7E6] leading-tight"
            />
            <div className="slide-heading-rule w-[360px] mt-4" />
          </div>

          <div className="grid grid-cols-[1.48fr_1fr] gap-8 items-center my-auto">
            {/* Table matching PDF exact layout */}
            <div className="overflow-hidden border border-[#DCE7E6]/65 rounded-[2px]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#F05A22] text-white font-display text-[17px] font-bold">
                    <th className="py-4 px-4 border-r border-[#DCE7E6]/50 w-[34%]">Section</th>
                    <th className="py-4 px-3 border-r border-[#DCE7E6]/50 text-center w-[18%]">Distance</th>
                    <th className="py-4 px-3 border-r border-[#DCE7E6]/50 text-center w-[20%]">
                      Jerk events (&gt; 4 m/s³)
                    </th>
                    <th className="py-4 px-3 border-r border-[#DCE7E6]/50 text-center w-[13%]">Per min</th>
                    <th className="py-4 px-3 text-center w-[15%]">Sudden changes</th>
                  </tr>
                </thead>
                <tbody className="text-[18px] text-[#DCE7E6]">
                  {SENSOR_DATA.map((row) => {
                    const isSelected = selectedSensorId === row.id;
                    return (
                      <tr
                        key={row.id}
                        onMouseEnter={() => interactive && setSelectedSensorId(row.id)}
                        onMouseLeave={() => interactive && setSelectedSensorId(null)}
                        onClick={() => interactive && setSelectedSensorId(isSelected ? null : row.id)}
                        className={`border-t border-[#DCE7E6]/55 transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#1D7382]' : 'bg-[#11525D]/85'
                        }`}
                      >
                        <td className="py-4 px-4 border-r border-[#DCE7E6]/50">{row.section}</td>
                        <td className="py-4 px-3 border-r border-[#DCE7E6]/50 text-center font-mono-data">
                          {row.distance}
                        </td>
                        <td className="py-4 px-3 border-r border-[#DCE7E6]/50 text-center font-mono-data">
                          {row.jerkEvents}
                        </td>
                        <td
                          className={`py-4 px-3 border-r border-[#DCE7E6]/50 text-center font-mono-data ${
                            row.highlight ? 'font-bold text-white' : ''
                          }`}
                        >
                          {row.perMin}
                        </td>
                        <td className="py-4 px-3 text-center font-mono-data">
                          {row.suddenChanges}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Interactive SVG Grouped Bar Chart */}
            <SensorBarChart
              data={SENSOR_DATA}
              title={f('chartTitle')}
              selectedId={selectedSensorId}
              onSelect={setSelectedSensorId}
            />
          </div>

          {/* Bottom Highlight + Caveat Box */}
          <div className="slide-surface-card rounded-[16px] px-8 py-6 text-[20px] leading-[1.45] text-[#DCE7E6]">
            <p className="mb-1.5">
              <strong className="font-display font-bold text-[#F05A22] mr-2">
                {f('highlightLabel')}
              </strong>
              <EditableText
                as="span"
                value={f('highlightText')}
                editMode={editMode}
                onChange={set('highlightText')}
              />
            </p>
            <p>
              <strong className="font-display font-bold text-[#F05A22] mr-2">
                {f('caveatLabel')}
              </strong>
              <EditableText
                as="span"
                value={f('caveatText')}
                editMode={editMode}
                onChange={set('caveatText')}
              />
            </p>
          </div>
        </div>
      );

    /* -------------------- SLIDE 7: RESULTS — BASELINE VS COMFORT-PRIORITY -------------------- */
    case 'results-profiles':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[44px] py-[44px] flex flex-col">
          <EditableText
            as="h2"
            value={f('title')}
            editMode={editMode}
            onChange={set('title')}
            className="font-display text-[44px] font-bold tracking-tight text-[#DCE7E6] leading-tight mb-5"
          />

          <div className="grid grid-cols-[1.6fr_1fr] gap-10 flex-1 min-h-0 items-stretch">
            {/* Live Interactive Velocity/Accel/Jerk Chart */}
            <div className="flex flex-col min-h-0">
              <div className="flex-1 min-h-0">
                <VelocityComparisonChart />
              </div>
              <EditableText
                as="p"
                value={f('footnote')}
                editMode={editMode}
                onChange={set('footnote')}
                className="text-[16px] text-[#C8DAD8] mt-3"
              />
            </div>

            {/* 2x2 KPI Delta Cards matching PDF exact layout */}
            <div className="grid grid-cols-2 gap-5 py-2">
              <div className="slide-surface-card rounded-[16px] px-5 py-7 flex flex-col items-center justify-between text-center">
                <EditableText
                  as="div"
                  value={f('k1Val')}
                  editMode={editMode}
                  onChange={set('k1Val')}
                  className="font-display font-mono-data text-[42px] font-bold text-[#F05A22] leading-none"
                />
                <EditableText
                  as="div"
                  value={f('k1Label')}
                  editMode={editMode}
                  onChange={set('k1Label')}
                  className="text-[18px] text-[#E5EEED] font-medium"
                />
                <EditableText
                  as="div"
                  value={f('k1Detail')}
                  editMode={editMode}
                  onChange={set('k1Detail')}
                  className="font-mono-data text-[15px] text-[#C8DAD8]"
                />
              </div>

              <div className="slide-surface-card rounded-[16px] px-5 py-7 flex flex-col items-center justify-between text-center">
                <EditableText
                  as="div"
                  value={f('k2Val')}
                  editMode={editMode}
                  onChange={set('k2Val')}
                  className="font-display font-mono-data text-[42px] font-bold text-[#F05A22] leading-none"
                />
                <EditableText
                  as="div"
                  value={f('k2Label')}
                  editMode={editMode}
                  onChange={set('k2Label')}
                  className="text-[18px] text-[#E5EEED] font-medium"
                />
                <EditableText
                  as="div"
                  value={f('k2Detail')}
                  editMode={editMode}
                  onChange={set('k2Detail')}
                  className="font-mono-data text-[15px] text-[#C8DAD8]"
                />
              </div>

              <div className="slide-surface-card rounded-[16px] px-5 py-7 flex flex-col items-center justify-between text-center">
                <EditableText
                  as="div"
                  value={f('k3Val')}
                  editMode={editMode}
                  onChange={set('k3Val')}
                  className="font-display font-mono-data text-[42px] font-bold text-[#F05A22] leading-none"
                />
                <EditableText
                  as="div"
                  value={f('k3Label')}
                  editMode={editMode}
                  onChange={set('k3Label')}
                  className="text-[18px] text-[#E5EEED] font-medium"
                />
                <EditableText
                  as="div"
                  value={f('k3Detail')}
                  editMode={editMode}
                  onChange={set('k3Detail')}
                  className="font-mono-data text-[14.5px] text-[#C8DAD8] leading-snug"
                />
              </div>

              <div className="slide-surface-orange rounded-[16px] px-5 py-7 flex flex-col items-center justify-between text-center">
                <EditableText
                  as="div"
                  value={f('k4Val')}
                  editMode={editMode}
                  onChange={set('k4Val')}
                  className="font-display font-mono-data text-[42px] font-bold text-white leading-none"
                />
                <EditableText
                  as="div"
                  value={f('k4Label')}
                  editMode={editMode}
                  onChange={set('k4Label')}
                  className="text-[18px] text-white font-medium"
                />
                <EditableText
                  as="div"
                  value={f('k4Detail')}
                  editMode={editMode}
                  onChange={set('k4Detail')}
                  className="font-mono-data text-[14px] text-white/95"
                />
              </div>
            </div>
          </div>
        </div>
      );

    /* -------------------- SLIDE 8: RESULTS — ENERGY & REGENERATIVE BRAKING -------------------- */
    case 'results-energy':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[44px] py-[44px] flex flex-col">
          <EditableText
            as="h2"
            value={f('title')}
            editMode={editMode}
            onChange={set('title')}
            className="font-display text-[44px] font-bold tracking-tight text-[#DCE7E6] leading-tight mb-7"
          />

          <div className="grid grid-cols-[1.72fr_1fr] gap-7 flex-1 min-h-0 items-stretch">
            {/* 9-row Metrics Comparison Table */}
            <div className="flex flex-col">
              <div className="border border-[#DCE7E6]/60 overflow-hidden rounded-[2px]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#F05A22] text-white font-display text-[17.5px] font-bold">
                      <th className="py-3 px-4 border-r border-[#DCE7E6]/50 w-[32%]">Measure</th>
                      <th className="py-3 px-3 border-r border-[#DCE7E6]/50 text-center w-[24%]">Baseline</th>
                      <th className="py-3 px-3 border-r border-[#DCE7E6]/50 text-center w-[26%]">Comfort-priority</th>
                      <th className="py-3 px-3 text-center w-[18%]">Change</th>
                    </tr>
                  </thead>
                  <tbody className="text-[17px] text-[#DCE7E6]">
                    {ENERGY_COMPARISON_ROWS.map((row) => (
                      <tr
                        key={row.measure}
                        className="border-t border-[#DCE7E6]/50 bg-[#125560]/85 hover:bg-[#196773] transition-colors"
                      >
                        <td className="py-[10.5px] px-4 border-r border-[#DCE7E6]/50">{row.measure}</td>
                        <td className="py-[10.5px] px-3 border-r border-[#DCE7E6]/50 text-center font-mono-data">
                          {row.baseline}
                        </td>
                        <td className="py-[10.5px] px-3 border-r border-[#DCE7E6]/50 text-center font-mono-data">
                          {row.comfort}
                        </td>
                        <td className="py-[10.5px] px-3 text-center font-mono-data font-bold text-white">
                          {row.change}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <EditableText
                as="p"
                value={f('footnote')}
                editMode={editMode}
                onChange={set('footnote')}
                className="text-[15px] text-[#C8DAD8] mt-3.5"
              />
            </div>

            {/* Right Panels: Regenerative Braking + Operational Check */}
            <div className="flex flex-col gap-5">
              <div className="slide-surface-card rounded-[16px] px-7 py-7 flex flex-col justify-center flex-1">
                <EditableText
                  as="h3"
                  value={f('regenHeading')}
                  editMode={editMode}
                  onChange={set('regenHeading')}
                  className="font-display text-[23px] font-bold text-[#F05A22] mb-5"
                />
                <div className="space-y-4 text-[18.5px]">
                  <div>
                    <div className="font-semibold text-white">{f('regen1Title')}</div>
                    <EditableText
                      as="div"
                      value={f('regen1Val')}
                      editMode={editMode}
                      onChange={set('regen1Val')}
                      className="font-mono-data text-[#DCE7E6] mt-1"
                    />
                  </div>
                  <div>
                    <div className="font-semibold text-white">{f('regen2Title')}</div>
                    <EditableText
                      as="div"
                      value={f('regen2Val')}
                      editMode={editMode}
                      onChange={set('regen2Val')}
                      className="font-mono-data text-[#DCE7E6] mt-1"
                    />
                  </div>
                  <EditableText
                    as="p"
                    value={f('regenNote')}
                    editMode={editMode}
                    onChange={set('regenNote')}
                    className="text-[15px] italic text-[#CFE0DD] pt-1 leading-[1.45]"
                  />
                </div>
              </div>

              <div className="slide-surface-orange rounded-[16px] px-7 py-6 text-white">
                <EditableText
                  as="h3"
                  value={f('opHeading')}
                  editMode={editMode}
                  onChange={set('opHeading')}
                  className="font-display text-[22px] font-bold mb-2.5"
                />
                <EditableText
                  as="p"
                  value={f('opBody')}
                  editMode={editMode}
                  onChange={set('opBody')}
                  className="text-[17.5px] leading-[1.42] text-white/95"
                />
              </div>
            </div>
          </div>
        </div>
      );

    /* -------------------- SLIDE 9: CONCLUSION -------------------- */
    case 'conclusion':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden flex flex-col bg-[#CFE0DD]">
          {/* Deep teal header band */}
          <div className="h-[182px] bg-[#0B434E] px-[190px] flex items-center shrink-0">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[68px] font-extrabold tracking-tight text-[#F05A22] leading-none"
            />
          </div>

          {/* Mist Sage body with 2x2 dark teal cards */}
          <div className="flex-1 px-[84px] pt-[46px] pb-[28px] flex flex-col justify-between">
            <div className="grid grid-cols-2 gap-x-10 gap-y-8 flex-1">
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className="slide-surface-card-solid rounded-[16px] px-8 py-7 flex flex-col justify-center"
                >
                  <EditableText
                    as="h3"
                    value={f(`c${num}Heading`)}
                    editMode={editMode}
                    onChange={set(`c${num}Heading`)}
                    className="font-display text-[30px] font-bold text-[#F05A22] mb-3"
                  />
                  <EditableText
                    as="p"
                    value={f(`c${num}Body`)}
                    editMode={editMode}
                    onChange={set(`c${num}Body`)}
                    className="text-[21px] leading-[1.42] text-[#DCE8E6]"
                  />
                </div>
              ))}
            </div>

            <EditableText
              as="p"
              value={f('footnote')}
              editMode={editMode}
              onChange={set('footnote')}
              lightSurface
              className="text-[15px] text-[#173942] mt-4"
            />
          </div>
        </div>
      );

    /* -------------------- SLIDE 10: FUTURE WORK -------------------- */
    case 'future-work':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] px-[96px] py-[62px] flex flex-col items-center justify-between">
          <EditableText
            as="h2"
            value={f('title')}
            editMode={editMode}
            onChange={set('title')}
            className="font-display text-[76px] font-extrabold tracking-tight text-[#F05A22] leading-none"
          />

          <div className="grid grid-cols-2 gap-x-10 gap-y-8 w-full flex-1 mt-16 mb-2">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className="slide-surface-card rounded-[16px] px-8 py-8 flex flex-col justify-center"
              >
                <EditableText
                  as="h3"
                  value={f(`c${num}Heading`)}
                  editMode={editMode}
                  onChange={set(`c${num}Heading`)}
                  className="font-display text-[29px] font-bold text-[#F05A22] mb-3.5"
                />
                <EditableText
                  as="p"
                  value={f(`c${num}Body`)}
                  editMode={editMode}
                  onChange={set(`c${num}Body`)}
                  className="text-[21.5px] leading-[1.42] text-[#DCE8E6]"
                />
              </div>
            ))}
          </div>
        </div>
      );

    /* -------------------- SLIDE 11: ATTACHED AALRT SIMULATION -------------------- */
    case 'simulation':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden bg-[#0a1220] text-[#E3ECEB] flex flex-col">
          {/* Compact header strip */}
          <div className="h-[44px] shrink-0 px-5 bg-[#06242C] border-b border-[#CFE0DD]/15 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <EditableText
                as="h2"
                value={f('title', 'SIMULATION')}
                editMode={editMode}
                onChange={set('title')}
                className="font-display text-[17px] font-bold tracking-wide text-white leading-none"
              />
              <span className="text-[#4F787E]" aria-hidden="true">·</span>
              <span className="text-[12.5px] text-[#B8CECC] truncate">
                Abo Junction to Saris (621.45 m) — Interactive Corridor, Cabin &amp; v(t) Graph
              </span>
            </div>

            {interactive && (
              <div className="flex items-center gap-3 shrink-0 no-print">
                <a
                  href={SIMULATION_ASSET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-[12px] text-[#B8CECC] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Open Tab
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {onExpandSimulation && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onExpandSimulation();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F05A22] hover:bg-[#DC4C17] text-white text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    Full View
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Embedded simulation iframe (interactive view) or clean preview card (overview/print) */}
          <div className="flex-1 min-h-0 relative bg-[#0a1220]">
            {interactive ? (
              <iframe
                src={SIMULATION_ASSET_URL}
                title="AALRT Model Simulation — Abo Junction to Saris"
                className="w-full h-full border-0 block"
                allow="fullscreen"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-5 px-12 text-center bg-gradient-to-b from-[#0b1b2b] to-[#07111e]">
                <div className="font-display text-[48px] font-extrabold text-[#F05A22] tracking-tight">
                  Interactive AALRT Simulation
                </div>
                <p className="text-[22px] text-[#CFE0DD] max-w-[780px] leading-relaxed">
                  Abo Junction to Saris (621.45 m) with live Addis Ababa corridor view,
                  animated standing &amp; seated carriage passengers, adjustable V/A/B sliders,
                  and draggable velocity–time curve.
                </p>
                <div className="font-mono-data text-[16px] text-[#7dd3fc] px-5 py-2.5 rounded-lg border border-[#38bdf8]/40 bg-[#38bdf8]/10">
                  Open Slide 11 in presentation mode to interact live
                </div>
              </div>
            )}
          </div>
        </div>
      );

    /* -------------------- SLIDE 12: THANK YOU / CLOSING -------------------- */
    case 'closing':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-closing text-[#E3ECEB]">
          <ClosingCircleGrid />
          <div className="relative z-10 h-full flex flex-col justify-center pl-[328px] pr-[90px] pb-[105px]">
            <EditableText
              as="h2"
              value={f('title')}
              editMode={editMode}
              onChange={set('title')}
              className="font-display text-[56px] font-extrabold tracking-tight text-[#DCE7E6] leading-tight"
            />
            <EditableText
              as="p"
              value={f('subtitle')}
              editMode={editMode}
              onChange={set('subtitle')}
              className="font-display text-[36px] font-bold text-[#F05A22] mt-4"
            />
            <EditableText
              as="p"
              value={f('meta')}
              editMode={editMode}
              onChange={set('meta')}
              className="text-[19.5px] text-[#C8DAD8] mt-8"
            />
          </div>
        </div>
      );

    /* -------------------- VIDEO SLIDE (YouTube embed before Methodology) -------------------- */
    case 'video':
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden slide-surface-dark text-[#E3ECEB] flex flex-col">
          <div className="h-[58px] px-8 flex items-center justify-between gap-4 border-b border-[#CFE0DD]/15 bg-[#06242b] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-display text-[18px] font-bold text-[#F05A22]">
                {f('title', 'AALRT Field Video')}
              </span>
              <span className="text-[#4F787E]">·</span>
              <span className="text-[13px] text-[#B8CECC] truncate">
                {f('subtitle', 'Addis Ababa Light Rail Transit — real corridor context before Methodology')}
              </span>
            </div>
            {interactive && (
              <a
                href={f('videoUrl', 'https://www.youtube.com/watch?v=FCZjG2hmuFk')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#CFE0DD] hover:text-white shrink-0"
              >
                Watch on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center p-7 bg-[#041b22]">
            {interactive ? (
              <div className="w-full h-full max-w-[1060px] rounded-xl overflow-hidden border border-[#CFE0DD]/20 shadow-2xl bg-black">
                <iframe
                  src={f('embedUrl', 'https://www.youtube.com/embed/FCZjG2hmuFk?rel=0')}
                  title="Addis Ababa Light Rail Transit Video"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="w-full h-full rounded-xl border border-[#CFE0DD]/20 bg-[#072932] flex flex-col items-center justify-center gap-4 text-center px-10">
                <div className="font-display text-[40px] font-extrabold text-[#F05A22]">
                  AALRT Corridor Video
                </div>
                <p className="font-mono-data text-[18px] text-[#CFE0DD]">
                  youtube.com/watch?v=FCZjG2hmuFk
                </p>
              </div>
            )}
          </div>
        </div>
      );

    /* -------------------- MAIN SECTION-DIVIDER SLIDES (for Overview & Print PDF) -------------------- */
    case 'intro-main':
    case 'methodology-main':
    case 'results-main':
    case 'conclusion-main': {
      const lead = f('question') || f('lead') || '';
      return (
        <div className="relative w-[1280px] h-[720px] overflow-hidden bg-[#DCE8E6] text-[#0B333D] px-[84px] py-[68px] flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#0B333D]/14 pb-5">
            <span className="font-mono-data text-[18px] font-bold text-[#F05A22]">
              MAIN {slide.code} · {slide.shortLabel}
            </span>
            <span className="font-mono-data text-[14px] uppercase tracking-widest text-[#4F7077]">
              Group 8 · AALRT
            </span>
          </div>
          <div className="max-w-[920px] my-auto">
            <h2 className="font-display text-[88px] font-extrabold text-[#F05A22] tracking-tight leading-none">
              {f('title', slide.title)}
            </h2>
            {lead && (
              <p className="text-[28px] leading-[1.42] text-[#17414B] mt-6 max-w-[820px]">
                {lead}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-[#0B333D]/12 pt-5 text-[16px] text-[#4F7077]">
            <span>Shaggar Institute of Technology · Calculus I</span>
            <span>Dec. 22, 2026</span>
          </div>
        </div>
      );
    }

    /* -------------------- CUSTOM USER-ADDED TEMPLATE SLIDE -------------------- */
    case 'custom':
    default: {
      const isLight = f('theme') === 'light';
      return (
        <div
          className={`relative w-[1280px] h-[720px] overflow-hidden px-[84px] py-[56px] flex flex-col ${
            isLight ? 'bg-[#CFE0DD] text-[#0B3942]' : 'slide-surface-dark text-[#E3ECEB]'
          }`}
        >
          {!isLight && <CornerBlueprintOrnament />}
          <div className={`relative z-10 ${isLight ? '' : 'pl-[188px]'}`}>
            <EditableText
              as="h2"
              value={f('title', 'New Slide Title')}
              editMode={editMode}
              onChange={set('title')}
              lightSurface={isLight}
              className={`font-display text-[44px] font-bold tracking-tight leading-tight ${
                isLight ? 'text-[#F05A22]' : 'text-[#DCE7E6]'
              }`}
            />
            <div className="slide-heading-rule w-[280px] mt-4" />
          </div>

          <div
            className={`relative z-10 mt-10 flex-1 rounded-[20px] p-10 flex flex-col justify-center gap-6 ${
              isLight ? 'slide-surface-card-solid text-[#E3ECEB]' : 'slide-surface-card'
            }`}
          >
            <EditableText
              as="h3"
              value={f('heading', 'Key Point Heading')}
              editMode={editMode}
              onChange={set('heading')}
              className="font-display text-[30px] font-bold text-[#F05A22]"
            />
            <EditableText
              as="p"
              value={f('body', 'Toggle Edit mode in the top toolbar to customize this slide title, heading, and body text while keeping the SIT presentation styling.')}
              editMode={editMode}
              onChange={set('body')}
              className="text-[23px] leading-[1.55] text-[#DCE8E6] max-w-[920px]"
            />
          </div>
        </div>
      );
    }
  }
}
