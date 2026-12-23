import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { SlideData } from '../types/deck';
import { SlideRenderer } from './SlideRenderer';

interface OverviewGridProps {
  slides: SlideData[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
  onAddSlide: (theme: 'dark' | 'light') => void;
  onDuplicateSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onResetDeck: () => void;
}

export function OverviewGrid({
  slides,
  currentIndex,
  onSelect,
  onClose,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onResetDeck,
}: OverviewGridProps) {
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');
  const [carouselIdx, setCarouselIdx] = useState(currentIndex);
  const dragStartRef = useRef<number | null>(null);

  const clampedIdx = Math.min(Math.max(carouselIdx, 0), Math.max(0, slides.length - 1));
  const stepCarousel = (delta: number) => {
    setCarouselIdx((prev) => Math.max(0, Math.min(slides.length - 1, prev + delta)));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col no-print"
      style={{ backgroundColor: 'rgba(4, 24, 29, 0.94)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#CFE0DD]/15 shrink-0">
        <div className="flex items-center gap-4">
          <h2 className="font-display text-[18px] font-bold text-white whitespace-nowrap shrink-0">
            Slide Overview
          </h2>
          <span className="text-[13px] text-[#9FC0C1] font-mono-data">
            {slides.length} slides
          </span>

          {/* Segmented switcher: 3D Carousel vs Grid */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#072E36] border border-[#CFE0DD]/15 ml-2">
            <button
              type="button"
              onClick={() => setViewMode('carousel')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'carousel' ? 'bg-[#F05A22] text-white' : 'text-[#C6D8D6] hover:text-white'
              }`}
            >
              3D Carousel
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#F05A22] text-white' : 'text-[#C6D8D6] hover:text-white'
              }`}
            >
              Grid
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAddSlide('dark')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#145864] hover:bg-[#196A78] text-white text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Dark Slide
          </button>
          <button
            type="button"
            onClick={() => onAddSlide('light')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#CFE0DD] hover:bg-[#DCE9E7] text-[#0B3942] text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Light Slide
          </button>
          <button
            type="button"
            onClick={onResetDeck}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CFE0DD]/20 hover:bg-[#0D4651] text-[#CFE0DD] text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Restore original 12 PDF slides"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Template
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 p-2 rounded-lg text-[#CFE0DD] hover:text-white hover:bg-[#145864] transition-colors cursor-pointer"
            aria-label="Close overview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {viewMode === 'carousel' ? (
        /* Interactive 3D Coverflow / Cylindrical Carousel */
        <div
          className="flex-1 flex flex-col items-center justify-center relative overflow-hidden select-none"
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > 12 || Math.abs(e.deltaX) > 12) {
              stepCarousel(e.deltaY + e.deltaX > 0 ? 1 : -1);
            }
          }}
          onPointerDown={(e) => {
            dragStartRef.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (dragStartRef.current === null) return;
            const dx = e.clientX - dragStartRef.current;
            dragStartRef.current = null;
            if (Math.abs(dx) > 45) {
              stepCarousel(dx < 0 ? 1 : -1);
            }
          }}
        >
          <div
            className="relative w-full h-[460px] flex items-center justify-center"
            style={{ perspective: '1600px', transformStyle: 'preserve-3d' }}
          >
            {slides.map((slide, idx) => {
              const offset = idx - clampedIdx;
              const abs = Math.abs(offset);
              if (abs > 4) return null;

              const rotateY = Math.max(-52, Math.min(52, offset * -24));
              const translateX = offset * 290;
              const translateZ = -abs * 150 + (offset === 0 ? 80 : 0);
              const opacity = offset === 0 ? 1 : Math.max(0.28, 1 - abs * 0.24);

              return (
                <div
                  key={slide.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (offset === 0) {
                      onSelect(idx);
                      onClose();
                    } else {
                      setCarouselIdx(idx);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(idx);
                      onClose();
                    }
                  }}
                  className={`absolute w-[520px] aspect-video rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ease-out ${
                    offset === 0
                      ? 'ring-2 ring-[#F05A22] shadow-[0_28px_70px_rgba(0,0,0,0.65)]'
                      : 'border border-[#CFE0DD]/25 shadow-[0_18px_40px_rgba(0,0,0,0.45)]'
                  }`}
                  style={{
                    transform: `translate3d(${translateX}px, 0px, ${translateZ}px) rotateY(${rotateY}deg)`,
                    opacity,
                    zIndex: 20 - abs,
                  }}
                >
                  <div
                    className="absolute top-0 left-0 origin-top-left pointer-events-none"
                    style={{
                      width: '1280px',
                      height: '720px',
                      transform: 'scale(0.40625)',
                    }}
                  >
                    <SlideRenderer slide={slide} interactive={false} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active slide caption & carousel controls */}
          <div className="mt-4 flex flex-col items-center gap-3 z-30">
            <div className="text-center">
              <div className="font-mono-data text-[12.5px] text-[#F05A22] font-semibold">
                {String(clampedIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </div>
              <div className="font-display text-[20px] font-bold text-white max-w-[600px] truncate">
                {slides[clampedIdx]?.title}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepCarousel(-1)}
                disabled={clampedIdx === 0}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-[#0D3E48] border border-[#CFE0DD]/20 text-white hover:bg-[#145864] disabled:opacity-30 cursor-pointer"
                aria-label="Previous slide in carousel"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelect(clampedIdx);
                  onClose();
                }}
                className="px-5 py-2 rounded-lg bg-[#F05A22] hover:bg-[#DC4C17] text-white text-[13px] font-semibold cursor-pointer"
              >
                Open Slide
              </button>
              <button
                type="button"
                onClick={() => stepCarousel(1)}
                disabled={clampedIdx === slides.length - 1}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-[#0D3E48] border border-[#CFE0DD]/20 text-white hover:bg-[#145864] disabled:opacity-30 cursor-pointer"
                aria-label="Next slide in carousel"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[12px] text-[#9FC0C1]">
              Drag left or right, scroll, or click any slide to inspect it.
            </p>
          </div>
        </div>
      ) : (
        /* Classic Thumbnail Grid */
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {slides.map((slide, idx) => {
              const isCurrent = idx === currentIndex;
              return (
                <div key={slide.id} className="group flex flex-col gap-2">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onSelect(idx);
                      onClose();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(idx);
                        onClose();
                      }
                    }}
                    className={`relative aspect-video w-full rounded-lg overflow-hidden cursor-pointer transition-transform duration-150 hover:scale-[1.02] ${
                      isCurrent
                        ? 'ring-2 ring-[#F05A22] ring-offset-2 ring-offset-[#041D23]'
                        : 'border border-[#CFE0DD]/20 hover:border-[#F05A22]/70'
                    }`}
                  >
                    <div
                      className="absolute top-0 left-0 origin-top-left pointer-events-none"
                      style={{
                        width: '1280px',
                        height: '720px',
                        transform: 'scale(var(--thumb-scale, 0.25))',
                      }}
                    >
                      <SlidePreviewScaler>
                        <SlideRenderer slide={slide} interactive={false} />
                      </SlidePreviewScaler>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="min-w-0 flex items-center gap-2 text-[12.5px]">
                      <span
                        className={`font-mono-data font-semibold shrink-0 ${
                          isCurrent ? 'text-[#F05A22]' : 'text-[#9FC0C1]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate text-[#DCE7E6]">{slide.title}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateSlide(idx);
                        }}
                        className="p-1 rounded text-[#B8CECC] hover:text-white hover:bg-[#145864] cursor-pointer"
                        title="Duplicate slide"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSlide(idx);
                          }}
                          className="p-1 rounded text-[#B8CECC] hover:text-[#F05A22] hover:bg-[#145864] cursor-pointer"
                          title="Delete slide"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Auto-scales a 1280x720 preview cleanly using container width */
function SlidePreviewScaler({ children }: { children: React.ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = boxRef.current;
    const parent = el?.parentElement?.parentElement;
    if (!el || !parent) return;

    const update = () => {
      const w = parent.clientWidth;
      if (w > 0 && el.parentElement) {
        el.parentElement.style.setProperty('--thumb-scale', String(w / 1280));
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="w-[1280px] h-[720px]">
      {children}
    </div>
  );
}
