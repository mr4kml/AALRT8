export type SlideKind =
  | 'cover'
  | 'intro-main'
  | 'intro'
  | 'video'
  | 'methodology-main'
  | 'methodology-signal'
  | 'methodology-models'
  | 'methodology-optimization'
  | 'results-main'
  | 'results-sensor'
  | 'results-profiles'
  | 'results-energy'
  | 'conclusion-main'
  | 'conclusion'
  | 'future-work'
  | 'simulation'
  | 'closing'
  | 'custom';

export type StationId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface SensorRow {
  id: string;
  section: string;
  shortLabel: string;
  distance: string;
  distanceMeters: number;
  jerkEvents: number;
  perMin: string;
  suddenChanges: number;
  highlight?: boolean;
}

export interface ComparisonRow {
  measure: string;
  baseline: string;
  comfort: string;
  change: string;
  isTradeoff?: boolean;
}

export interface SlideData {
  id: string;
  kind: SlideKind;
  station: StationId;
  level: 'main' | 'sub';
  code: string; // e.g. '01', '02', '2.1', '3.1', '07'
  shortLabel: string; // e.g. 'Title', 'Introduction', 'Data & Signal'
  parentTitle?: string; // e.g. 'Methodology'
  subOrder?: string; // e.g. '1/3'
  title: string;
  subtitle?: string;
  notes: string;
  fields: Record<string, string>;
}

export interface DeckState {
  deckTitle: string;
  slides: SlideData[];
}
