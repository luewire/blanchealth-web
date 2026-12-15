"use client";

import { useState } from "react";
import { fmtID } from "@/lib/utils";

export function ProgressRing({
  label,
  value,
  target,
  unit,
  colorVar,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
  colorVar: string;
}) {
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((value / safeTarget) * 100));
  const r = 38;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="flex items-center gap-4 rounded-card border border-rule bg-paper-2 p-4 shadow-card">
      <svg
        width="92"
        height="92"
        viewBox="0 0 92 92"
        role="img"
        aria-label={`${label}: ${fmtID(Math.round(value))} dari ${fmtID(target)} ${unit} (${pct}%)`}
        className="shrink-0"
      >
        <circle
          cx="46"
          cy="46"
          r={r}
          fill="none"
          strokeWidth="8"
          stroke="var(--data-track)"
        />
        <circle
          cx="46"
          cy="46"
          r={r}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          stroke={colorVar}
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 46 46)"
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
        <text
          x="46"
          y="50"
          textAnchor="middle"
          fill="var(--color-ink)"
          fontSize="14"
          fontWeight="600"
          className="font-mono bh-num"
        >
          {pct}%
        </text>
      </svg>
      <div className="min-w-0">
        <div className="text-sm font-medium text-ink-2">{label}</div>
        <div className="mt-1 text-2xl font-semibold text-ink bh-figure">
          {fmtID(Math.round(value))}
        </div>
        <div className="text-xs text-muted bh-num">
          dari {fmtID(target)} {unit}
        </div>
      </div>
    </div>
  );
}

export function Sparkline({
  values,
  label,
}: {
  values: number[];
  label: string;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.1, max - min);
  const w = 112;
  const h = 34;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (w - 8) + 4;
    const y = h - 5 - ((v - min) / span) * (h - 10);
    return { x, y };
  });
  const points = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={label}
      className="shrink-0"
    >
      <polyline
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <circle cx={last.x} cy={last.y} r="3" fill="var(--color-accent)" />
    </svg>
  );
}

export function CalorieBarChart({
  days,
  target,
  selectedDate,
  onSelectDate,
}: {
  days: Array<{ date: string; calories: number; protein?: number }>;
  target: number;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (days.length === 0) {
    return (
      <p className="py-8 text-sm text-muted">
        Belum ada data kalori 7 hari terakhir.
      </p>
    );
  }

  const maxVal = Math.max(target * 1.2, ...days.map((d) => d.calories), 500);
  const yStep = Math.ceil(maxVal / 2 / 500) * 500;
  const yTop = Math.max(maxVal, yStep * 2);
  const h = 188;
  const leftPad = 44;
  const topPad = 20;
  const baseLine = h - 28;
  const chartH = baseLine - topPad;
  const targetY = baseLine - Math.round((target / yTop) * chartH);
  const midVal = Math.round(yTop / 2);
  const midY = baseLine - Math.round((midVal / yTop) * chartH);
  const colW = 62;
  const totalW = leftPad + days.length * colW;

  const selectedIdx = selectedDate
    ? days.findIndex((d) => d.date === selectedDate)
    : days.length - 1;
  const activeIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : selectedIdx >= 0
        ? selectedIdx
        : days.length - 1;
  const activeDay = days[activeIdx] ?? days[days.length - 1];

  const avgKcal = Math.round(
    days.reduce((acc, d) => acc + d.calories, 0) / Math.max(1, days.length),
  );
  const daysMet = days.filter(
    (d) => d.calories >= target * 0.85 && d.calories <= target * 1.15,
  ).length;

  return (
    <div className="space-y-3">
      {/* Readout bar di atas grafik — tidak menutupi batang data */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-rule bg-paper px-3 py-2 text-xs">
        <div className="flex items-center gap-2 font-mono bh-num">
          <span className="font-semibold text-ink">{activeDay.date}</span>
          <span className="text-muted">·</span>
          <span className="font-semibold text-accent">
            {fmtID(Math.round(activeDay.calories))} kkal
          </span>
          {typeof activeDay.protein === "number" && (
            <>
              <span className="text-muted">·</span>
              <span className="text-ink-2">{Math.round(activeDay.protein)} g protein</span>
            </>
          )}
        </div>
        <span className="text-xs text-muted bh-num">
          {activeDay.calories > target
            ? `+${fmtID(Math.round(activeDay.calories - target))} kkal di atas target`
            : activeDay.calories > 0
              ? `Sisa ${fmtID(Math.round(target - activeDay.calories))} kkal`
              : "Belum ada catatan"}
        </span>
      </div>

      {/* Ringkasan untuk screen reader */}
      <p className="sr-only">
        Grafik batang asupan kalori {days.length} hari terakhir. Rata-rata{" "}
        {fmtID(avgKcal)} kkal per hari dengan target {fmtID(target)} kkal.{" "}
        {daysMet} dari {days.length} hari berada di kisaran target.
      </p>

      <svg
        viewBox={`0 0 ${totalW} ${h}`}
        className="w-full h-48 overflow-visible"
        role="img"
        aria-label={`Grafik batang kalori ${days.length} hari dengan target ${fmtID(target)} kkal`}
      >
        <defs>
          <pattern
            id="bh-over-target-hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="var(--data-fat)" fillOpacity="0.85" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="var(--color-paper-2)"
              strokeWidth="2"
              strokeOpacity="0.5"
            />
          </pattern>
        </defs>

        {/* Sumbu Y & garis kisi */}
        {[
          { val: 0, y: baseLine },
          { val: midVal, y: midY },
          { val: yTop, y: topPad },
        ].map((tick) => (
          <g key={tick.val}>
            <line
              x1={leftPad}
              y1={tick.y}
              x2={totalW}
              y2={tick.y}
              stroke="var(--color-rule)"
              strokeWidth="1"
            />
            <text
              x={leftPad - 6}
              y={tick.y + 4}
              textAnchor="end"
              fill="var(--color-muted)"
              fontSize="11"
              className="font-mono bh-num"
            >
              {fmtID(tick.val)}
            </text>
          </g>
        ))}

        {/* Garis Target */}
        <line
          x1={leftPad}
          y1={targetY}
          x2={totalW}
          y2={targetY}
          stroke="var(--color-accent)"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />

        {days.map((d, i) => {
          const isSelected = i === activeIdx;
          const overTarget = d.calories > target;
          const barH =
            d.calories > 0
              ? Math.max(4, Math.round((d.calories / yTop) * chartH))
              : 0;
          const x = leftPad + i * colW + 15;
          const y = baseLine - barH;
          return (
            <g
              key={d.date}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectDate?.(d.date)}
            >
              <title>{`${d.date}: ${fmtID(Math.round(d.calories))} kkal`}</title>
              {barH > 0 ? (
                <rect
                  x={x}
                  y={y}
                  width="32"
                  height={barH}
                  rx="4"
                  fill={
                    overTarget
                      ? "url(#bh-over-target-hatch)"
                      : isSelected
                        ? "var(--color-accent)"
                        : "var(--color-ink)"
                  }
                  opacity={isSelected || overTarget ? 1 : 0.28}
                  stroke={isSelected ? "var(--color-ink)" : "none"}
                  strokeWidth={isSelected ? "1.5" : "0"}
                />
              ) : (
                <rect
                  x={x}
                  y={baseLine - 2}
                  width="32"
                  height="2"
                  rx="1"
                  fill="var(--data-track)"
                />
              )}

              {/* Label nilai di atas batang untuk hari terpilih atau tertinggi */}
              {isSelected && barH > 0 && (
                <text
                  x={x + 16}
                  y={Math.max(12, y - 6)}
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="11"
                  fontWeight="600"
                  className="font-mono bh-num"
                >
                  {fmtID(Math.round(d.calories))}
                </text>
              )}

              <text
                x={x + 16}
                y={h - 8}
                textAnchor="middle"
                fill={isSelected ? "var(--color-accent)" : "var(--color-muted)"}
                fontWeight={isSelected ? "600" : "400"}
                fontSize="11"
                className="font-mono bh-num"
              >
                {d.date.slice(5)}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Tombol pilih hari (akses keyboard & target sentuh 44px) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4 border-t-2 border-dashed border-accent" />
          <span>Target {fmtID(target)} kkal</span>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[2px] border border-ink bg-accent" />
            <span>Hari terpilih</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[2px] bg-ink/30" />
            <span>Sesuai target</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-[2px] bg-fat"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(255,255,255,0.4) 2px, rgba(255,255,255,0.4) 4px)",
              }}
            />
            <span>Melebihi target (pola garis)</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function MeterBar({
  label,
  value,
  target,
  unit,
  color = "var(--color-accent)",
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
  color?: string;
}) {
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((value / safeTarget) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-ink-2">{label}</span>
        <span className="font-mono text-xs text-ink bh-num">
          {fmtID(Math.round(value))} / {fmtID(target)} {unit}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={target}
        className="h-2 w-full overflow-hidden rounded-full bg-track"
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${value > 0 ? Math.max(pct, 3) : 0}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

export function DotMatrixTrend({
  values,
  labels,
  peakLabel,
}: {
  values: number[];
  labels: string[];
  peakLabel?: string;
}) {
  const max = Math.max(1, ...values);
  const rows = 5;

  return (
    <div className="space-y-2.5">
      <div className="flex items-end justify-between gap-1.5">
        {values.map((v, colIdx) => {
          const filled = v <= 0 ? 0 : Math.max(1, Math.round((v / max) * rows));
          const isPeak = v > 0 && v === max;
          const isToday = colIdx === values.length - 1;
          return (
            <div
              key={`${labels[colIdx] ?? colIdx}-${colIdx}`}
              className="flex flex-col items-center gap-1.5"
              title={`${labels[colIdx] ?? ""}: ${fmtID(v)} langkah`}
            >
              <div className="flex flex-col-reverse gap-1">
                {Array.from({ length: rows }).map((_, rowIdx) => {
                  const active = rowIdx < filled;
                  return (
                    <span
                      key={rowIdx}
                      className={`size-2 rounded-[2px] ${
                        active
                          ? isPeak
                            ? "bg-accent"
                            : isToday
                              ? "bg-ink"
                              : "bg-ink/40"
                          : "bg-track"
                      }`}
                    />
                  );
                })}
              </div>
              <span
                className={`font-mono text-[10px] bh-num ${
                  isToday ? "font-semibold text-ink" : "text-muted"
                }`}
              >
                {labels[colIdx] ?? ""}
              </span>
            </div>
          );
        })}
      </div>
      {peakLabel && (
        <div className="text-xs text-muted text-right">{peakLabel}</div>
      )}
    </div>
  );
}
