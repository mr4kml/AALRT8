import React from 'react';

/** Geometric top-left corner line ornament faithfully recreating Slides 4 & 5 */
export function CornerBlueprintOrnament() {
  return (
    <svg
      width="240"
      height="240"
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-0 left-0 opacity-55"
    >
      <path d="M0 16H240" stroke="#9ABFC4" strokeWidth="3.5" />
      <path d="M16 0V240" stroke="#9ABFC4" strokeWidth="3.5" />
      <rect x="8" y="8" width="18" height="18" fill="#9ABFC4" />
      <path d="M36 0L68 32L100 0H240" stroke="#9ABFC4" strokeWidth="3.5" strokeLinejoin="miter" />
      <path d="M0 36L32 68L0 100V240" stroke="#9ABFC4" strokeWidth="3.5" strokeLinejoin="miter" />
    </svg>
  );
}

/** Subtle circle + crosshair line motif on Slide 12 (Thank You) */
export function ClosingCircleGrid() {
  return (
    <svg
      width="1280"
      height="720"
      viewBox="0 0 1280 720"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0"
    >
      <line x1="148" y1="0" x2="148" y2="720" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1" />
      <line x1="0" y1="149" x2="1280" y2="149" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1" />
      <line x1="0" y1="283" x2="1280" y2="283" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="81" cy="216" r="67" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1.2" />
      <circle cx="215" cy="216" r="67" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1.2" />
      <circle cx="81" cy="350" r="67" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1.2" />
      <circle cx="215" cy="350" r="67" stroke="#9BC4C3" strokeOpacity="0.22" strokeWidth="1.2" />
    </svg>
  );
}

/** Clean inline SIT radial logo mark (compact emblem + wordmark) */
export function SitLogoMark({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg width="56" height="40" viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <path d="M32 30L32 5" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path d="M27 31L11 16" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path d="M37 31L53 16" stroke="#F05A22" strokeWidth="7" strokeLinecap="round" />
        <path d="M21 34L6 31" stroke="#F05A22" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M43 34L58 31" stroke="#F05A22" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M32 29L35 36L43 36L35.5 39L32 45L28.5 39L21 36L29 36L32 29Z" fill="#E6EFEE" />
      </svg>
      <span className="font-display text-[36px] font-bold tracking-tight text-[#DCE7E6] leading-none">
        SIT
      </span>
    </div>
  );
}

interface EditableTextProps {
  value: string;
  editMode: boolean;
  onChange: (nextValue: string) => void;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  lightSurface?: boolean;
}

/** Allows direct in-place editing of slide copy when Edit mode is toggled on */
export function EditableText({
  value,
  editMode,
  onChange,
  className = '',
  as: Tag = 'span',
  lightSurface = false,
}: EditableTextProps) {
  if (!editMode) {
    return <Tag className={className}>{value}</Tag>;
  }

  return (
    <Tag
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => {
        const next = e.currentTarget.textContent ?? '';
        if (next !== value) {
          onChange(next);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
          e.stopPropagation();
        }
      }}
      className={`${className} slide-content-editable ${lightSurface ? 'slide-content-editable-light' : ''}`}
      title="Click to edit text"
    >
      {value}
    </Tag>
  );
}
