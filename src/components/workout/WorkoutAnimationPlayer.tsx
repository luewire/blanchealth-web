"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, Sparkles, Timer } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  IntervalTimerStep,
  PlannedMove,
  RunSegment,
} from "@/lib/workoutProgram";

interface WorkoutAnimationPlayerProps {
  move: PlannedMove;
  runSegments?: RunSegment[];
  timerSteps?: IntervalTimerStep[];
  waterBonusMl?: number;
}

const FRAME_SEQUENCE = [1, 2, 3, 2] as const;

const GIF_SLUGS = new Set([
  "bench-press",
  "incline-bench-press",
  "barbell-row",
  "overhead-press",
  "plank",
  "machine-chest-press",
  "pec-deck",
  "lat-pulldown",
  "seated-row",
  "machine-shoulder-press",
  "cable-lateral-raise",
  "face-pull",
  "tricep-pushdown",
  "dumbbell-bench-press",
  "one-arm-dumbbell-row",
  "seated-dumbbell-press",
  "dead-bug",
  "push-up",
  "incline-push-up",
  "doorway-row",
  "towel-row",
  "pike-push-up",
  "squat",
  "romanian-deadlift",
  "walking-lunge",
  "standing-calf-raise",
  "leg-press",
  "hack-squat",
  "leg-extension",
  "seated-leg-curl",
  "goblet-squat",
  "dumbbell-romanian-deadlift",
  "calf-raise",
  "single-leg-calf-raise",
  "glute-bridge-march",
  "hip-thrust",
  "step-up",
  "cycling",
  "treadmill-incline-walk",
  "high-knees",
  "leg-swings-stretch",
  "worlds-greatest-stretch",
  "wall-calf-stretch",
  "kneeling-hip-flexor-stretch",
  "running",
  "cat-cow-stretch",
  "childs-pose",
  "bird-dog",
]);

function parseTempoDurationsMs(tempo: string): [number, number, number, number] {
  const parts = tempo.split("-").map((n) => Number(n.trim()));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
    // Format mis. 3-1-1 atau 2-1-2 -> disesuaikan agar ritme visual nyaman dilihat
    const eccentric = Math.max(950, parts[0] * 550);
    const hold = Math.max(700, (parts[1] || 1) * 750);
    const concentric = Math.max(850, (parts[2] || 1) * 550);
    return [950, concentric, hold + 250, eccentric];
  }
  if (tempo.toLowerCase().includes("tahan")) {
    return [1200, 1100, 2200, 1100];
  }
  return [1050, 950, 1250, 1050];
}

const PHASE_LABELS: Record<number, { stage: string; breath: string }> = {
  0: { stage: "Posisi Awal", breath: "Siap & tarik napas" },
  1: { stage: "Fase Gerak", breath: "Kontrol jalur gerak" },
  2: { stage: "Puncak Kontraksi", breath: "Buang napas / kunci" },
  3: { stage: "Turun Terkontrol", breath: "Tarik napas perlahan" },
};

function formatMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function WorkoutAnimationPlayer({
  move,
  runSegments,
  timerSteps,
  waterBonusMl,
}: WorkoutAnimationPlayerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(!prefersReducedMotion);
  const [manualFrame, setManualFrame] = useState<1 | 2 | 3 | null>(null);
  const isRunCore =
    Boolean(runSegments && runSegments.length > 0) &&
    (move.slug === "running" ||
      move.slug === "cycling" ||
      move.slug === "treadmill-incline-walk");
  const [runView, setRunView] = useState<"pace" | "timer" | "form">(
    isRunCore ? "pace" : "form",
  );
  const hasGif = GIF_SLUGS.has(move.slug);
  const [visualStyle, setVisualStyle] = useState<"gif" | "steps">(
    hasGif ? "gif" : "steps",
  );
  const [timerIdx, setTimerIdx] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerRemainingSec, setTimerRemainingSec] = useState(
    timerSteps?.[0]?.durationSec ?? 60,
  );

  useEffect(() => {
    setStepIdx(0);
    setManualFrame(null);
    setVisualStyle(GIF_SLUGS.has(move.slug) ? "gif" : "steps");
    setTimerIdx(0);
    setTimerRunning(false);
    setTimerRemainingSec(timerSteps?.[0]?.durationSec ?? 60);
    setRunView(
      runSegments &&
        runSegments.length > 0 &&
        (move.slug === "running" ||
          move.slug === "cycling" ||
          move.slug === "treadmill-incline-walk")
        ? "pace"
        : "form",
    );
  }, [move.slug, runSegments, timerSteps]);

  useEffect(() => {
    if (!timerRunning || !timerSteps || timerSteps.length === 0) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev > 1) return prev - 1;
        if (timerIdx + 1 < timerSteps.length) {
          const nextIdx = timerIdx + 1;
          setTimerIdx(nextIdx);
          return timerSteps[nextIdx].durationSec;
        }
        setTimerRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerIdx, timerSteps]);

  const durations = useMemo(
    () => parseTempoDurationsMs(move.tempo),
    [move.tempo],
  );

  useEffect(() => {
    if (prefersReducedMotion || !playing || manualFrame !== null) return;
    const ms = durations[stepIdx % 4];
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => (prev + 1) % FRAME_SEQUENCE.length);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [playing, manualFrame, stepIdx, durations]);

  const activeFrame = manualFrame ?? FRAME_SEQUENCE[stepIdx % 4];
  const frameUrl = `/workout-frames/${move.slug}/frame-${activeFrame}.png`;
  const phase =
    manualFrame !== null
      ? {
          stage:
            manualFrame === 1
              ? "Posisi Awal"
              : manualFrame === 2
                ? "Transisi Tengah"
                : "Puncak Kontraksi",
          breath: "Mode langkah manual",
        }
      : PHASE_LABELS[stepIdx % 4];

  const totalRunMins = useMemo(
    () => (runSegments ?? []).reduce((acc, s) => acc + s.minutes, 0),
    [runSegments],
  );

  return (
    <div className="flex flex-col justify-between gap-3 rounded-well border border-rule bg-paper-3/65 p-3.5 sm:p-4">
      {/* Header Stage */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {move.phaseLabel && (
              <Badge variant="outline" className="text-xs px-1.5 py-0">
                {move.phaseLabel}
              </Badge>
            )}
            <span className="text-xs font-semibold text-ink truncate">
              {move.name}
            </span>
          </div>
          <p className="text-xs text-muted font-mono bh-num">
            {move.sets} × {move.reps} · {move.rir} · Tempo {move.tempo}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {hasGif && (!isRunCore || runView === "form") && (
            <div className="inline-flex rounded-full border border-rule bg-paper-2 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setVisualStyle("gif")}
                className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
                  visualStyle === "gif"
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                Animasi
              </button>
              <button
                type="button"
                onClick={() => setVisualStyle("steps")}
                className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
                  visualStyle === "steps"
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                3-Step
              </button>
            </div>
          )}

          {runSegments && runSegments.length > 0 && isRunCore && (
            <div className="inline-flex rounded-full border border-rule bg-paper-2 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setRunView("pace")}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  runView === "pace"
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                Zona
              </button>
              {timerSteps && timerSteps.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRunView("timer")}
                  className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                    runView === "timer"
                      ? "bg-accent text-accent-ink"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Timer
                </button>
              )}
              <button
                type="button"
                onClick={() => setRunView("form")}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  runView === "form"
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                Postur
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Preload 3 frames invisibly so transitions never flicker */}
      <div className="sr-only" aria-hidden="true">
        <img src={`/workout-frames/${move.slug}/frame-1.png`} alt="" />
        <img src={`/workout-frames/${move.slug}/frame-2.png`} alt="" />
        <img src={`/workout-frames/${move.slug}/frame-3.png`} alt="" />
      </div>

      {/* Main Visual Stage */}
      {runView === "timer" && timerSteps && timerSteps.length > 0 ? (
        <div className="space-y-3 rounded-well border border-rule bg-paper-2 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Timer size={14} className="text-accent" />
              Tahap {timerIdx + 1}/{timerSteps.length}
            </span>
            <Badge variant="outline" className="text-xs">
              {timerSteps[timerIdx]?.phase === "work"
                ? "Fase Kerja"
                : timerSteps[timerIdx]?.phase === "rest"
                  ? "Jeda Pulih"
                  : timerSteps[timerIdx]?.phase === "warmup"
                    ? "Pemanasan"
                    : "Pendinginan"}
            </Badge>
          </div>

          <div className="py-2 text-center space-y-1">
            <div className="text-xs font-medium text-ink-2">
              {timerSteps[timerIdx]?.label}
            </div>
            <div className="bh-figure text-4xl text-accent">
              {formatMmSs(timerRemainingSec)}
            </div>
            <p className="text-xs text-muted">
              {timerSteps[timerIdx]?.cue}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            <Button
              variant="default"
              size="sm"
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? <Pause size={13} /> : <Play size={13} />}
              {timerRunning ? "Jeda" : "Mulai"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={timerIdx + 1 >= timerSteps.length}
              onClick={() => {
                if (timerIdx + 1 < timerSteps.length) {
                  const next = timerIdx + 1;
                  setTimerIdx(next);
                  setTimerRemainingSec(timerSteps[next].durationSec);
                }
              }}
            >
              <SkipForward size={13} />
              Lanjut Tahap
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Reset timer"
              onClick={() => {
                setTimerRunning(false);
                setTimerIdx(0);
                setTimerRemainingSec(timerSteps[0].durationSec);
              }}
            >
              <RotateCcw size={13} />
            </Button>
          </div>
        </div>
      ) : runView === "pace" && runSegments && runSegments.length > 0 ? (
        <div className="space-y-3 rounded-well border border-rule bg-paper-2 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">
              Struktur Sesi ({totalRunMins} menit)
            </span>
            {typeof waterBonusMl === "number" && waterBonusMl > 0 && (
              <span className="font-mono text-accent bh-num">
                Rehidrasi +{waterBonusMl} ml
              </span>
            )}
          </div>

          <div
            className="flex h-28 items-end gap-1.5 pt-3"
            role="img"
            aria-label="Grafik zona intensitas lari"
          >
            {runSegments.map((seg, idx) => {
              const widthPct = Math.max(
                12,
                Math.round((seg.minutes / Math.max(1, totalRunMins)) * 100),
              );
              const heightClass =
                seg.zone === "tempo"
                  ? "h-24 bg-accent"
                  : seg.zone === "zone2"
                    ? "h-16 bg-[var(--data-water)]"
                    : "h-9 bg-paper-3 border border-rule-strong";
              return (
                <motion.div
                  key={`${seg.label}-${idx}`}
                  initial={{ scaleY: 0.2, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{
                    duration: 0.35,
                    delay: idx * 0.05,
                    ease: "easeOut",
                  }}
                  style={{ width: `${widthPct}%`, transformOrigin: "bottom" }}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="font-mono text-xs text-muted bh-num">
                    {seg.minutes}m
                  </span>
                  <div
                    className={`w-full rounded-t-[6px] transition-colors ${heightClass}`}
                    title={`${seg.label} (${seg.minutes} mnt · ${seg.rpe})`}
                  />
                  <span className="w-full truncate text-center text-xs text-ink-2">
                    {seg.label}
                  </span>
                </motion.div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-2.5 text-xs text-muted">
            <span>
              Panduan Talk-Test: <strong className="text-ink">Zona 2</strong> =
              bisa ngobrol kalimat utuh tanpa terengah.
            </span>
            <button
              type="button"
              onClick={() => setRunView("form")}
              className="text-accent underline hover:opacity-85"
            >
              Lihat siluet gerak →
            </button>
          </div>
        </div>
      ) : hasGif && visualStyle === "gif" ? (
        <div className="relative flex h-52 sm:h-56 w-full items-center justify-center overflow-hidden rounded-well border border-rule bg-white">
          <img
            src={`/workout-gifs/${move.slug}.gif`}
            alt={`Animasi gerakan ${move.name}`}
            width={180}
            height={180}
            className="h-44 w-44 sm:h-48 sm:w-48 object-contain"
          />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/90 px-2.5 py-1 text-xs text-neutral-800 backdrop-blur-xs">
            <span className="size-1.5 rounded-full bg-amber-500" />
            <span className="font-medium">Tempo {move.tempo}</span>
          </div>
        </div>
      ) : (
        <div className="relative flex h-52 sm:h-56 w-full items-center justify-center overflow-hidden rounded-well border border-rule bg-paper-2">
          {/* Subtle ambient radial glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              background:
                activeFrame === 3
                  ? "radial-gradient(circle at 50% 55%, color-mix(in oklab, var(--color-accent) 32%, transparent), transparent 68%)"
                  : "radial-gradient(circle at 50% 55%, color-mix(in oklab, var(--color-ink) 10%, transparent), transparent 68%)",
            }}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={`${move.slug}-${activeFrame}`}
              initial={{ opacity: 0.35, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.25, scale: 0.99 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              role="img"
              aria-label={`${move.name} — ${phase.stage}`}
              className={`h-44 w-44 sm:h-48 sm:w-48 transition-colors ${
                activeFrame === 3 ? "bg-accent" : "bg-ink"
              }`}
              style={{
                WebkitMaskImage: `url(${frameUrl})`,
                maskImage: `url(${frameUrl})`,
                WebkitMaskSize: "contain",
                maskSize: "contain",
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
              }}
            />
          </AnimatePresence>

          {/* Top-left live phase & breath cue */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full border border-rule bg-paper/90 px-2.5 py-1 text-xs backdrop-blur-xs">
            <span
              className={`size-1.5 rounded-full ${
                activeFrame === 3 ? "bg-accent" : "bg-ink-2"
              }`}
            />
            <span className="font-medium text-ink">{phase.stage}</span>
            <span className="hidden sm:inline text-muted">· {phase.breath}</span>
          </div>

          {/* Bottom-right Play/Pause + Frame 1-2-3 controls */}
          <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded-full border border-rule bg-paper/90 p-1 backdrop-blur-xs">
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-7 rounded-full"
              aria-label={playing && manualFrame === null ? "Jeda animasi" : "Putar animasi"}
              onClick={() => {
                if (manualFrame !== null) {
                  setManualFrame(null);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
            >
              {playing && manualFrame === null ? (
                <Pause size={12} />
              ) : (
                <Play size={12} />
              )}
            </Button>
            {([1, 2, 3] as const).map((f) => {
              const isSelected = activeFrame === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setManualFrame(f);
                    setPlaying(false);
                  }}
                  aria-label={`Lihat posisi ${f}`}
                  className={`size-6 rounded-full font-mono text-xs font-medium transition-colors bh-num ${
                    isSelected
                      ? "bg-accent text-accent-ink"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Indonesian Form Cue */}
      <div className="flex items-start gap-2 text-xs leading-relaxed text-ink-2">
        <Sparkles size={14} className="mt-0.5 shrink-0 text-accent" />
        <span>{move.cueId}</span>
      </div>
    </div>
  );
}
