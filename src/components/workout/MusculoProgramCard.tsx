"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Footprints,
  Moon,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type {
  DailySummary,
  MusculoCommuteMode,
  MusculoExerciseActual,
  MusculoGymLog,
  MusculoPlanKey,
  MusculoSoreness,
  MusculoStatus,
  MusculoTreadmillType,
} from "@/lib/convexClient";
import { fmtDuration, fmtID } from "@/lib/utils";
import {
  MUSCULO_PLANS,
  MUSCULO_ROUTE_INFO,
  computeMusculoDecision,
  computeMusculoWeeklyProgress,
  findLastActualForExercise,
  getMonSunWeekDates,
} from "@/lib/musculoProgram";
import { roundProtein5g } from "@/lib/workoutProgram";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Surface, Well } from "@/components/ui/surface";

export interface MusculoLogSubmitPayload {
  localDate: string;
  status: MusculoStatus;
  lightKind?: string;
  didStrengthTraining?: boolean;
  planKey?: string;
  outbound?: string;
  inbound?: string;
  outboundMinutes?: number;
  inboundMinutes?: number;
  soreness?: MusculoSoreness;
  treadmillType?: string;
  treadmillMinutes?: number;
  treadmillRpe?: number;
  strengthDuration?: number;
  strengthRpe?: number;
  duration?: number;
  rpe?: number;
  isHardTreadmill?: boolean;
  isHeavyLegs?: boolean;
  isHeavyStrength?: boolean;
  exercisesActual?: MusculoExerciseActual[];
  notes?: string;
}

interface MusculoProgramCardProps {
  activeDate: string;
  runningFamiliar: boolean;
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
  musculoLogs: MusculoGymLog[];
  hasGoogleHealthConnected: boolean;
  onToggleRunningFamiliar: (next: boolean) => void;
  onSaveMusculoLog: (payload: MusculoLogSubmitPayload) => Promise<void> | void;
  onResetMusculoLog: (localDate: string) => Promise<void> | void;
  onQuickAddWater: (ml: number) => void;
  onOpenTargetSettings: () => void;
  onDisableProgram: () => void;
}

const DAY_LABELS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function defaultMinutesForCommute(mode: MusculoCommuteMode): number {
  if (mode === "jalan") return MUSCULO_ROUTE_INFO.defaultWalkMinutes;
  if (mode === "lari") return MUSCULO_ROUTE_INFO.defaultRunMinutes;
  return 0;
}

export function MusculoProgramCard({
  activeDate,
  runningFamiliar,
  proteinPerKg,
  smoothedWeight,
  activeDateSleepMinutes,
  lastSyncedSleepDate,
  proteinNow,
  targetProtein,
  waterNow,
  summaries,
  musculoLogs,
  hasGoogleHealthConnected,
  onToggleRunningFamiliar,
  onSaveMusculoLog,
  onResetMusculoLog,
  onQuickAddWater,
  onOpenTargetSettings,
  onDisableProgram,
}: MusculoProgramCardProps) {
  const [selectedDate, setSelectedDate] = useState<string>(activeDate);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    setSelectedDate(activeDate);
  }, [activeDate]);

  const weekDates = useMemo(
    () => getMonSunWeekDates(selectedDate),
    [selectedDate],
  );
  const weeklyProgress = useMemo(
    () => computeMusculoWeeklyProgress(selectedDate, musculoLogs),
    [selectedDate, musculoLogs],
  );

  const existingLog = useMemo(
    () => musculoLogs.find((l) => l.localDate === selectedDate) ?? null,
    [musculoLogs, selectedDate],
  );
  const summaryForSelectedDate = useMemo(
    () => summaries.find((s) => s.localDate === selectedDate) ?? null,
    [summaries, selectedDate],
  );

  const [status, setStatus] = useState<MusculoStatus>("gym");
  const [lightKind, setLightKind] = useState<"jalan_santai" | "mobilitas">(
    "jalan_santai",
  );
  const [lightDuration, setLightDuration] = useState<number>(30);
  const [lightRpe, setLightRpe] = useState<number>(3);

  const [outbound, setOutbound] = useState<MusculoCommuteMode>("jalan");
  const [inbound, setInbound] = useState<MusculoCommuteMode>("jalan");
  const [separateReturn, setSeparateReturn] = useState<boolean>(false);
  const [outboundMinutes, setOutboundMinutes] = useState<number>(
    MUSCULO_ROUTE_INFO.defaultWalkMinutes,
  );
  const [inboundMinutes, setInboundMinutes] = useState<number>(
    MUSCULO_ROUTE_INFO.defaultWalkMinutes,
  );
  const [soreness, setSoreness] = useState<MusculoSoreness>("segar");

  const decision = useMemo(
    () =>
      computeMusculoDecision(selectedDate, musculoLogs, {
        outbound,
        inbound,
        soreness,
        runningFamiliar,
      }),
    [selectedDate, musculoLogs, outbound, inbound, soreness, runningFamiliar],
  );

  const [planOverride, setPlanOverride] = useState<Exclude<
    MusculoPlanKey,
    "none"
  > | null>(null);
  const [didStrength, setDidStrength] = useState<boolean>(true);
  const [treadmillType, setTreadmillType] =
    useState<MusculoTreadmillType>("none");
  const [treadmillMinutes, setTreadmillMinutes] = useState<number>(0);
  const [treadmillRpe, setTreadmillRpe] = useState<number>(6);
  const [strengthDuration, setStrengthDuration] = useState<number>(45);
  const [strengthRpe, setStrengthRpe] = useState<number>(7);
  const [exerciseInputs, setExerciseInputs] = useState<Record<string, string>>(
    {},
  );
  const [notes, setNotes] = useState<string>("");

  // Sync form state when switching date or loading an existing log
  useEffect(() => {
    if (existingLog) {
      setStatus(existingLog.status);
      setLightKind(
        existingLog.lightKind === "mobilitas" ? "mobilitas" : "jalan_santai",
      );
      setLightDuration(existingLog.duration || 30);
      setLightRpe(existingLog.rpe || 3);

      const ob =
        existingLog.outbound === "motor" || existingLog.outbound === "lari"
          ? existingLog.outbound
          : "jalan";
      const ib =
        existingLog.inbound === "motor" || existingLog.inbound === "lari"
          ? existingLog.inbound
          : "jalan";
      setOutbound(ob);
      setInbound(ib);
      setSeparateReturn(ob !== ib);
      setOutboundMinutes(
        existingLog.outboundMinutes || defaultMinutesForCommute(ob),
      );
      setInboundMinutes(
        existingLog.inboundMinutes || defaultMinutesForCommute(ib),
      );
      setSoreness(existingLog.soreness);

      if (
        existingLog.planKey === "A" ||
        existingLog.planKey === "B" ||
        existingLog.planKey === "C" ||
        existingLog.planKey === "upper_light"
      ) {
        setPlanOverride(existingLog.planKey);
      } else {
        setPlanOverride(null);
      }
      setDidStrength(existingLog.didStrengthTraining);

      const tmType = (
        existingLog.treadmillType === "walk" ||
        existingLog.treadmillType === "easy" ||
        existingLog.treadmillType === "threshold" ||
        existingLog.treadmillType === "vo2max_4x4"
          ? existingLog.treadmillType
          : "none"
      ) as MusculoTreadmillType;
      setTreadmillType(tmType);
      setTreadmillMinutes(existingLog.treadmillMinutes);
      setTreadmillRpe(existingLog.treadmillRpe || 6);
      setStrengthDuration(existingLog.strengthDuration || 45);
      setStrengthRpe(existingLog.strengthRpe || 7);

      const exMap: Record<string, string> = {};
      for (const item of existingLog.exercisesActual) {
        exMap[item.name] = item.actual;
      }
      setExerciseInputs(exMap);
      setNotes(existingLog.notes || "");
    } else {
      setStatus("gym");
      setLightKind("jalan_santai");
      setLightDuration(30);
      setLightRpe(3);
      setOutbound("jalan");
      setInbound("jalan");
      setSeparateReturn(false);
      setOutboundMinutes(MUSCULO_ROUTE_INFO.defaultWalkMinutes);
      setInboundMinutes(MUSCULO_ROUTE_INFO.defaultWalkMinutes);
      setSoreness("segar");
      setPlanOverride(null);
      setDidStrength(true);
      setTreadmillType("none");
      setTreadmillMinutes(0);
      setTreadmillRpe(6);
      setStrengthDuration(45);
      setStrengthRpe(7);
      setExerciseInputs({});
      setNotes("");
    }
  }, [existingLog, selectedDate]);

  // Update default treadmill recommendation when commute/soreness changes on an unsaved day
  useEffect(() => {
    if (existingLog) return;
    const recTm = decision.recommendedTreadmillType;
    setTreadmillType(recTm);
    if (recTm === "none") {
      setTreadmillMinutes(0);
    } else if (recTm === "walk") {
      setTreadmillMinutes(20);
      setTreadmillRpe(3);
    } else if (recTm === "easy") {
      setTreadmillMinutes(25);
      setTreadmillRpe(5);
    } else if (recTm === "threshold") {
      setTreadmillMinutes(36);
      setTreadmillRpe(8);
    }
  }, [
    existingLog,
    decision.recommendedTreadmillType,
    outbound,
    inbound,
    soreness,
  ]);

  const activePlanKey = planOverride ?? decision.recommendedPlanKey;
  const activePlanSpec = MUSCULO_PLANS[activePlanKey];

  const handleSelectPairCommute = (mode: Exclude<MusculoCommuteMode, "none">) => {
    setSeparateReturn(false);
    setOutbound(mode);
    setInbound(mode);
    const mins = defaultMinutesForCommute(mode);
    setOutboundMinutes(mins);
    setInboundMinutes(mins);
  };

  const handleSelectOutbound = (mode: Exclude<MusculoCommuteMode, "none">) => {
    setOutbound(mode);
    setOutboundMinutes(defaultMinutesForCommute(mode));
    if (!separateReturn) {
      setInbound(mode);
      setInboundMinutes(defaultMinutesForCommute(mode));
    }
  };

  const handleSelectInbound = (mode: Exclude<MusculoCommuteMode, "none">) => {
    setInbound(mode);
    setInboundMinutes(defaultMinutesForCommute(mode));
  };

  const handleSelectTreadmillType = (next: MusculoTreadmillType) => {
    setTreadmillType(next);
    if (next === "none") {
      setTreadmillMinutes(0);
    } else if (next === "walk") {
      setTreadmillMinutes(treadmillMinutes > 0 ? treadmillMinutes : 20);
      setTreadmillRpe(3);
    } else if (next === "easy") {
      setTreadmillMinutes(treadmillMinutes > 0 ? treadmillMinutes : 25);
      setTreadmillRpe(5);
    } else if (next === "threshold") {
      setTreadmillMinutes(treadmillMinutes > 0 ? treadmillMinutes : 36);
      setTreadmillRpe(8);
    } else if (next === "vo2max_4x4") {
      setTreadmillMinutes(treadmillMinutes > 0 ? treadmillMinutes : 35);
      setTreadmillRpe(9);
    }
  };

  const vo2ThresholdConflictWarning =
    (treadmillType === "vo2max_4x4" || treadmillType === "threshold") &&
    decision.weeklyThresholdCount >= 1;

  const liveStrengthLoad =
    status === "gym" && (didStrength || activePlanKey === "upper_light")
      ? Math.max(0, strengthDuration) * Math.max(0, strengthRpe)
      : 0;
  const liveTreadmillLoad =
    status === "gym" && treadmillType !== "none"
      ? Math.max(0, treadmillMinutes) * Math.max(0, treadmillRpe)
      : 0;
  const liveSessionLoad =
    status === "rest"
      ? 0
      : status === "light"
        ? Math.max(0, lightDuration) * Math.max(0, lightRpe)
        : liveStrengthLoad + liveTreadmillLoad;
  const liveAerobicMinutes =
    status === "rest"
      ? 0
      : status === "light"
        ? Math.max(0, lightDuration)
        : (outbound === "jalan" || outbound === "lari"
            ? Math.max(0, outboundMinutes)
            : 0) +
          (inbound === "jalan" || inbound === "lari"
            ? Math.max(0, inboundMinutes)
            : 0) +
          (treadmillType !== "none" ? Math.max(0, treadmillMinutes) : 0);

  const recommendedProteinG = smoothedWeight
    ? roundProtein5g(smoothedWeight.weightKg, Math.max(1.6, proteinPerKg))
    : targetProtein;

  async function handleSubmit() {
    setSaving(true);
    try {
      if (status === "rest") {
        await onSaveMusculoLog({
          localDate: selectedDate,
          status: "rest",
          notes,
        });
      } else if (status === "light") {
        await onSaveMusculoLog({
          localDate: selectedDate,
          status: "light",
          lightKind,
          soreness,
          duration: lightDuration,
          rpe: lightRpe,
          notes,
        });
      } else {
        const effectiveStrength =
          didStrength || activePlanKey === "upper_light";
        const exercisesActual: MusculoExerciseActual[] = activePlanSpec.moves
          .map((m) => ({
            name: m.name,
            actual: (exerciseInputs[m.name] ?? "").trim(),
          }))
          .filter((e) => e.actual.length > 0);

        await onSaveMusculoLog({
          localDate: selectedDate,
          status: "gym",
          didStrengthTraining: didStrength,
          planKey: effectiveStrength ? activePlanKey : "none",
          outbound,
          inbound,
          outboundMinutes:
            outbound === "jalan" || outbound === "lari" ? outboundMinutes : 0,
          inboundMinutes:
            inbound === "jalan" || inbound === "lari" ? inboundMinutes : 0,
          soreness,
          treadmillType,
          treadmillMinutes: treadmillType === "none" ? 0 : treadmillMinutes,
          treadmillRpe: treadmillType === "none" ? 0 : treadmillRpe,
          strengthDuration: effectiveStrength ? strengthDuration : 0,
          strengthRpe: effectiveStrength ? strengthRpe : 0,
          isHardTreadmill:
            treadmillType === "threshold" ||
            treadmillType === "vo2max_4x4" ||
            (treadmillMinutes >= 20 && treadmillRpe >= 8),
          isHeavyLegs:
            (didStrength && activePlanKey === "A") ||
            (didStrength && activePlanKey === "C" && strengthRpe >= 8),
          isHeavyStrength: didStrength && strengthRpe >= 7,
          exercisesActual,
          notes,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Surface className="space-y-5 p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Dumbbell size={16} className="text-accent" />
            <h2 className="text-base font-semibold text-ink">
              Program Pribadi · {MUSCULO_ROUTE_INFO.gymName}
            </h2>
            <Badge variant="outline" className="text-[11px]">
              Khusus Admin · 2,1 km (~29 mnt jalan)
            </Badge>
            {existingLog && (
              <Badge variant="ok" className="text-[11px] gap-1">
                <CheckCircle2 size={11} /> Tersimpan ({existingLog.status})
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted">
            Jadwal fleksibel harian (tanpa kunci Senin–Minggu dan tanpa utang
            sesi). Terhubung ke AI Coach, Morning/Daily Report, dan target
            protein.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowSettingsDrawer((v) => !v)}
            className="gap-1.5 text-xs"
          >
            <Settings2 size={14} /> Aturan Lari
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenTargetSettings}
            className="text-xs"
          >
            Target Nutrisi
          </Button>
        </div>
      </div>

      {/* Inline Settings Drawer */}
      {showSettingsDrawer && (
        <Well className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Switch
                checked={runningFamiliar}
                onCheckedChange={onToggleRunningFamiliar}
                aria-label="Sudah terbiasa berlari"
              />
              <span className="text-xs font-medium text-ink">
                Sudah terbiasa berlari (`runningFamiliar`)
              </span>
            </div>
            <p className="text-xs text-muted">
              Syarat wajib sebelum rekomendasi{" "}
              <strong>Treadmill Threshold (3×6 mnt)</strong> aktif saat
              bermotor dan kaki segar. Jika belum, app otomatis menyarankan{" "}
              <em>Treadmill Mudah</em>.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDisableProgram}
            className="text-xs text-muted hover:text-ink"
          >
            Nonaktifkan Modul
          </Button>
        </Well>
      )}

      {/* Cross-feature BlancHealth context strip */}
      <div className="grid gap-2.5 sm:grid-cols-4">
        <div className="rounded-well border border-rule bg-paper px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 text-muted">
            <Moon size={12} /> Tidur{" "}
            {lastSyncedSleepDate ? `(${lastSyncedSleepDate})` : "semalam"}
          </span>
          <strong className="mt-0.5 block font-mono text-sm text-ink bh-num">
            {activeDateSleepMinutes
              ? fmtDuration(activeDateSleepMinutes)
              : "Belum ada"}
          </strong>
        </div>

        <div className="rounded-well border border-rule bg-paper px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 text-muted">
            <Sparkles size={12} /> Protein Pemulihan
          </span>
          <strong className="mt-0.5 block font-mono text-sm text-ink bh-num">
            {Math.round(proteinNow)} / {Math.round(recommendedProteinG)} g
          </strong>
        </div>

        <div className="flex items-center justify-between rounded-well border border-rule bg-paper px-3 py-2 text-xs">
          <div>
            <span className="flex items-center gap-1.5 text-muted">
              <Droplets size={12} /> Hidrasi
            </span>
            <strong className="mt-0.5 block font-mono text-sm text-ink bh-num">
              {fmtID(waterNow)} ml
            </strong>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onQuickAddWater(250)}
            className="h-7 px-2 text-[11px]"
          >
            +250 ml
          </Button>
        </div>

        <div className="rounded-well border border-rule bg-paper px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 text-muted">
            <Footprints size={12} /> Wearable{" "}
            {hasGoogleHealthConnected ? "(Sinkron)" : "(Opsional)"}
          </span>
          <strong className="mt-0.5 block truncate font-mono text-xs text-ink bh-num">
            {summaryForSelectedDate?.steps
              ? `${fmtID(summaryForSelectedDate.steps)} langkah`
              : "Belum ada"}
            {summaryForSelectedDate?.activeZoneMinutes
              ? ` · ${summaryForSelectedDate.activeZoneMinutes} AZM`
              : ""}
          </strong>
        </div>
      </div>

      {/* Weekly Progress Strip (Aktual, Tanpa Utang) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">
            Progres Minggu Ini ({weeklyProgress.weekStart} s.d.{" "}
            {weeklyProgress.weekEnd})
          </span>
          <span className="text-[11px] text-muted">
            Aktual tanpa utang · Cek tren beban pribadi, bukan diagnosis cedera
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-4">
          <div className="rounded-well border border-rule bg-paper p-3 text-xs">
            <span className="block text-muted">Sesi Beban Aktual</span>
            <strong className="mt-0.5 block font-mono text-base text-ink bh-num">
              {weeklyProgress.strengthSessions} / 2–3 sesi
            </strong>
          </div>
          <div className="rounded-well border border-rule bg-paper p-3 text-xs">
            <span className="block text-muted">Sesi Kualitas (Threshold)</span>
            <strong className="mt-0.5 block font-mono text-base text-ink bh-num">
              {weeklyProgress.qualitySessions} / 1 sesi
            </strong>
          </div>
          <div className="rounded-well border border-rule bg-paper p-3 text-xs">
            <span className="block text-muted">Menit Aerobik Aktual</span>
            <strong className="mt-0.5 block font-mono text-base text-ink bh-num">
              {fmtID(weeklyProgress.aerobicMinutes)} mnt
            </strong>
          </div>
          <div className="rounded-well border border-rule bg-paper p-3 text-xs">
            <span className="block text-muted">Skor Beban Mingguan</span>
            <strong className="mt-0.5 block font-mono text-base text-ink bh-num">
              {fmtID(weeklyProgress.totalSessionLoad)}
            </strong>
            <span className="block text-[11px] text-muted bh-num">
              Beban {fmtID(weeklyProgress.strengthLoad)} · Treadmill{" "}
              {fmtID(weeklyProgress.treadmillLoad)} (lalu{" "}
              {fmtID(weeklyProgress.prevWeekSessionLoad)})
            </span>
          </div>
        </div>

        {/* 7-day selector */}
        <div className="grid grid-cols-7 gap-1.5">
          {weekDates.map((d, idx) => {
            const log = musculoLogs.find((l) => l.localDate === d);
            const isSelected = d === selectedDate;
            const badgeText = log
              ? log.status === "rest"
                ? "Rest"
                : log.status === "light"
                  ? "Ringan"
                  : log.planKey !== "none"
                    ? `Gym ${log.planKey === "upper_light" ? "UL" : log.planKey}`
                    : "Gym"
              : "—";
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`rounded-well border px-2 py-1.5 text-center transition-colors ${
                  isSelected
                    ? "border-accent bg-accent-soft/60 text-ink"
                    : "border-rule bg-paper text-muted hover:text-ink"
                }`}
              >
                <span className="block text-[11px] font-medium">
                  {DAY_LABELS_ID[idx]}
                </span>
                <span className="block font-mono text-[10px] bh-num">
                  {d.slice(8)}
                </span>
                <span
                  className={`mt-0.5 block truncate text-[10px] font-semibold ${
                    log ? "text-accent" : "text-muted"
                  }`}
                >
                  {badgeText}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Pilih Status Hari Ini */}
      <div className="space-y-3 border-t border-rule pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">
            1. Status Hari Ini ({selectedDate})
          </span>
          {existingLog && (
            <button
              type="button"
              onClick={() => void onResetMusculoLog(selectedDate)}
              className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
            >
              <RotateCcw size={12} /> Hapus log tanggal ini
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { key: "rest", label: "Rest (Istirahat Penuh)" },
              { key: "light", label: "Aktivitas Ringan" },
              { key: "gym", label: "Gym (Musculo Gym)" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatus(item.key)}
              className={`min-h-11 rounded-well border px-3 py-2 text-xs font-semibold transition-colors ${
                status === item.key
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-rule bg-paper text-ink-2 hover:bg-paper-3/60"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Flow: REST */}
      {status === "rest" && (
        <Well className="space-y-3">
          <p className="text-xs text-ink-2 leading-relaxed">
            <strong>Rest berarti istirahat penuh:</strong> tidak ada latihan
            beban dan tidak ada kewajiban treadmill (termasuk jika biasanya
            bermotor). Sesi ini tidak menjadi utang keesokan harinya (0 mnt
            aerobik, 0 beban).
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="musculo-rest-notes" className="text-xs">
              Catatan opsional
            </Label>
            <Input
              id="musculo-rest-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Fokus pemulihan, tidur cukup"
            />
          </div>
          <Button
            type="button"
            disabled={saving}
            onClick={() => void handleSubmit()}
          >
            {saving ? "Menyimpan..." : "Simpan Hari Rest"}
          </Button>
        </Well>
      )}

      {/* Flow: AKTIVITAS RINGAN */}
      {status === "light" && (
        <Well className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Jenis Aktivitas</Label>
              <div className="flex gap-1.5">
                {(
                  [
                    { key: "jalan_santai", label: "Jalan Santai" },
                    { key: "mobilitas", label: "Mobilitas" },
                  ] as const
                ).map((k) => (
                  <button
                    key={k.key}
                    type="button"
                    onClick={() => setLightKind(k.key)}
                    className={`flex-1 rounded-well border px-2.5 py-2 text-xs font-medium ${
                      lightKind === k.key
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-rule bg-paper text-ink-2"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="musculo-light-dur" className="text-xs">
                Durasi (menit)
              </Label>
              <Input
                id="musculo-light-dur"
                type="number"
                min={0}
                max={240}
                value={lightDuration}
                onChange={(e) => setLightDuration(Number(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="musculo-light-rpe" className="text-xs">
                RPE (1–10)
              </Label>
              <Input
                id="musculo-light-rpe"
                type="number"
                min={1}
                max={10}
                value={lightRpe}
                onChange={(e) =>
                  setLightRpe(
                    Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                  )
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="musculo-light-notes" className="text-xs">
              Catatan opsional
            </Label>
            <Input
              id="musculo-light-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Jalan sore santai + peregangan pinggul"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted bh-num">
              Pratinjau: +{liveAerobicMinutes} mnt aerobik · Skor beban{" "}
              {liveSessionLoad}
            </span>
            <Button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit()}
            >
              {saving ? "Menyimpan..." : "Simpan Aktivitas Ringan"}
            </Button>
          </div>
        </Well>
      )}

      {/* Flow: GYM */}
      {status === "gym" && (
        <div className="space-y-5">
          {/* Substep 1: Moda Perjalanan */}
          <div className="rounded-well border border-rule bg-paper p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">
                2. Pilih Perjalanan (Rumah ↔ Musculo Gym · 2,1 km)
              </span>
              <label className="flex items-center gap-2 text-xs text-ink-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={separateReturn}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSeparateReturn(checked);
                    if (!checked) {
                      setInbound(outbound);
                      setInboundMinutes(outboundMinutes);
                    }
                  }}
                  className="accent-[var(--color-accent)]"
                />
                <span>Pulang berbeda?</span>
              </label>
            </div>

            {!separateReturn ? (
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: "jalan", label: "Jalan PP (~29 mnt)" },
                    { key: "motor", label: "Motor PP (Treadmill Wajib)" },
                    { key: "lari", label: "Lari PP" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => handleSelectPairCommute(m.key)}
                    className={`min-h-10 rounded-well border px-3 py-1.5 text-xs font-medium transition-colors ${
                      outbound === m.key && inbound === m.key
                        ? "border-accent bg-accent-soft/70 text-ink"
                        : "border-rule bg-paper-2 text-muted hover:text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-ink">
                    Moda Pergi
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["jalan", "motor", "lari"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSelectOutbound(m)}
                        className={`rounded-well border py-1.5 text-xs font-medium capitalize ${
                          outbound === m
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-rule bg-paper-2 text-muted"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-ink">
                    Moda Pulang
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["jalan", "motor", "lari"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSelectInbound(m)}
                        className={`rounded-well border py-1.5 text-xs font-medium capitalize ${
                          inbound === m
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-rule bg-paper-2 text-muted"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {(outbound !== "motor" || inbound !== "motor") && (
              <div className="grid gap-3 sm:grid-cols-2">
                {(outbound === "jalan" || outbound === "lari") && (
                  <div className="space-y-1">
                    <Label htmlFor="musculo-ob-min" className="text-xs">
                      Menit Pergi ({outbound})
                    </Label>
                    <Input
                      id="musculo-ob-min"
                      type="number"
                      min={0}
                      max={180}
                      value={outboundMinutes}
                      onChange={(e) =>
                        setOutboundMinutes(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                )}
                {(inbound === "jalan" || inbound === "lari") && (
                  <div className="space-y-1">
                    <Label htmlFor="musculo-ib-min" className="text-xs">
                      Menit Pulang ({inbound})
                    </Label>
                    <Input
                      id="musculo-ib-min"
                      type="number"
                      min={0}
                      max={180}
                      value={inboundMinutes}
                      onChange={(e) =>
                        setInboundMinutes(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Substep 2: Check-in Kondisi Kaki */}
          <div className="rounded-well border border-rule bg-paper p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">
                3. Check-in Kondisi Kaki & Riwayat &lt;48 Jam
              </span>
              <Badge
                variant={
                  decision.hasRecentHardOrHeavyLegs48h ? "warn" : "ok"
                }
                className="text-[11px]"
              >
                {decision.hasRecentHardOrHeavyLegs48h
                  ? "Ada sesi keras / kaki berat <48 jam"
                  : "Aman: tidak ada sesi keras/kaki berat <48 jam"}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: "segar", label: "Segar" },
                  { key: "agak_pegal", label: "Agak Pegal" },
                  { key: "sangat_pegal", label: "Sangat Pegal" },
                ] as const
              ).map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setSoreness(s.key);
                    setPlanOverride(null);
                  }}
                  className={`min-h-10 rounded-well border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    soreness === s.key
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-rule bg-paper-2 text-muted hover:text-ink"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {decision.sharpPainWarning && (
              <div className="flex items-start gap-2.5 rounded-well border border-accent/40 bg-accent-soft/50 p-3 text-xs text-ink">
                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-accent" />
                <div className="space-y-1">
                  <strong>
                    Kaki Sangat Pegal — Saran Utama: pilih Rest atau Aktivitas
                    Ringan.
                  </strong>
                  <p className="text-ink-2">
                    Jika tetap berlatih di gym, fokuskan pada{" "}
                    <strong>Tubuh Atas Ringan / Mobilitas</strong> dan{" "}
                    <strong>
                      hentikan latihan bila muncul nyeri tajam atau gejala yang
                      tidak biasa
                    </strong>
                    .
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Substep 3: Rekomendasi Menu Beban & Aturan Treadmill */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Menu Beban */}
            <div className="rounded-well border border-rule bg-paper p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-[11px] font-medium text-accent">
                    Rekomendasi Sistem: Beban{" "}
                    {decision.recommendedPlanKey === "upper_light"
                      ? "Tubuh Atas Ringan"
                      : decision.recommendedPlanKey}{" "}
                    (Rotasi normal: {decision.normalRotationKey})
                  </span>
                  <h3 className="text-sm font-semibold text-ink">
                    {activePlanSpec.title}
                  </h3>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={didStrength}
                    onChange={(e) => setDidStrength(e.target.checked)}
                    className="accent-[var(--color-accent)]"
                  />
                  <span>Hitung sesi beban</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["A", "B", "C", "upper_light"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPlanOverride(k)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      activePlanKey === k
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-rule bg-paper-2 text-muted hover:text-ink"
                    }`}
                  >
                    {k === "upper_light" ? "Tubuh Atas Ringan" : `Beban ${k}`}
                  </button>
                ))}
              </div>

              {decision.reduceLegSets && (
                <p className="text-[11px] font-medium text-accent">
                  Penyesuaian aktif: kurangi set gerakan kaki agar beban kaki
                  tidak menumpuk.
                </p>
              )}

              <div className="space-y-2">
                {activePlanSpec.moves.map((move) => {
                  const targetSetsReps =
                    decision.reduceLegSets && move.adjustedSetsReps
                      ? move.adjustedSetsReps
                      : move.normalSetsReps;
                  const prevActual = findLastActualForExercise(
                    selectedDate,
                    musculoLogs,
                    move.name,
                  );
                  return (
                    <div
                      key={move.name}
                      className="rounded-well border border-rule bg-paper-2/50 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-ink">
                          {move.name}
                        </span>
                        <span className="font-mono font-semibold text-accent bh-num">
                          {targetSetsReps}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                        <span>{move.equipment}</span>
                        {prevActual && (
                          <span className="font-mono">
                            Terakhir: {prevActual}
                          </span>
                        )}
                      </div>
                      <Input
                        value={exerciseInputs[move.name] ?? ""}
                        onChange={(e) =>
                          setExerciseInputs((prev) => ({
                            ...prev,
                            [move.name]: e.target.value,
                          }))
                        }
                        placeholder={
                          prevActual
                            ? `Catat aktual (mis. ${prevActual})`
                            : "Catat aktual (mis. 2x8 @ 40kg)"
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  );
                })}
              </div>

              <ul className="space-y-0.5 border-t border-rule pt-2 text-[11px] text-muted">
                {MUSCULO_ROUTE_INFO.executionRules.map((rule) => (
                  <li key={rule}>• {rule}</li>
                ))}
              </ul>

              <div className="grid grid-cols-2 gap-2.5 border-t border-rule pt-2">
                <div className="space-y-1">
                  <Label htmlFor="musculo-str-dur" className="text-xs">
                    Durasi Beban (mnt)
                  </Label>
                  <Input
                    id="musculo-str-dur"
                    type="number"
                    min={0}
                    max={180}
                    value={strengthDuration}
                    onChange={(e) =>
                      setStrengthDuration(Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="musculo-str-rpe" className="text-xs">
                    RPE Beban (1–10)
                  </Label>
                  <Input
                    id="musculo-str-rpe"
                    type="number"
                    min={1}
                    max={10}
                    value={strengthRpe}
                    onChange={(e) =>
                      setStrengthRpe(
                        Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                      )
                    }
                  />
                </div>
              </div>
            </div>

            {/* Aturan & Catatan Treadmill */}
            <div className="flex flex-col justify-between gap-4 rounded-well border border-rule bg-paper p-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-accent">
                    <Activity size={12} /> Aturan Treadmill Hari Ini
                  </span>
                  <h3 className="text-sm font-semibold text-ink">
                    {decision.treadmillGuidanceTitle}
                  </h3>
                  <p className="text-xs text-ink-2 leading-relaxed">
                    {decision.treadmillGuidanceDetail}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Pilihan Treadmill Aktual</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: "none", label: "Tidak Ada" },
                        { key: "walk", label: "Jalan Santai" },
                        { key: "easy", label: "Mudah (20–30m)" },
                        { key: "threshold", label: "Threshold (3×6m)" },
                        { key: "vo2max_4x4", label: "VO2max 4×4m" },
                      ] as const
                    ).map((tm) => (
                      <button
                        key={tm.key}
                        type="button"
                        onClick={() => handleSelectTreadmillType(tm.key)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                          treadmillType === tm.key
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-rule bg-paper-2 text-muted hover:text-ink"
                        }`}
                      >
                        {tm.label}
                      </button>
                    ))}
                  </div>
                </div>

                {vo2ThresholdConflictWarning && (
                  <div className="flex items-start gap-2 rounded-well border border-accent/40 bg-accent-soft/50 p-2.5 text-[11px] text-ink">
                    <AlertTriangle
                      size={14}
                      className="mt-0.5 shrink-0 text-accent"
                    />
                    <span>
                      Peringatan: sudah ada sesi keras (Threshold / VO2max 4×4)
                      dalam minggu ini. Format <code>4 × 4 menit</code> dan{" "}
                      <em>Threshold</em> sama-sama sesi keras dan sebaiknya
                      tidak dijadwalkan berdekatan pada tahap awal.
                    </span>
                  </div>
                )}

                {treadmillType !== "none" && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label htmlFor="musculo-tm-dur" className="text-xs">
                        Durasi Treadmill (mnt)
                      </Label>
                      <Input
                        id="musculo-tm-dur"
                        type="number"
                        min={0}
                        max={180}
                        value={treadmillMinutes}
                        onChange={(e) =>
                          setTreadmillMinutes(Number(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="musculo-tm-rpe" className="text-xs">
                        RPE Treadmill (1–10)
                      </Label>
                      <Input
                        id="musculo-tm-rpe"
                        type="number"
                        min={1}
                        max={10}
                        value={treadmillRpe}
                        onChange={(e) =>
                          setTreadmillRpe(
                            Math.min(
                              10,
                              Math.max(1, Number(e.target.value) || 1),
                            ),
                          )
                        }
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="musculo-gym-notes" className="text-xs">
                    Catatan Sesi
                  </Label>
                  <Input
                    id="musculo-gym-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Squat terasa stabil, jeda aman"
                  />
                </div>
              </div>

              {/* Live Summary & Save */}
              <div className="space-y-3 border-t border-rule pt-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-well border border-rule bg-paper-2/60 px-2.5 py-2">
                    <span className="block text-[11px] text-muted">
                      Menit Aerobik Hari Ini
                    </span>
                    <strong className="font-mono text-sm text-ink bh-num">
                      {liveAerobicMinutes} mnt
                    </strong>
                  </div>
                  <div className="rounded-well border border-rule bg-paper-2/60 px-2.5 py-2">
                    <span className="block text-[11px] text-muted">
                      Skor Beban (Load)
                    </span>
                    <strong className="font-mono text-sm text-ink bh-num">
                      {liveSessionLoad}{" "}
                      <span className="text-[10px] font-normal text-muted">
                        ({liveStrengthLoad} + {liveTreadmillLoad})
                      </span>
                    </strong>
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit()}
                  className="w-full"
                >
                  {saving ? "Menyimpan Log..." : "Simpan Log Musculo Gym"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Surface>
  );
}
