"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Dumbbell,
  Flame,
  Info,
  Settings2,
  SkipForward,
} from "lucide-react";
import type {
  DailySummary,
  WorkoutEquipment,
  WorkoutMode,
  WorkoutReadiness,
} from "@/lib/convexClient";
import { fmtDuration, fmtID } from "@/lib/utils";
import {
  EQUIPMENT_META,
  type ExperienceLevel,
  type IntervalVariant,
  MODE_META,
  type PainReported,
  type SessionStatus,
  buildWeekSchedule,
  roundProtein5g,
} from "@/lib/workoutProgram";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Surface } from "@/components/ui/surface";
import { MuscleVolumeMap } from "@/components/workout/MuscleVolumeMap";
import { WorkoutAnimationPlayer } from "@/components/workout/WorkoutAnimationPlayer";

interface TodayProgramCardProps {
  activeDate: string;
  mode: WorkoutMode;
  equipment: WorkoutEquipment;
  daysPerWeek: number;
  preferLowImpact: boolean;
  proteinPerKg: number;
  smoothedWeight: { weightKg: number; sourceLabel: string } | null;
  activeDateSleepMinutes?: number;
  lastSyncedSleepDate?: string;
  caloriesNow: number;
  targetCalories: number;
  proteinNow: number;
  targetProtein: number;
  waterNow: number;
  summaries: DailySummary[];
  hasGoogleHealthConnected: boolean;
  localReadinessByDate: Record<string, WorkoutReadiness>;
  localStatusByDate: Record<string, SessionStatus | undefined>;
  onChangeMode: (mode: WorkoutMode) => void;
  onChangeEquipment: (eq: WorkoutEquipment) => void;
  onChangeReadiness: (dateStr: string, readiness: WorkoutReadiness) => void;
  onSetSessionStatus: (
    dateStr: string,
    status: SessionStatus,
    sessionKey: string,
    sessionTitle: string,
  ) => void;
  onQuickAddWater: (ml: number) => void;
  onOpenTargetSettings: () => void;
  onDisableProgram: () => void;
}

export function TodayProgramCard({
  activeDate,
  mode,
  equipment,
  daysPerWeek,
  preferLowImpact,
  proteinPerKg,
  smoothedWeight,
  activeDateSleepMinutes,
  lastSyncedSleepDate,
  caloriesNow,
  targetCalories,
  proteinNow,
  targetProtein,
  waterNow,
  summaries,
  hasGoogleHealthConnected: _hasGoogleHealthConnected,
  localReadinessByDate,
  localStatusByDate,
  onChangeMode,
  onChangeEquipment,
  onChangeReadiness,
  onSetSessionStatus,
  onQuickAddWater,
  onOpenTargetSettings,
  onDisableProgram,
}: TodayProgramCardProps) {
  const [inspectedDate, setInspectedDate] = useState<string>(activeDate);
  const [selectedMoveIdx, setSelectedMoveIdx] = useState<number>(0);
  const [showMuscleMap, setShowMuscleMap] = useState<boolean>(false);
  const [muscleMapScope, setMuscleMapScope] = useState<"session" | "weekly">(
    "session",
  );
  const [swapIndices, setSwapIndices] = useState<Record<string, number>>({});
  const [intervalVariant, setIntervalVariant] =
    useState<IntervalVariant>("run_walk_1_1");
  const [experience, setExperience] = useState<ExperienceLevel>("regular");
  const [painReported, setPainReported] = useState<PainReported>("none");
  const [sessionRpe, setSessionRpe] = useState<number>(7);
  const [showProgramDrawer, setShowProgramDrawer] = useState<boolean>(false);
  const [confirmSkip, setConfirmSkip] = useState<boolean>(false);

  useEffect(() => {
    setInspectedDate(activeDate);
    setSwapIndices({});
  }, [activeDate, mode, equipment]);

  const week = useMemo(
    () =>
      buildWeekSchedule(
        activeDate,
        {
          mode,
          equipment,
          daysPerWeek,
          preferLowImpact,
          intervalVariant,
          experience,
          hasPainFlag: painReported === "interfering",
        },
        summaries,
        localReadinessByDate,
        localStatusByDate,
      ),
    [
      activeDate,
      mode,
      equipment,
      daysPerWeek,
      preferLowImpact,
      intervalVariant,
      experience,
      painReported,
      summaries,
      localReadinessByDate,
      localStatusByDate,
    ],
  );

  const activeDayPlan = useMemo(
    () =>
      week.days.find((d) => d.localDate === inspectedDate) ??
      week.days.find((d) => d.isToday) ??
      week.days[0],
    [week.days, inspectedDate],
  );

  const session = activeDayPlan.session;
  useEffect(() => {
    const mainIdx = session.moves.findIndex((m) => m.phaseLabel === "Inti");
    setSelectedMoveIdx(mainIdx >= 0 ? mainIdx : 0);
  }, [session.key, session.moves]);
  const resolvedMoves = useMemo(
    () =>
      session.moves.map((m, idx) => {
        const swapChoice = swapIndices[`${session.key}:${idx}`] ?? 0;
        if (swapChoice > 0 && m.alternatives && m.alternatives[swapChoice - 1]) {
          const alt = m.alternatives[swapChoice - 1];
          return {
            ...m,
            slug: alt.slug,
            name: alt.name,
            cueId: alt.cueId,
            muscles: alt.muscles,
          };
        }
        return m;
      }),
    [session.moves, session.key, swapIndices],
  );
  const safeMoveIdx =
    selectedMoveIdx < resolvedMoves.length ? selectedMoveIdx : 0;
  const activeMove = resolvedMoves[safeMoveIdx] ?? resolvedMoves[0];

  const isLowSleep =
    typeof activeDateSleepMinutes === "number" &&
    activeDateSleepMinutes > 0 &&
    activeDateSleepMinutes <= 360;

  // Hitung apakah pengguna butuh "Indonesian Lauk Rescue" (sisa kalori sempit tapi utang protein tinggi)
  const remProt = Math.max(0, targetProtein - proteinNow);
  const remCal = Math.max(250, targetCalories - caloriesNow);
  const needsProteinRescue =
    caloriesNow >= 700 && remProt >= 30 && (remProt / remCal) * 100 >= 8.5;

  const anchorProtTarget = smoothedWeight
    ? roundProtein5g(smoothedWeight.weightKg, proteinPerKg)
    : targetProtein;

  const readinessLabel =
    activeDayPlan.readiness === "full"
      ? "Latihan penuh hari ini"
      : activeDayPlan.readiness === "light"
        ? "Latihan ringan hari ini"
        : "Hari pemulihan ringan";

  const sleepInsightPrefix =
    typeof activeDateSleepMinutes === "number" && activeDateSleepMinutes > 0
      ? `Tidurmu ${fmtDuration(activeDateSleepMinutes)}, ${isLowSleep ? "agak kurang" : "cukup"}.`
      : lastSyncedSleepDate
        ? `Tidur hari ini belum sinkron.`
        : "Belum ada data tidur.";

  const combinedInsightLine = `${sleepInsightPrefix} ${readinessLabel}. Target protein ${anchorProtTarget} g (${proteinNow} g tercapai).`;

  return (
    <Surface
      id="program-hari-ini"
      className="space-y-5 p-5 sm:p-6 border-accent/25"
    >
      {/* Baris 1: Header ringkas + tombol "Atur program" */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Dumbbell size={16} strokeWidth={1.75} />
            </span>
            <h2 className="text-base font-semibold text-ink">
              Program Hari Ini
            </h2>
            <Badge variant="outline" className="font-mono text-xs bh-num">
              {week.completedSessions}/{Math.max(1, week.plannedSessions)} sesi pekan ini
            </Badge>
          </div>
          <p className="text-xs text-muted">
            {MODE_META[mode].shortLabel} · {EQUIPMENT_META[equipment].shortLabel}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="min-h-11 gap-2 px-3.5"
          aria-label="Atur program latihan"
          onClick={() => setShowProgramDrawer(true)}
        >
          <Settings2 size={16} />
          <span>Atur program</span>
        </Button>
      </div>

      {/* Baris 2: Tab hari mingguan — geser horizontal di mobile, 7 kolom di tablet/desktop */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-7 sm:overflow-visible sm:pb-0"
        role="tablist"
        aria-label="Jadwal latihan mingguan Senin sampai Minggu"
      >
        {week.days.map((d) => {
          const isSelected = d.localDate === activeDayPlan.localDate;
          const isRest = d.session.modality === "rest";
          return (
            <button
              key={d.localDate}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setInspectedDate(d.localDate);
                setSelectedMoveIdx(0);
                setConfirmSkip(false);
              }}
              className={`min-h-12 min-w-[74px] shrink-0 sm:min-w-0 sm:min-h-14 flex flex-col items-center justify-between rounded-well border px-2.5 py-2 text-left transition-colors ${
                isSelected
                  ? "border-accent bg-accent-soft/60 text-ink"
                  : d.isToday
                    ? "border-rule-strong bg-paper-3 text-ink"
                    : "border-rule bg-paper hover:bg-paper-3/60 text-muted"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="font-mono text-xs font-semibold bh-num">
                  {d.dayMedium}
                </span>
                {d.completed ? (
                  <span
                    className="inline-flex size-4 items-center justify-center rounded-full bg-accent text-accent-ink"
                    title="Sesi selesai"
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                ) : d.isToday ? (
                  <span className="size-1.5 rounded-full bg-accent" aria-label="Hari ini" />
                ) : null}
              </div>
              <span
                className={`w-full truncate text-left text-xs font-medium ${
                  isRest ? "text-muted" : "text-ink"
                }`}
              >
                {d.session.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Saran berhenti / ganti sesi bila pengguna melaporkan nyeri mengganggu */}
      {painReported === "interfering" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-error/35 bg-error-soft px-3.5 py-2.5 text-xs text-ink">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0 text-error" />
            <span>
              Nyeri mengganggu dilaporkan — disarankan hentikan atau ganti sesi
              ke aktivitas ringan, dan konsultasikan ke tenaga kesehatan bila
              keluhan menetap.
            </span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="min-h-11"
            onClick={() => onChangeReadiness(activeDayPlan.localDate, "recovery")}
          >
            Ganti ke Pemulihan
          </Button>
        </div>
      )}

      {/* Baris 3: Satu baris insight singkat (Tidur + Porsi + Protein) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-rule bg-paper px-3.5 py-2.5 text-xs">
        <p className="text-ink-2 leading-relaxed">{combinedInsightLine}</p>
        <div className="flex flex-wrap items-center gap-2">
          {session.waterBonusMl > 0 && activeDayPlan.isToday && (
            <button
              type="button"
              onClick={() => onQuickAddWater(500)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule bg-paper-2 px-3 text-xs font-medium text-ink transition-colors hover:border-accent"
            >
              <Droplets size={13} className="text-accent" />
              +500 ml Air ({fmtID(waterNow)} ml)
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowProgramDrawer(true)}
            className="inline-flex min-h-11 items-center text-xs font-medium text-accent underline hover:text-ink px-1"
          >
            Sesuaikan porsi
          </button>
        </div>
      </div>

      {needsProteinRescue && (
        <p className="rounded-well border border-accent/30 bg-accent-soft/40 px-3 py-2 text-xs leading-relaxed text-ink">
          <Flame size={13} className="mr-1.5 inline text-accent" />
          Sisa ~{fmtID(Math.max(0, targetCalories - caloriesNow))} kkal untuk mengejar{" "}
          <strong>{remProt} g protein</strong>: pilih dada ayam panggang, pepes ikan, putih telur, atau tempe kukus.
        </p>
      )}

      {/* Baris 4: Split-Stage — Daftar Langkah (Kiri) + Panel Animasi Desktop (Kanan) */}
      <div className="grid gap-5 md:grid-cols-12 items-start">
        <div className="md:col-span-6 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-ink">
                  {session.title}
                </h3>
                <span className="font-mono text-xs text-muted bh-num">
                  ~{session.durationMinutes} mnt
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">{session.summaryId}</p>
            </div>
            {resolvedMoves.length > 0 && (
              <span className="font-mono text-xs font-medium text-accent bh-num">
                Langkah {safeMoveIdx + 1} dari {resolvedMoves.length}
              </span>
            )}
          </div>

          <ul className="space-y-2" aria-label="Daftar langkah latihan">
            {resolvedMoves.map((m, idx) => {
              const isCurrent = idx === safeMoveIdx;
              const swapKey = `${session.key}:${idx}`;
              const hasAlts = Boolean(m.alternatives && m.alternatives.length > 0);
              return (
                <li
                  key={`${m.slug}-${idx}`}
                  className={`rounded-well border transition-colors ${
                    isCurrent
                      ? "border-accent bg-accent-soft/35"
                      : "border-rule bg-paper hover:bg-paper-3/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 p-3">
                    <button
                      type="button"
                      aria-expanded={isCurrent}
                      onClick={() => setSelectedMoveIdx(idx)}
                      className="flex flex-1 min-h-11 items-center gap-3 min-w-0 text-left"
                    >
                      <span
                        className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold bh-num ${
                          isCurrent
                            ? "bg-accent text-accent-ink"
                            : "bg-paper-3 text-muted"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-ink">
                            {m.name}
                          </span>
                          {m.phaseLabel && (
                            <span className="shrink-0 rounded-full bg-paper-3 px-2 py-0.5 text-xs text-muted">
                              {m.phaseLabel}
                            </span>
                          )}
                        </div>
                        <span className="block font-mono text-xs text-muted bh-num">
                          {m.sets} × {m.reps}
                        </span>
                      </div>
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className={`shrink-0 text-muted transition-transform duration-150 ${
                          isCurrent ? "rotate-180 text-accent" : ""
                        }`}
                      />
                    </button>

                    {hasAlts && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMoveIdx(idx);
                          setSwapIndices((prev) => ({
                            ...prev,
                            [swapKey]:
                              ((prev[swapKey] ?? 0) + 1) %
                              ((m.alternatives?.length ?? 0) + 1),
                          }));
                        }}
                        aria-label={`Tukar gerakan ${m.name}`}
                        title="Tukar ke gerakan alternatif"
                        className="inline-flex min-h-11 items-center gap-1 rounded-full border border-rule bg-paper-2 px-3 text-xs font-medium text-ink-2 hover:border-accent hover:text-ink shrink-0"
                      >
                        <ArrowLeftRight size={12} />
                        Tukar
                      </button>
                    )}
                  </div>

                  {/* Di mobile, animasi tampil di dalam accordion langkah yang dipilih */}
                  {isCurrent && (
                    <div className="border-t border-rule/70 p-3 md:hidden">
                      <WorkoutAnimationPlayer
                        move={m}
                        runSegments={session.runSegments}
                        timerSteps={session.timerSteps}
                        waterBonusMl={session.waterBonusMl}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Hierarki tombol: Selesai (primary), Lewati (secondary outline + konfirmasi ringan), Peta Otot (tautan teks) */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {activeDayPlan.status === "completed" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-xs font-medium text-ink">
                    <CheckCircle2 size={15} className="text-accent" />
                    Selesai dicatat
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-11"
                    onClick={() =>
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "planned",
                        session.key,
                        session.title,
                      )
                    }
                  >
                    Urungkan
                  </Button>
                </div>
              ) : activeDayPlan.status === "skipped" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule bg-paper-3 px-3.5 text-xs font-medium text-muted">
                    <SkipForward size={14} />
                    Dilewati (jadwal lain tetap aman)
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-11"
                    onClick={() =>
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "planned",
                        session.key,
                        session.title,
                      )
                    }
                  >
                    Urungkan
                  </Button>
                </div>
              ) : session.modality !== "rest" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="default"
                    size="md"
                    className="min-h-11 px-5"
                    onClick={() => {
                      setConfirmSkip(false);
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "completed",
                        session.key,
                        session.title,
                      );
                    }}
                  >
                    <Check size={16} />
                    Selesai
                  </Button>
                  {!confirmSkip ? (
                    <Button
                      variant="secondary"
                      size="md"
                      className="min-h-11"
                      onClick={() => setConfirmSkip(true)}
                    >
                      Lewati
                    </Button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-rule bg-paper px-2 py-1">
                      <span className="px-2 text-xs text-ink-2">Lewati sesi ini?</span>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="min-h-9"
                        onClick={() => {
                          setConfirmSkip(false);
                          onSetSessionStatus(
                            activeDayPlan.localDate,
                            "skipped",
                            session.key,
                            session.title,
                          );
                        }}
                      >
                        Ya, Lewati
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-9"
                        onClick={() => setConfirmSkip(false)}
                      >
                        Batal
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-xs text-muted">
                  Hari istirahat (2 hari per minggu).
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowMuscleMap((v) => !v)}
                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted underline hover:text-ink px-1"
              >
                <Activity size={14} />
                {showMuscleMap ? "Sembunyikan Peta Otot" : "Peta Otot & Volume"}
              </button>
            </div>

            {activeDayPlan.completed && session.modality !== "rest" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-rule bg-paper px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <label htmlFor="session-rpe-select" className="text-muted">
                    Tingkat usaha (1–10):
                  </label>
                  <select
                    id="session-rpe-select"
                    aria-label="Tingkat usaha latihan 1 sampai 10"
                    value={sessionRpe}
                    onChange={(e) => setSessionRpe(Number(e.target.value))}
                    className="min-h-9 rounded border border-rule bg-paper-2 px-2 py-1 font-mono text-ink bh-num"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
                      <option key={r} value={r}>
                        {r}/10
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Keluhan nyeri">
                  <span className="text-muted mr-1">Nyeri:</span>
                  {(
                    [
                      { id: "none", label: "Tidak ada" },
                      { id: "mild", label: "Ringan" },
                      { id: "interfering", label: "Mengganggu" },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={painReported === p.id}
                      onClick={() => setPainReported(p.id)}
                      className={`min-h-9 rounded-full px-3 py-1 font-medium transition-colors ${
                        painReported === p.id
                          ? p.id === "interfering"
                            ? "bg-error text-white"
                            : "bg-accent text-accent-ink"
                          : "bg-paper-2 text-muted hover:text-ink"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="flex items-start gap-1.5 text-xs text-muted">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              Mengubah jadwal atau melewatkan sesi tidak menghapus riwayat maupun memutus catatan konsistensimu.
            </span>
          </p>
        </div>

        {/* Kolom Kanan (Desktop): Live Animation Stage + Expandable Muscle Map */}
        <div className="md:col-span-6 space-y-3">
          {activeMove && (
            <div className="hidden md:block">
              <WorkoutAnimationPlayer
                move={activeMove}
                runSegments={session.runSegments}
                timerSteps={session.timerSteps}
                waterBonusMl={session.waterBonusMl}
              />
            </div>
          )}

          {showMuscleMap && (
            <div className="space-y-2">
              <div className="flex items-center justify-end gap-1.5 text-xs" role="radiogroup" aria-label="Cakupan peta otot">
                <button
                  type="button"
                  role="radio"
                  aria-checked={muscleMapScope === "session"}
                  onClick={() => setMuscleMapScope("session")}
                  className={`min-h-11 rounded-full px-3 font-medium ${
                    muscleMapScope === "session"
                      ? "bg-accent text-accent-ink"
                      : "bg-paper-3 text-muted hover:text-ink"
                  }`}
                >
                  Sesi Ini
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={muscleMapScope === "weekly"}
                  onClick={() => setMuscleMapScope("weekly")}
                  className={`min-h-11 rounded-full px-3 font-medium ${
                    muscleMapScope === "weekly"
                      ? "bg-accent text-accent-ink"
                      : "bg-paper-3 text-muted hover:text-ink"
                  }`}
                >
                  Total Mingguan
                </button>
              </div>
              <MuscleVolumeMap
                sessionMoves={resolvedMoves}
                weekDays={week.days}
                mode={muscleMapScope}
              />
            </div>
          )}
        </div>
      </div>

      {/* Footer Atribusi */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-rule pt-3 text-xs text-muted">
        <span>
          Panduan kebugaran umum, bukan nasihat medis. Animasi:{" "}
          <a
            href="https://gymvisual.com/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink"
          >
            Gym visual
          </a>
          {" · "}
          <a
            href="https://github.com/bryllim/workout-guide"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink"
          >
            Bryl Lim / Everkinetic (CC BY-SA 4.0)
          </a>
        </span>
        <button
          type="button"
          onClick={onDisableProgram}
          className="self-start sm:self-auto min-h-11 text-muted underline hover:text-ink"
        >
          Sembunyikan program latihan
        </button>
      </div>

      {/* Panel / Dialog "Atur program" — semua 4 set toggle + porsi kesiapan */}
      <Dialog open={showProgramDrawer} onOpenChange={setShowProgramDrawer}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Atur program latihan</DialogTitle>
            <DialogDescription>
              Sesuaikan fokus latihan, alat yang tersedia, pengalaman, dan porsi hari ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2 text-sm">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-muted">Fokus program</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Fokus program">
                {(["hybrid", "strength", "endurance"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    onClick={() => onChangeMode(m)}
                    className={`min-h-11 rounded-well border px-3 py-2 text-xs font-medium transition-colors ${
                      mode === m
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-rule bg-paper text-ink-2 hover:text-ink"
                    }`}
                  >
                    {MODE_META[m].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-muted">Peralatan</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Peralatan latihan">
                {(["gym", "dumbbell", "home"] as const).map((eq) => (
                  <button
                    key={eq}
                    type="button"
                    role="radio"
                    aria-checked={equipment === eq}
                    onClick={() => onChangeEquipment(eq)}
                    className={`min-h-11 rounded-well border px-3 py-2 text-xs font-medium transition-colors ${
                      equipment === eq
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-rule bg-paper text-ink-2 hover:text-ink"
                    }`}
                  >
                    {EQUIPMENT_META[eq].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-muted">Pengalaman latihan</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tingkat pengalaman">
                {(
                  [
                    { id: "beginner", label: "Pemula" },
                    { id: "returning", label: "Kembali aktif" },
                    { id: "regular", label: "Terbiasa" },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    role="radio"
                    aria-checked={experience === lvl.id}
                    onClick={() => setExperience(lvl.id)}
                    className={`min-h-11 rounded-well border px-3 py-2 text-xs font-medium transition-colors ${
                      experience === lvl.id
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-rule bg-paper text-ink-2 hover:text-ink"
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {(mode === "endurance" || mode === "hybrid") && (
              <div className="space-y-2">
                <span className="block text-xs font-medium text-muted">
                  Jenis sesi lari cepat mingguan
                </span>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pilihan sesi interval">
                  {(
                    [
                      { id: "run_walk_1_1", label: "Lari-Jalan 1:1 (Pemula)" },
                      { id: "norwegian_4x4", label: "Interval 4×4 Menit (Menengah)" },
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      role="radio"
                      aria-checked={intervalVariant === v.id}
                      onClick={() => setIntervalVariant(v.id)}
                      className={`min-h-11 rounded-well border px-3 py-2 text-xs font-medium transition-colors ${
                        intervalVariant === v.id
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-rule bg-paper text-ink-2 hover:text-ink"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(session.modality !== "rest" || activeDayPlan.readiness !== "full") && (
              <div className="space-y-2">
                <span className="block text-xs font-medium text-muted">
                  Porsi kesiapan hari ini ({activeDayPlan.dayMedium})
                </span>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Porsi kesiapan latihan">
                  {(
                    [
                      { id: "full", label: "Penuh" },
                      { id: "light", label: "Ringan (-1 Set)" },
                      { id: "recovery", label: "Pemulihan" },
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      role="radio"
                      aria-checked={activeDayPlan.readiness === chip.id}
                      onClick={() => onChangeReadiness(activeDayPlan.localDate, chip.id)}
                      className={`min-h-11 rounded-well border px-3 py-2 text-xs font-medium transition-colors ${
                        activeDayPlan.readiness === chip.id
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-rule bg-paper text-ink-2 hover:text-ink"
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3">
              <button
                type="button"
                onClick={() => {
                  setShowProgramDrawer(false);
                  onOpenTargetSettings();
                }}
                className="min-h-11 text-xs font-medium text-accent underline hover:text-ink"
              >
                Atur hari/minggu &amp; target protein
              </button>
              <Button
                variant="default"
                size="md"
                className="min-h-11"
                onClick={() => setShowProgramDrawer(false)}
              >
                Selesai
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Surface>
  );
}
