"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Info,
  Moon,
  Settings2,
  SkipForward,
  UserCheck,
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
import { Surface, Well } from "@/components/ui/surface";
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

  return (
    <Surface
      id="program-hari-ini"
      className="space-y-5 p-5 sm:p-6 border-accent/25"
    >
      {/* Baris 1: Header Mode, Alat, & Skor Konsistensi Mingguan */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-rule pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Dumbbell size={14} strokeWidth={1.85} />
            </span>
            <h2 className="text-base font-semibold text-ink">
              Program Hari Ini &amp; Rencana Mingguan
            </h2>
            <Badge variant="warn" className="text-[11px]">
              {MODE_META[mode].effectBadge}
            </Badge>
            <Badge variant="outline" className="font-mono text-[11px] bh-num">
              {week.completedSessions}/{Math.max(1, week.plannedSessions)} sesi
              pekan ini
            </Badge>
          </div>
          <p className="text-xs text-muted">{MODE_META[mode].tagline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Mode Switcher */}
          <div
            className="inline-flex rounded-full border border-rule bg-paper p-0.5 text-xs"
            role="group"
            aria-label="Pilih mode program olahraga"
          >
            {(["hybrid", "strength", "endurance"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeMode(m)}
                className={`min-h-8 rounded-full px-2.5 py-1 font-medium transition-colors ${
                  mode === m
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                {MODE_META[m].shortLabel}
              </button>
            ))}
          </div>

          {/* Quick Equipment Switcher */}
          <div
            className="inline-flex rounded-full border border-rule bg-paper p-0.5 text-xs"
            role="group"
            aria-label="Pilih ketersediaan alat"
          >
            {(["gym", "dumbbell", "home"] as const).map((eq) => (
              <button
                key={eq}
                type="button"
                onClick={() => onChangeEquipment(eq)}
                className={`min-h-8 rounded-full px-2.5 py-1 font-medium transition-colors ${
                  equipment === eq
                    ? "bg-paper-3 text-ink shadow-2xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {EQUIPMENT_META[eq].shortLabel}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Atur detail program di tab Target"
            title="Pengaturan detail Program & Protein"
            onClick={onOpenTargetSettings}
          >
            <Settings2 size={15} />
          </Button>
        </div>
      </div>

      {/* Baris 2: Strip Workout Plan Mingguan (Senin - Minggu, 44px touch-safe) */}
      <div
        className="grid grid-cols-7 gap-1 sm:gap-2"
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
              }}
              className={`min-h-12 sm:min-h-14 flex flex-col items-center justify-between rounded-well border px-1 py-1.5 sm:px-2.5 sm:py-2 text-left transition-all ${
                isSelected
                  ? "border-accent bg-accent-soft/60 text-ink shadow-2xs"
                  : d.isToday
                    ? "border-rule-strong bg-paper-3 text-ink"
                    : "border-rule bg-paper hover:bg-paper-3/60 text-muted"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-0.5">
                <span className="font-mono text-[10px] sm:text-[11px] font-semibold bh-num">
                  <span className="sm:hidden">{d.dayShort}</span>
                  <span className="hidden sm:inline">{d.dayMedium}</span>
                </span>
                {d.completed ? (
                  <span
                    className="inline-flex size-3.5 items-center justify-center rounded-full bg-accent text-accent-ink"
                    title="Sesi selesai"
                  >
                    <Check size={9} strokeWidth={3} />
                  </span>
                ) : d.isToday ? (
                  <span className="size-1.5 rounded-full bg-accent" />
                ) : null}
              </div>
              <span
                className={`w-full truncate text-center sm:text-left text-[10px] sm:text-[11px] font-medium ${
                  isRest ? "text-muted" : "text-ink"
                }`}
              >
                <span className="sm:hidden">
                  {d.session.modality === "rest"
                    ? "Pulih"
                    : d.session.shortTitle
                        .replace("Upper A", "Up A")
                        .replace("Upper B", "Up B")
                        .replace("Lower A", "Lw A")
                        .replace("Lower B", "Lw B")
                        .replace("Upper", "Up")
                        .replace("Lower", "Lw")
                        .replace("Full Body", "Full")
                        .replace("Easy Run", "Easy")
                        .replace("Easy 28m", "Easy")
                        .replace("Easy 35m", "Easy")
                        .replace("Prehab", "Prh")}
                </span>
                <span className="hidden sm:inline">{d.session.shortTitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Baris 2b: Preferensi Pengalaman & Pilihan Sesi Interval (tanpa memaksa rotasi) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-rule bg-paper px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-ink">Pengalaman:</span>
          <div className="inline-flex rounded-full border border-rule bg-paper-2 p-0.5 text-[11px]">
            {(
              [
                { id: "beginner", label: "Pemula" },
                { id: "returning", label: "Kembali" },
                { id: "regular", label: "Terbiasa" },
              ] as const
            ).map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setExperience(lvl.id)}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  experience === lvl.id
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        {(mode === "endurance" || mode === "hybrid") && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted">Sesi Kualitas:</span>
            <div className="inline-flex rounded-full border border-rule bg-paper-2 p-0.5 text-[11px]">
              {(
                [
                  { id: "run_walk_1_1", label: "Interval 1:1" },
                  { id: "norwegian_4x4", label: "Norwegian 4×4" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setIntervalVariant(v.id)}
                  className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                    intervalVariant === v.id
                      ? "bg-accent text-accent-ink"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        )}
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
          <button
            type="button"
            onClick={() => onChangeReadiness(activeDayPlan.localDate, "recovery")}
            className="rounded-full border border-rule bg-paper-2 px-2.5 py-1 text-[11px] font-medium text-ink"
          >
            Ganti ke Mobilitas
          </button>
        </div>
      )}

      {/* Baris 3: Jembatan Closed-Loop (Tidur -> Readiness 3-Chip & Patokan Badan -> Protein/Air) */}
      <div className="grid gap-3 lg:grid-cols-12">
        <Well className="lg:col-span-7 flex flex-col justify-between gap-2.5 !p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Moon size={14} className="shrink-0 text-accent" />
              <span className="font-semibold text-ink">
                Kesiapan Tidur → Porsi Latihan
              </span>
              {typeof activeDateSleepMinutes === "number" &&
              activeDateSleepMinutes > 0 ? (
                <Badge
                  variant={isLowSleep ? "warn" : "outline"}
                  className="text-[10px]"
                >
                  {fmtDuration(activeDateSleepMinutes)}
                </Badge>
              ) : (
                <span className="text-[11px] text-muted">
                  (Tidur {activeDate} belum sinkron
                  {lastSyncedSleepDate
                    ? ` · terakhir ${lastSyncedSleepDate}`
                    : ""}
                  )
                </span>
              )}
            </div>

            {/* 3-Chip Readiness Selector */}
            {session.modality !== "rest" ||
            activeDayPlan.readiness !== "full" ? (
              <div
                className="inline-flex rounded-full border border-rule bg-paper-2 p-0.5 text-[11px]"
                role="group"
                aria-label="Pilih porsi kesiapan latihan"
              >
                {(
                  [
                    { id: "full", label: "Penuh" },
                    { id: "light", label: "Ringan (-1 Set)" },
                    { id: "recovery", label: "Pemulihan" },
                  ] as const
                ).map((chip) => {
                  const active = activeDayPlan.readiness === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() =>
                        onChangeReadiness(activeDayPlan.localDate, chip.id)
                      }
                      className={`min-h-7 rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                        active
                          ? "bg-accent text-accent-ink"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <p className="text-xs leading-relaxed text-ink-2">
            {isLowSleep
              ? `Tidur tercatat ${fmtDuration(activeDateSleepMinutes!)} (≤ 6 jam). Satu malam singkat tidak selalu menurunkan kekuatan pagi, namun bila badan terasa berat di sore hari, kamu bebas memilih chip Ringan (-1 Set) atau Pemulihan.`
              : typeof activeDateSleepMinutes === "number" &&
                  activeDateSleepMinutes > 360
                ? `Pemulihan tidur ${fmtDuration(activeDateSleepMinutes)} mendukung porsi latihan penuh hari ini.`
                : "Sesuaikan chip porsi di atas kapan saja mengikuti energi tubuhmu hari ini."}
          </p>
        </Well>

        <Well className="lg:col-span-5 flex flex-col justify-between gap-2.5 !p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <UserCheck size={14} className="shrink-0 text-accent" />
              <span className="font-semibold text-ink">
                Patokan Badan → Nutrisi
              </span>
            </div>
            <span className="font-mono text-[11px] text-muted bh-num">
              {smoothedWeight
                ? `${smoothedWeight.weightKg.toFixed(1)} kg · ${proteinPerKg.toFixed(1)} g/kg`
                : "Input /weight untuk patokan"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
            <span>
              Protein:{" "}
              <strong className="font-mono text-ink bh-num">
                {proteinNow}/{anchorProtTarget} g
              </strong>
              {session.waterBonusMl > 0 && (
                <>
                  {" "}
                  · Bonus air:{" "}
                  <strong className="font-mono text-accent bh-num">
                    +{session.waterBonusMl} ml
                  </strong>
                </>
              )}
            </span>
            {session.waterBonusMl > 0 && activeDayPlan.isToday && (
              <button
                type="button"
                onClick={() => onQuickAddWater(500)}
                className="inline-flex items-center gap-1 rounded-full border border-rule bg-paper-2 px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-accent"
              >
                <Droplets size={11} className="text-accent" />
                +500 ml Air ({fmtID(waterNow)} ml)
              </button>
            )}
          </div>

          {needsProteinRescue && (
            <p className="rounded-[8px] border border-accent/30 bg-accent-soft/40 px-2.5 py-1.5 text-[11px] leading-snug text-ink">
              <Flame size={11} className="mr-1 inline text-accent" />
              Sisa ~{fmtID(Math.max(0, targetCalories - caloriesNow))} kkal
              untuk mengejar <strong>{remProt} g protein</strong>: utamakan dada
              ayam bakar/pop tanpa kulit, pepes ikan, putih telur, atau tempe
              kukus/bakar.
            </p>
          )}
        </Well>
      </div>

      {/* Baris 4: Split-Stage — Daftar Gerakan Hari Ini (Kiri) + Panggung Animasi Inline (Kanan) */}
      <div className="grid gap-4 md:grid-cols-12 items-start">
        {/* Kolom Kiri: Daftar Gerakan & Tombol Selesai */}
        <div className="md:col-span-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink">
                  {session.title}
                </h3>
                <span className="font-mono text-xs text-muted bh-num">
                  ~{session.durationMinutes} mnt
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">{session.summaryId}</p>
            </div>
          </div>

          <ul className="space-y-2" role="listbox" aria-label="Daftar gerakan">
            {resolvedMoves.map((m, idx) => {
              const isCurrent = idx === safeMoveIdx;
              const swapKey = `${session.key}:${idx}`;
              const hasAlts = Boolean(m.alternatives && m.alternatives.length > 0);
              return (
                <li
                  key={`${m.slug}-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-well border p-2.5 sm:p-3 transition-all ${
                    isCurrent
                      ? "border-accent bg-accent-soft/45 shadow-2xs"
                      : "border-rule bg-paper hover:bg-paper-3/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMoveIdx(idx)}
                    className="flex flex-1 items-center gap-3 min-w-0 text-left"
                  >
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold bh-num ${
                        isCurrent
                          ? "bg-accent text-accent-ink"
                          : "bg-paper-3 text-muted"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-ink">
                          {m.name}
                        </span>
                        {m.phaseLabel && (
                          <span className="shrink-0 rounded-full bg-paper-3 px-1.5 py-0.5 text-[10px] text-muted">
                            {m.phaseLabel}
                          </span>
                        )}
                      </div>
                      <span className="block font-mono text-[11px] text-muted bh-num">
                        {m.sets} × {m.reps} · {m.rir}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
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
                        title="Tukar ke alternatif Mesin / Cable / Barbel"
                        className="inline-flex items-center gap-1 rounded-full border border-rule bg-paper-2 px-2 py-1 text-[10px] font-medium text-ink-2 hover:border-accent hover:text-ink"
                      >
                        <ArrowLeftRight size={10} />
                        Tukar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedMoveIdx(idx)}
                      className="text-[11px] font-medium text-accent px-1"
                    >
                      {isCurrent ? "Tampil" : "Lihat"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Pelaksanaan Sesi: Selesai / Lewati (Terpisah dari Data Rencana) */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {activeDayPlan.status === "completed" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-medium text-ink">
                    <CheckCircle2 size={14} className="text-accent" />
                    Selesai dicatat
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "planned",
                        session.key,
                        session.title,
                      )
                    }
                  >
                    Batalkan
                  </Button>
                </div>
              ) : activeDayPlan.status === "skipped" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-paper-3 px-3 py-1.5 text-xs font-medium text-muted">
                    <SkipForward size={13} />
                    Dilewati (jadwal lain tetap aman)
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "planned",
                        session.key,
                        session.title,
                      )
                    }
                  >
                    Kembalikan
                  </Button>
                </div>
              ) : session.modality !== "rest" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() =>
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "completed",
                        session.key,
                        session.title,
                      )
                    }
                  >
                    <Check size={14} />
                    Selesai
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onSetSessionStatus(
                        activeDayPlan.localDate,
                        "skipped",
                        session.key,
                        session.title,
                      )
                    }
                  >
                    Lewati
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-muted">
                  Hari istirahat (2 hari per siklus 7 hari).
                </span>
              )}

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowMuscleMap((v) => !v)}
              >
                <Activity size={13} />
                {showMuscleMap ? "Sembunyikan Peta Otot" : "Peta Otot & Volume"}
              </Button>
            </div>

            {activeDayPlan.completed && session.modality !== "rest" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-rule bg-paper px-3 py-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="text-muted">Usaha (RPE):</span>
                  <select
                    aria-label="Rating usaha RPE 1 sampai 10"
                    value={sessionRpe}
                    onChange={(e) => setSessionRpe(Number(e.target.value))}
                    className="rounded border border-rule bg-paper-2 px-1.5 py-0.5 font-mono text-ink bh-num"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
                      <option key={r} value={r}>
                        {r}/10
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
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
                      onClick={() => setPainReported(p.id)}
                      className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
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

          <p className="flex items-start gap-1.5 text-[11px] text-muted">
            <Info size={12} className="mt-0.5 shrink-0" />
            <span>
              Data rencana dan pelaksanaan dipisah: perubahan mode atau melewatkan sesi tidak menghapus riwayat ataupun memutus streak, dan data wearable tidak mengubah status program secara otomatis.
            </span>
          </p>
        </div>

        {/* Kolom Kanan: Live Animation Stage + Expandable Muscle Map */}
        <div className="md:col-span-6 space-y-3">
          {activeMove && (
            <WorkoutAnimationPlayer
              move={activeMove}
              runSegments={session.runSegments}
              timerSteps={session.timerSteps}
              waterBonusMl={session.waterBonusMl}
            />
          )}

          {showMuscleMap && (
            <div className="space-y-2">
              <div className="flex items-center justify-end gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMuscleMapScope("session")}
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    muscleMapScope === "session"
                      ? "bg-accent text-accent-ink"
                      : "bg-paper-3 text-muted hover:text-ink"
                  }`}
                >
                  Sesi Ini
                </button>
                <button
                  type="button"
                  onClick={() => setMuscleMapScope("weekly")}
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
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

      {/* Footer Atribusi Open-Source & Disclaimer Non-Medis */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-rule pt-3 text-[11px] text-muted">
        <span>
          Panduan kebugaran umum berbasis literatur ilmiah, bukan nasihat medis.
          Animasi:{" "}
          <a
            href="https://gymvisual.com/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink"
          >
            © Gym visual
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
          .
        </span>
        <button
          type="button"
          onClick={onDisableProgram}
          className="self-start sm:self-auto text-muted underline hover:text-ink"
        >
          Sembunyikan modul program
        </button>
      </div>
    </Surface>
  );
}
