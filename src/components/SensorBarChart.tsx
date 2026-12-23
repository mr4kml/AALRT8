import { SensorRow } from '../types/deck';

interface SensorBarChartProps {
  data: SensorRow[];
  title: string;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function SensorBarChart({ data, title, selectedId, onSelect }: SensorBarChartProps) {
  const maxVal = 14;
  const chartHeight = 250;
  const baseLineY = 278;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="text-[17px] font-display font-semibold text-[#E5EEED] mb-2">
        {title}
      </div>

      <svg
        viewBox="0 0 430 330"
        className="w-full max-w-[440px] h-auto select-none"
        role="img"
        aria-label="Grouped bar chart comparing candidate jerk events and sudden-change events per section"
      >
        {/* Subtle horizontal reference guides */}
        {[0, 4, 8, 12].map((tick) => {
          const y = baseLineY - (tick / maxVal) * chartHeight;
          return (
            <line
              key={tick}
              x1="14"
              y1={y}
              x2="416"
              y2={y}
              stroke="#B8CECC"
              strokeOpacity={tick === 0 ? 0.45 : 0.1}
              strokeWidth="1"
            />
          );
        })}

        {data.map((row, idx) => {
          const groupX = 24 + idx * 98;
          const barW = 36;
          const jerkH = (row.jerkEvents / maxVal) * chartHeight;
          const suddenH = (row.suddenChanges / maxVal) * chartHeight;
          const isActive = selectedId === row.id;
          const isDimmed = selectedId !== null && !isActive;

          return (
            <g
              key={row.id}
              onClick={() => onSelect(isActive ? null : row.id)}
              onMouseEnter={() => onSelect(row.id)}
              onMouseLeave={() => onSelect(null)}
              className="cursor-pointer transition-opacity duration-150"
              style={{ opacity: isDimmed ? 0.42 : 1 }}
            >
              {/* Invisible hit area for easier hovering */}
              <rect x={groupX - 4} y={24} width={barW * 2 + 12} height={285} fill="transparent" />

              {/* Candidate jerk events bar (Signal Orange) */}
              <rect
                x={groupX}
                y={baseLineY - jerkH}
                width={barW}
                height={jerkH}
                fill="#F05A22"
                rx="2"
                className="transition-all duration-150"
              />
              <text
                x={groupX + barW / 2}
                y={baseLineY - jerkH - 8}
                textAnchor="middle"
                fill="#F2F7F6"
                fontSize="13"
                fontWeight="600"
                className="font-mono-data"
              >
                {row.jerkEvents}
              </text>

              {/* Sudden-change events bar (Mist Sage) */}
              <rect
                x={groupX + barW + 2}
                y={baseLineY - suddenH}
                width={barW}
                height={suddenH}
                fill="#D4E2DF"
                rx="2"
                className="transition-all duration-150"
              />
              <text
                x={groupX + barW + 2 + barW / 2}
                y={baseLineY - suddenH - 8}
                textAnchor="middle"
                fill="#E5EEED"
                fontSize="13"
                fontWeight="600"
                className="font-mono-data"
              >
                {row.suddenChanges}
              </text>

              {/* Section X-axis label */}
              <text
                x={groupX + barW + 1}
                y={baseLineY + 20}
                textAnchor="middle"
                fill={isActive ? '#FFFFFF' : '#C8DAD8'}
                fontSize="12"
                fontWeight={isActive ? '700' : '500'}
              >
                {row.shortLabel}
              </text>
            </g>
          );
        })}

        {/* Legend matching PDF */}
        <g transform="translate(58, 314)">
          <rect x="0" y="0" width="11" height="11" fill="#F05A22" rx="1.5" />
          <text x="17" y="10" fill="#DCE7E6" fontSize="12.5">
            Candidate jerk events
          </text>
          <rect x="166" y="0" width="11" height="11" fill="#D4E2DF" rx="1.5" />
          <text x="183" y="10" fill="#DCE7E6" fontSize="12.5">
            Sudden-change events
          </text>
        </g>
      </svg>
    </div>
  );
}
