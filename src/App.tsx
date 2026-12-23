import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Printer,
  StickyNote,
  X,
} from 'lucide-react';
import { OverviewGrid } from './components/OverviewGrid';
import { SideSlidePanel } from './components/SideSlidePanel';
import { SlideRenderer } from './components/SlideRenderer';
import { SpatialRailWorld } from './components/SpatialRailWorld';
import { DEFAULT_DECK } from './data/defaultDeck';
import { DeckState, SlideData, StationId } from './types/deck';

const STORAGE_KEY = 'aalrt-presentation-deck-v4';
const SIMULATION_URL = '/assets/aistudio/index_d498d4ee.html';

function loadInitialDeck(): DeckState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as DeckState;
      if (parsed && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors and fall back to default deck
  }
  return DEFAULT_DECK;
}

function HudSitLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      <svg width="20" height="14" viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <path d="M32 30L32 5" stroke="#F05A22" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M27 31L11 16" stroke="#F05A22" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M37 31L53 16" stroke="#F05A22" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M21 34L6 31" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path d="M43 34L58 31" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path d="M32 29L35 36L43 36L35.5 39L32 45L28.5 39L21 36L29 36L32 29Z" fill="#E6EFEE" />
      </svg>
      <span className="font-display text-[13px] font-bold tracking-tight text-[#E7F0EF]">
        SIT
      </span>
    </span>
  );
}

export default function App() {
  const [deck, setDeck] = useState<DeckState>(loadInitialDeck);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [simExpanded, setSimExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [simScale, setSimScale] = useState(1);
  const simStageRef = useRef<HTMLDivElement>(null);

  const slides = deck.slides;
  const safeIndex = Math.min(Math.max(currentIndex, 0), Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex];
  const isSimSlide = currentSlide.kind === 'simulation';

  // Auto-scale untouched 1280x720 Simulation slide cleanly inside viewport
  useEffect(() => {
    if (!isSimSlide) return;
    const el = simStageRef.current;
    if (!el) return;
    const updateScale = () => {
      const availW = Math.max(320, el.clientWidth - 36);
      const availH = Math.max(200, el.clientHeight - 28);
      setSimScale(Math.min(availW / 1280, availH / 720, 1.35));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isSimSlide, isFullscreen]);

  // Persist user edits
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
    } catch {
      // Ignore quota errors
    }
  }, [deck]);

  const goTo = useCallback(
    (index: number) => {
      setCurrentIndex(Math.max(0, Math.min(slides.length - 1, index)));
    },
    [slides.length]
  );

  const goNext = useCallback(() => goTo(safeIndex + 1), [goTo, safeIndex]);
  const goPrev = useCallback(() => goTo(safeIndex - 1), [goTo, safeIndex]);

  const goToStation = useCallback(
    (station: StationId) => {
      const idx = slides.findIndex((s) => s.station === station);
      if (idx >= 0) goTo(idx);
    },
    [slides, goTo]
  );

  const updateSlideField = useCallback(
    (key: string, value: string) => {
      setDeck((prev) => ({
        ...prev,
        slides: prev.slides.map((s, idx) =>
          idx === safeIndex
            ? {
                ...s,
                title: key === 'title' ? value : s.title,
                fields: { ...s.fields, [key]: value },
              }
            : s
        ),
      }));
    },
    [safeIndex]
  );

  const updateSlideNotes = useCallback(
    (notes: string) => {
      setDeck((prev) => ({
        ...prev,
        slides: prev.slides.map((s, idx) => (idx === safeIndex ? { ...s, notes } : s)),
      }));
    },
    [safeIndex]
  );

  const addSlide = useCallback(
    (theme: 'dark' | 'light') => {
      const newSlide: SlideData = {
        id: `custom-${Date.now()}`,
        kind: 'custom',
        station: 4,
        level: 'main',
        code: String(slides.length + 1).padStart(2, '0'),
        shortLabel: 'Custom',
        title: 'New Slide Title',
        notes: 'Add your speaker notes here.',
        fields: {
          theme,
          title: 'New Slide Title',
          heading: 'Key Finding',
          body: 'Toggle Edit mode to customize this slide text.',
        },
      };
      setDeck((prev) => ({ ...prev, slides: [...prev.slides, newSlide] }));
      setCurrentIndex(slides.length);
      setOverviewOpen(false);
    },
    [slides.length]
  );

  const duplicateSlide = useCallback((idx: number) => {
    setDeck((prev) => {
      const src = prev.slides[idx];
      if (!src) return prev;
      const copy: SlideData = {
        ...src,
        id: `${src.id}-copy-${Date.now()}`,
        fields: { ...src.fields },
      };
      const next = [...prev.slides];
      next.splice(idx + 1, 0, copy);
      return { ...prev, slides: next };
    });
  }, []);

  const deleteSlide = useCallback((idx: number) => {
    setDeck((prev) => {
      if (prev.slides.length <= 1) return prev;
      return { ...prev, slides: prev.slides.filter((_, i) => i !== idx) };
    });
    setCurrentIndex((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  }, []);

  const resetDeck = useCallback(() => {
    setDeck(DEFAULT_DECK);
    setCurrentIndex(0);
    setOverviewOpen(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      if (e.key === 'Escape') {
        if (simExpanded) setSimExpanded(false);
        else if (overviewOpen) setOverviewOpen(false);
        else if (notesOpen) setNotesOpen(false);
        return;
      }
      if (overviewOpen || simExpanded) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        goTo(0);
      } else if (e.key === 'End') {
        goTo(slides.length - 1);
      } else if (e.key.toLowerCase() === 'g') {
        setOverviewOpen((v) => !v);
      } else if (e.key.toLowerCase() === 's') {
        setNotesOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, goTo, slides.length, overviewOpen, simExpanded, notesOpen, toggleFullscreen]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#041C23] text-[#E7F0EF]">
      {/* LIVE INTERACTIVE 3D AALRT PEDESTAL LOOP (Zero buildings, drag to orbit on the right!) */}
      <div className="no-print">
        <SpatialRailWorld
          activeStation={currentSlide.station}
          activeSlideKind={currentSlide.kind}
          corridorView="platform"
          corridorLighting="night"
          corridorMode="comfort"
          corridorPlaying={true}
          showRegen={true}
          showCatenary={true}
          onSelectStation={goToStation}
          resetSignal={resetSignal}
        />
      </div>

      {/* TOP-LEFT COMPACT HUD BADGE */}
      {!isFullscreen && (
        <button
          type="button"
          onClick={() => setOverviewOpen(true)}
          className="no-print fixed top-3.5 left-4 z-30 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl hud-pill text-[12.5px] font-medium text-[#E7F0EF] hover:border-[#F05A22]/60 transition-colors cursor-pointer"
          title="Open slide overview (G)"
        >
          <HudSitLogo />
          <span className="text-[#CFE0DD]/30">|</span>
          <span className="font-mono-data text-[#F05A22] font-semibold">
            {currentSlide.code}
          </span>
          <span className="truncate max-w-[220px] sm:max-w-[300px]">
            {currentSlide.shortLabel}
          </span>
        </button>
      )}

      {/* TOP-RIGHT COMPACT HUD BADGE */}
      {!isFullscreen && !isSimSlide && (
        <button
          type="button"
          onClick={() => setResetSignal((n) => n + 1)}
          className="no-print fixed top-3.5 right-4 z-30 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl hud-pill font-mono-data text-[11.5px] text-[#CFE0DD] hover:text-white cursor-pointer"
          title="Click to reset 3D camera"
        >
          Drag right side to orbit
        </button>
      )}

      {/* SLIDE PRESENTATION LAYER */}
      {isSimSlide ? (
        /* SIMULATION SLIDE — EXACT UNTOUCHED FULL-WIDTH 16:9 STAGE */
        <div
          ref={simStageRef}
          className="no-print fixed inset-0 z-20 flex items-center justify-center pt-14 pb-14 px-4"
          style={{ backgroundColor: 'rgba(3, 19, 24, 0.72)' }}
        >
          <div
            style={{
              width: `${1280 * simScale}px`,
              height: `${720 * simScale}px`,
            }}
            className="relative shrink-0"
          >
            <div
              className="origin-top-left rounded-xl overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.68)] ring-1 ring-[#CFE0DD]/22 animate-card-enter"
              style={{
                width: '1280px',
                height: '720px',
                transform: `scale(${simScale})`,
              }}
            >
              <SlideRenderer
                slide={currentSlide}
                editMode={editMode}
                onUpdateField={updateSlideField}
                interactive={true}
                onExpandSimulation={() => setSimExpanded(true)}
              />
            </div>
          </div>
        </div>
      ) : (
        /* ALL OTHER SLIDES — RESPONSIVE SIDE-DOCKED LAYOUT (3D AALRT Loop wide open on right!) */
        <div className="no-print">
          <SideSlidePanel
            slide={currentSlide}
            editMode={editMode}
            onUpdateField={updateSlideField}
            onNext={goNext}
            onRestart={() => goTo(0)}
          />
        </div>
      )}

      {/* COMPACT FLOATING BOTTOM NAVIGATION RAIL */}
      {!isFullscreen && (
        <div className="no-print fixed bottom-3 left-1/2 -translate-x-1/2 z-30 hud-pill rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 max-w-[96vw] overflow-x-auto">
          <button
            type="button"
            onClick={goPrev}
            disabled={safeIndex === 0}
            className="p-1.5 rounded-lg text-[#DCE8E6] hover:bg-[#145864] disabled:opacity-30 cursor-pointer shrink-0"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 shrink-0">
            {slides.map((s, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  className={`px-2 py-1 rounded-md font-mono-data text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#F05A22] text-white'
                      : 'text-[#9FC0C1] hover:text-white hover:bg-[#0F414B]'
                  }`}
                  title={`${s.code} · ${s.shortLabel}`}
                >
                  {s.code}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={safeIndex === slides.length - 1}
            className="p-1.5 rounded-lg text-[#DCE8E6] hover:bg-[#145864] disabled:opacity-30 cursor-pointer shrink-0"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-[#CFE0DD]/20 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => setOverviewOpen(true)}
            className="p-1.5 rounded-lg text-[#CFE0DD] hover:text-white hover:bg-[#0F414B] cursor-pointer shrink-0"
            title="Overview (G)"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className={`p-1.5 rounded-lg cursor-pointer shrink-0 ${
              notesOpen ? 'bg-[#F05A22] text-white' : 'text-[#CFE0DD] hover:bg-[#0F414B]'
            }`}
            title="Speaker Notes (S)"
          >
            <StickyNote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`p-1.5 rounded-lg cursor-pointer shrink-0 ${
              editMode ? 'bg-[#F05A22] text-white' : 'text-[#CFE0DD] hover:bg-[#0F414B]'
            }`}
            title="Edit slide text"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="p-1.5 rounded-lg text-[#CFE0DD] hover:text-white hover:bg-[#0F414B] cursor-pointer shrink-0"
            title="Export PDF"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <a
            href="/aalrt-presentation-code.zip"
            download="aalrt-presentation-code.zip"
            className="p-1.5 rounded-lg text-[#CFE0DD] hover:text-white hover:bg-[#0F414B] cursor-pointer shrink-0"
            title="Download full source code (.zip)"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg text-[#CFE0DD] hover:text-white hover:bg-[#0F414B] cursor-pointer shrink-0"
            title="Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* SPEAKER NOTES DRAWER */}
      {notesOpen && (
        <aside className="no-print fixed bottom-16 right-5 z-40 w-[340px] max-w-[90vw] rounded-2xl card-closing-dark p-4 animate-card-enter">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-[#F05A22]">
              Speaker Notes · {currentSlide.code}
            </span>
            <button
              type="button"
              onClick={() => setNotesOpen(false)}
              className="p-1 text-[#9FC0C1] hover:text-white cursor-pointer"
              aria-label="Close speaker notes"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            value={currentSlide.notes}
            onChange={(e) => updateSlideNotes(e.target.value)}
            rows={5}
            className="w-full rounded-xl bg-[#041C23] border border-[#CFE0DD]/15 px-3 py-2 text-[12.5px] leading-relaxed text-[#E7F0EF] outline-none focus:border-[#F05A22]"
          />
        </aside>
      )}

      {/* OVERVIEW GRID / 3D CAROUSEL */}
      {overviewOpen && (
        <OverviewGrid
          slides={slides}
          currentIndex={safeIndex}
          onSelect={goTo}
          onClose={() => setOverviewOpen(false)}
          onAddSlide={addSlide}
          onDuplicateSlide={duplicateSlide}
          onDeleteSlide={deleteSlide}
          onResetDeck={resetDeck}
        />
      )}

      {/* FULL-SCREEN SIMULATION OVERLAY */}
      {simExpanded && (
        <div
          className="fixed inset-0 z-50 flex flex-col no-print"
          style={{ backgroundColor: '#041C23' }}
        >
          <div className="h-12 px-5 flex items-center justify-between border-b border-[#CFE0DD]/15 shrink-0">
            <span className="font-display text-[14px] font-bold text-white">
              AALRT Model Simulation — Abo Junction to Saris (621.45 m)
            </span>
            <div className="flex items-center gap-2">
              <a
                href={SIMULATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0F414B] hover:bg-[#175764] text-[12px] text-[#E7F0EF] font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Tab
              </a>
              <button
                type="button"
                onClick={() => setSimExpanded(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F05A22] hover:bg-[#DC4C17] text-[12px] text-white font-semibold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Back to Slide
              </button>
            </div>
          </div>
          <iframe
            src={SIMULATION_URL}
            title="AALRT Interactive Model Simulation (Full View)"
            className="flex-1 w-full border-0"
            allow="fullscreen"
          />
        </div>
      )}

      {/* PRINT-TO-PDF DECK */}
      <div className="hidden print-deck">
        {slides.map((slide) => (
          <div key={`print-${slide.id}`} className="print-slide-page">
            <SlideRenderer slide={slide} interactive={false} />
          </div>
        ))}
      </div>
    </div>
  );
}
