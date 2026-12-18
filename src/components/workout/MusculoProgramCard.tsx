"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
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
  formatPlainSetsReps,
  getMonSunWeekDates,
  getRecommendedWeeklySlot,
  toPlannedMove,
} from "@/lib/musculoProgram";
import { roundProtein5g } from "@/lib/workoutProgram";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Surface, Well } from "@/components/ui/surface";
import { WorkoutAnimationPlayer } from "@/components/workout/WorkoutAnimationPlayer";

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
  const [showOptionalTreadmill, setShowOptionalTreadmill] =
    useState<boolean>(false);
  const [showManualTreadmillEdit, setShowManualTreadmillEdit] =
    useState<boolean>(false);
  const [selectedMoveIdx, setSelectedMoveIdx] = useState<number>(0);
  const [doneMoves, setDoneMoves] = useState<Record<string, boolean>>({});
  const [portion, setPortion] = useState<"full" | "light" | "recovery">("full");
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

  const weeklySlot = useMemo(
    () => getRecommendedWeeklySlot(selectedDate, runningFamiliar),
    [selectedDate, runningFamiliar],
  );

  const [status, setStatus] = useState<MusculoStatus>(weeklySlot.status);
  const [lightKind, setLightKind] = useState<
    "jalan_santai" | "mobilitas" | "easy_run_5k"
  >(weeklySlot.lightKind ?? "jalan_santai");
  const [lightDuration, setLightDuration] = useState<number>(
    weeklySlot.defaultDuration ?? 30,
  );
  const [lightRpe, setLightRpe] = useState<number>(
    weeklySlot.defaultRpe ?? 3,
  );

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

  useEffect(() => {
    setSelectedMoveIdx(0);
    if (existingLog) {
      setStatus(existingLog.status);
      setLightKind(
        existingLog.lightKind === "mobilitas"
          ? "mobilitas"
          : existingLog.lightKind === "easy_run_5k"
            ? "easy_run_5k"
            : "jalan_santai",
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
      setShowOptionalTreadmill(tmType !== "none");
      setTreadmillMinutes(existingLog.treadmillMinutes);
      setTreadmillRpe(existingLog.treadmillRpe || 6);
      setStrengthDuration(existingLog.strengthDuration || 45);
      setStrengthRpe(existingLog.strengthRpe || 7);

      const exMap: Record<string, string> = {};
      const doneMap: Record<string, boolean> = {};
      for (const item of existingLog.exercisesActual) {
        exMap[item.name] = item.actual;
        doneMap[item.name] = true;
      }
      setExerciseInputs(exMap);
      setDoneMoves(doneMap);
      setNotes(existingLog.notes || "");
    } else {
      setStatus(weeklySlot.status);
      setLightKind(weeklySlot.lightKind ?? "jalan_santai");
      setLightDuration(weeklySlot.defaultDuration ?? 30);
      setLightRpe(weeklySlot.defaultRpe ?? 3);
      setOutbound("jalan");
      setInbound("jalan");
      setSeparateReturn(false);
      setOutboundMinutes(MUSCULO_ROUTE_INFO.defaultWalkMinutes);
      setInboundMinutes(MUSCULO_ROUTE_INFO.defaultWalkMinutes);
      setSoreness("segar");
      const autoLightBySleep =
        typeof activeDateSleepMinutes === "number" &&
        activeDateSleepMinutes > 0 &&
        activeDateSleepMinutes <= 360;
      const initPortion = autoLightBySleep ? "light" : "full";
      setPortion(initPortion);
      setPlanOverride(null);
      setDidStrength(weeklySlot.didStrength);
      setTreadmillType("none");
      setShowOptionalTreadmill(false);
      setTreadmillMinutes(0);
      setTreadmillRpe(6);
      setStrengthDuration(initPortion === "light" ? 30 : 45);
      setStrengthRpe(initPortion === "light" ? 5 : 7);
      setExerciseInputs({});
      setDoneMoves({});
      setNotes("");
    }
  }, [existingLog, selectedDate, weeklySlot, activeDateSleepMinutes]);

  useEffect(() => {
    if (existingLog) return;
    const recTm = decision.recommendedTreadmillType;
    setTreadmillType(recTm);
    setShowOptionalTreadmill(recTm !== "none");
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

  const effectiveReduceLegSets =
    decision.reduceLegSets || portion === "light" || portion === "recovery";
  const activePlanKey: Exclude<MusculoPlanKey, "none"> =
    planOverride ??
    (portion === "recovery" || soreness === "sangat_pegal"
      ? "upper_light"
      : portion === "light" ||
          soreness === "agak_pegal" ||
          decision.hasRecentHardOrHeavyLegs48h ||
          outbound === "lari" ||
          inbound === "lari"
        ? decision.recommendedPlanKey
        : weeklySlot.planKey);
  const activePlanSpec = MUSCULO_PLANS[activePlanKey];
  const safeMoveIdx = Math.min(
    selectedMoveIdx,
    Math.max(0, activePlanSpec.moves.length - 1),
  );
  const currentMoveSpec = activePlanSpec.moves[safeMoveIdx];
  const currentPlannedMove = useMemo(
    () => toPlannedMove(currentMoveSpec, effectiveReduceLegSets),
    [currentMoveSpec, effectiveReduceLegSets],
  );

  const hasMotor = outbound === "motor" || inbound === "motor";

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

  const toggleMoveDone = (moveName: string) => {
    setDoneMoves((prev) => ({
      ...prev,
      [moveName]: !prev[moveName],
    }));
  };

  const markAllRequiredDone = () => {
    const next: Record<string, boolean> = {};
    for (const m of activePlanSpec.moves) {
      if (!m.optional) next[m.name] = true;
    }
    setDoneMoves((prev) => ({ ...prev, ...next }));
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
          .map((m) => {
            const typed = (exerciseInputs[m.name] ?? "").trim();
            if (typed.length > 0) return { name: m.name, actual: typed };
            if (doneMoves[m.name]) {
              const target =
                decision.reduceLegSets && m.adjustedSetsReps
                  ? m.adjustedSetsReps
                  : m.normalSetsReps;
              return { name: m.name, actual: `Selesai (${target})` };
            }
            return { name: m.name, actual: "" };
          })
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
              2,1 km (~29 mnt jalan)
            </Badge>
            {existingLog && (
              <Badge variant="ok" className="text-[11px] gap-1">
                <CheckCircle2 size={11} /> Tersimpan ({existingLog.status})
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted">
            Pilih kondisi hari ini, ikuti animasi gerakannya, lalu simpan apa
            yang benar-benar Anda kerjakan.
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
                Sudah terbiasa berlari (syarat Treadmill Threshold 3×6 mnt)
              </span>
            </div>
            <p className="text-xs text-muted">
              Jika belum aktif, saat bermotor app menyarankan Treadmill Mudah
              (20–30 mnt).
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

      {/* Context strip */}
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

      {/* Weekly Progress Strip */}
      <div className="space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-4">
          <div className="rounded-well border border-rule bg-paper p-3 text-xs">
            <span className="block text-muted">Sesi Beban Minggu Ini</span>
            <strong className="mt-0.5 block font-mono text-base text-ink bh-num">
              {weeklyProgress.strengthSessions} / 2–3 sesi
            </strong>
          </div>
          <div className="rounded-well border border-rule bg-paper p-3 text-xs">
            <span className="block text-muted">Sesi Threshold</span>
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
            <span className="block text-muted">Tren Beban Mingguan</span>
            <strong className="mt-0.5 block font-mono text-base text-ink bh-num">
              {fmtID(weeklyProgress.totalSessionLoad)}
            </strong>
            <span className="block text-[11px] text-muted bh-num">
              Beban {fmtID(weeklyProgress.strengthLoad)} · Treadmill{" "}
              {fmtID(weeklyProgress.treadmillLoad)}
            </span>
          </div>
        </div>

        {/* 7-day selector */}
        <div className="grid grid-cols-7 gap-1.5">
          {weekDates.map((d, idx) => {
            const log = musculoLogs.find((l) => l.localDate === d);
            const slot = getRecommendedWeeklySlot(d, runningFamiliar);
            const isSelected = d === selectedDate;
            const badgeText = log
              ? log.status === "rest"
                ? "✓ Rest"
                : log.status === "light"
                  ? log.lightKind === "easy_run_5k"
                    ? "✓ Easy 5K"
                    : "✓ Ringan"
                  : log.planKey !== "none"
                    ? `✓ ${log.planKey === "upper_light" ? "Ringan" : `Beban ${log.planKey}`}`
                    : "✓ Gym"
              : slot.shortBadge;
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
                    log ? "text-success" : "text-accent"
                  }`}
                >
                  {badgeText}
                </span>
              </button>
            );
          })}
        </div>

        {/* Arahan otomatis hari yang dipilih */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-accent/30 bg-accent-soft/35 px-3.5 py-2 text-xs">
          <div>
            <strong className="text-ink">{weeklySlot.title}</strong>
            <span className="ml-2 text-ink-2">{weeklySlot.subtitle}</span>
          </div>
          {existingLog && (
            <Badge variant="ok" className="text-[10px]">
              Sudah dicatat
            </Badge>
          )}
        </div>
      </div>

      {/* Step 1: Pilih Status Hari Ini */}
      <div className="space-y-3 border-t border-rule pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">
            1. Hari Ini Mau Apa? ({selectedDate})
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
              { key: "rest", label: "Rest (Istirahat)" },
              { key: "light", label: "Easy Run 5K / Ringan" },
              { key: "gym", label: "Ke Musculo Gym" },
            ] as const
          ).map((item) => {
            const isRecommended = weeklySlot.status === item.key;
            return (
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
                <span className="block">{item.label}</span>
                {isRecommended && (
                  <span
                    className={`mt-0.5 block text-[10px] font-normal ${
                      status === item.key
                        ? "text-accent-ink/85"
                        : "text-accent"
                    }`}
                  >
                    • Disarankan hari ini
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Porsi Latihan Otomatis */}
        {status !== "rest" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-well border border-rule bg-paper px-3.5 py-2.5">
            <div className="space-y-0.5">
              <span className="block text-xs font-semibold text-ink">
                Porsi Latihan Hari Ini
              </span>
              <span className="block text-[11px] text-muted">
                {portion === "full"
                  ? "Penuh: 2–3 set · RIR 2–3 (~45 mnt)"
                  : portion === "light"
                    ? "Ringan: kurangi 1 set kaki · intensitas sedang (~30 mnt)"
                    : "Pemulihan: tubuh atas ringan / mobilitas (~20 mnt)"}
              </span>
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { key: "full", label: "Penuh", dur: 45, rpe: 7 },
                  { key: "light", label: "Ringan", dur: 30, rpe: 5 },
                  { key: "recovery", label: "Pemulihan", dur: 20, rpe: 3 },
                ] as const
              ).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setPortion(p.key);
                    setPlanOverride(null);
                    if (status === "gym") {
                      setStrengthDuration(p.dur);
                      setStrengthRpe(p.rpe);
                    } else {
                      setLightDuration(p.dur);
                      setLightRpe(p.rpe);
                    }
                  }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                    portion === p.key
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-rule bg-paper-2 text-muted hover:text-ink"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Flow: REST */}
      {status === "rest" && (
        <Well className="space-y-3">
          <p className="text-xs text-ink-2 leading-relaxed">
            <strong>Rest berarti istirahat penuh:</strong> tidak ada beban dan
            tidak ada kewajiban treadmill. Tidak perlu dibayar besok.
          </p>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan opsional (mis. tidur cukup, pemulihan)"
          />
          <Button
            type="button"
            disabled={saving}
            onClick={() => void handleSubmit()}
          >
            {saving ? "Menyimpan..." : "Simpan Hari Rest"}
          </Button>
        </Well>
      )}

      {/* Flow: AKTIVITAS RINGAN / EASY RUN 5K */}
      {status === "light" && (
        <Well className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Jenis</Label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    {
                      key: "easy_run_5k",
                      label: "Easy Run 5K",
                      dur: 35,
                      rpe: 5,
                    },
                    {
                      key: "jalan_santai",
                      label: "Jalan Santai",
                      dur: 30,
                      rpe: 3,
                    },
                    {
                      key: "mobilitas",
                      label: "Mobilitas",
                      dur: 20,
                      rpe: 3,
                    },
                  ] as const
                ).map((k) => (
                  <button
                    key={k.key}
                    type="button"
                    onClick={() => {
                      setLightKind(k.key);
                      setLightDuration(k.dur);
                      setLightRpe(k.rpe);
                    }}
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

          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan opsional"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted bh-num">
              +{liveAerobicMinutes} mnt aerobik · Skor beban {liveSessionLoad}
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
        <div className="space-y-4">
          {/* Step 2: Perjalanan & Kondisi Kaki (Ringkas 2 kolom) */}
          <div className="grid gap-3 md:grid-cols-2">
            {/* Perjalanan */}
            <div className="rounded-well border border-rule bg-paper p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  2. Pergi–Pulang
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-muted cursor-pointer">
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
                  <span>Pulang beda?</span>
                </label>
              </div>

              {!separateReturn ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { key: "jalan", label: "Jalan PP" },
                      { key: "motor", label: "Motor PP" },
                      { key: "lari", label: "Lari PP" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => handleSelectPairCommute(m.key)}
                      className={`rounded-well border py-1.5 text-xs font-medium ${
                        outbound === m.key && inbound === m.key
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-rule bg-paper-2 text-muted hover:text-ink"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="space-y-1">
                    <span className="text-muted">Pergi</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(["jalan", "motor", "lari"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleSelectOutbound(m)}
                          className={`rounded-well border py-1 capitalize ${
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
                  <div className="space-y-1">
                    <span className="text-muted">Pulang</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(["jalan", "motor", "lari"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleSelectInbound(m)}
                          className={`rounded-well border py-1 capitalize ${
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

              {(outbound === "jalan" ||
                outbound === "lari" ||
                inbound === "jalan" ||
                inbound === "lari") && (
                <div className="grid grid-cols-2 gap-2">
                  {(outbound === "jalan" || outbound === "lari") && (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-muted shrink-0">Pergi:</span>
                      <Input
                        type="number"
                        min={0}
                        max={180}
                        value={outboundMinutes}
                        onChange={(e) =>
                          setOutboundMinutes(Number(e.target.value) || 0)
                        }
                        className="h-7 text-xs"
                      />
                      <span className="text-muted">mnt</span>
                    </div>
                  )}
                  {(inbound === "jalan" || inbound === "lari") && (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-muted shrink-0">Pulang:</span>
                      <Input
                        type="number"
                        min={0}
                        max={180}
                        value={inboundMinutes}
                        onChange={(e) =>
                          setInboundMinutes(Number(e.target.value) || 0)
                        }
                        className="h-7 text-xs"
                      />
                      <span className="text-muted">mnt</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Kondisi Kaki */}
            <div className="rounded-well border border-rule bg-paper p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  3. Kondisi Kaki
                </span>
                <Badge
                  variant={
                    decision.hasRecentHardOrHeavyLegs48h ? "warn" : "ok"
                  }
                  className="text-[10px]"
                >
                  {decision.hasRecentHardOrHeavyLegs48h
                    ? "Kaki berat <48j"
                    : "Pulih (<48j aman)"}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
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
                    className={`rounded-well border py-1.5 text-xs font-medium ${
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
                <p className="flex items-start gap-1.5 text-[11px] text-accent">
                  <ShieldAlert size={13} className="mt-0.5 shrink-0" />
                  <span>
                    Sangat pegal: disarankan <strong>Rest / Ringan</strong>.
                    Hentikan bila muncul nyeri tajam.
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Step 3: Fokus Menu Hari Ini + Animasi Gerakan (2 kolom) */}
          <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
            {/* Kiri: Daftar Gerakan Kompak */}
            <div className="rounded-well border border-rule bg-paper p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="block text-[11px] font-medium text-accent">
                    Menu Otomatis Hari Ini
                  </span>
                  <h3 className="text-sm font-semibold text-ink">
                    {activePlanSpec.title}
                  </h3>
                  <p className="text-[11px] text-muted">
                    {activePlanSpec.subtitle}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={markAllRequiredDone}
                  className="h-7 px-2.5 text-[11px]"
                >
                  Tandai Semua
                </Button>
              </div>

              {effectiveReduceLegSets && (
                <p className="text-[11px] font-medium text-accent">
                  Volume kaki dikurangi 1 set otomatis sesuai porsi / kondisi
                  kaki / &lt;48 jam.
                </p>
              )}

              <div className="space-y-1.5">
                {activePlanSpec.moves.map((move, idx) => {
                  const targetSr =
                    effectiveReduceLegSets && move.adjustedSetsReps
                      ? move.adjustedSetsReps
                      : move.normalSetsReps;
                  const isSelected = idx === safeMoveIdx;
                  const isDone =
                    Boolean(doneMoves[move.name]) ||
                    (exerciseInputs[move.name] ?? "").trim().length > 0;
                  const actualText = (exerciseInputs[move.name] ?? "").trim();

                  return (
                    <div
                      key={move.name}
                      className={`flex items-center gap-2 rounded-well border px-3 py-2 transition-colors ${
                        isSelected
                          ? "border-accent bg-accent-soft/50"
                          : "border-rule bg-paper-2/40 hover:bg-paper-2"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleMoveDone(move.name)}
                        aria-label={`Tandai ${move.name} selesai`}
                        className={`flex size-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          isDone
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-rule-strong bg-paper text-transparent"
                        }`}
                      >
                        <Check size={12} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedMoveIdx(idx)}
                        className="flex flex-1 items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-ink">
                            {move.name}{" "}
                            {move.optional && (
                              <span className="font-normal text-muted">
                                (opsional)
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {actualText ? `Aktual: ${actualText}` : move.equipment}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-semibold text-accent bh-num">
                          {targetSr}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-rule pt-2.5">
                <div className="space-y-1">
                  <Label htmlFor="musculo-str-dur" className="text-[11px]">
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
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="musculo-str-rpe" className="text-[11px]">
                    Berat / RPE (1–10)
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
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Kanan: Animasi Gerakan Terpilih + Input Catatan Gerakan Ini */}
            <div className="space-y-3">
              <WorkoutAnimationPlayer move={currentPlannedMove} />

              <div className="rounded-well border border-rule bg-paper p-3 space-y-2">
                <div className="text-[11px] text-ink-2 leading-relaxed">
                  <strong>Panduan singkat:</strong>{" "}
                  <span className="font-mono text-accent">
                    {formatPlainSetsReps(
                      effectiveReduceLegSets && currentMoveSpec.adjustedSetsReps
                        ? currentMoveSpec.adjustedSetsReps
                        : currentMoveSpec.normalSetsReps,
                    )}
                  </span>{" "}
                  · Istirahat 2 mnt antar ronde, berhenti saat terasa masih kuat
                  2–3 ulangan lagi.
                </div>
                <div className="flex items-center justify-between text-xs">
                  <Label htmlFor="musculo-active-ex" className="font-semibold">
                    Catat beban untuk: {currentMoveSpec.name}
                  </Label>
                  {findLastActualForExercise(
                    selectedDate,
                    musculoLogs,
                    currentMoveSpec.name,
                  ) && (
                    <span className="font-mono text-[11px] text-muted">
                      Terakhir:{" "}
                      {findLastActualForExercise(
                        selectedDate,
                        musculoLogs,
                        currentMoveSpec.name,
                      )}
                    </span>
                  )}
                </div>
                <Input
                  id="musculo-active-ex"
                  value={exerciseInputs[currentMoveSpec.name] ?? ""}
                  onChange={(e) =>
                    setExerciseInputs((prev) => ({
                      ...prev,
                      [currentMoveSpec.name]: e.target.value,
                    }))
                  }
                  placeholder="Opsional — mis. 2x8 @ 40kg (atau cukup centang di kiri)"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Step 4: Treadmill & Simpan (Otomatis Ditetapkan) */}
          <div className="rounded-well border border-rule bg-paper p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Activity size={13} className="text-accent" />
                    {decision.treadmillGuidanceTitle}
                  </span>
                  {treadmillType !== "none" && (
                    <Badge variant="ok" className="text-[11px] font-mono">
                      {treadmillMinutes} mnt · RPE {treadmillRpe}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted">
                  {decision.treadmillGuidanceDetail}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!hasMotor && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const next = !showOptionalTreadmill;
                      setShowOptionalTreadmill(next);
                      if (!next) {
                        handleSelectTreadmillType("none");
                        setShowManualTreadmillEdit(false);
                      } else if (treadmillType === "none") {
                        handleSelectTreadmillType("easy");
                      }
                    }}
                    className="h-7 text-[11px]"
                  >
                    {showOptionalTreadmill
                      ? "Tutup Treadmill"
                      : "+ Tambah Treadmill"}
                  </Button>
                )}
                {(hasMotor || showOptionalTreadmill) && (
                  <button
                    type="button"
                    onClick={() => setShowManualTreadmillEdit((v) => !v)}
                    className="text-[11px] text-muted underline hover:text-ink px-1"
                  >
                    {showManualTreadmillEdit ? "Tutup ubah" : "Ubah"}
                  </button>
                )}
              </div>
            </div>

            {showManualTreadmillEdit && (hasMotor || showOptionalTreadmill) && (
              <div className="space-y-2.5 border-t border-rule pt-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "none", label: "Tidak Ada" },
                      { key: "walk", label: "Jalan Santai (20m)" },
                      { key: "easy", label: "Mudah (25m)" },
                      { key: "threshold", label: "Threshold (36m)" },
                      { key: "vo2max_4x4", label: "VO2max 4×4m (35m)" },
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

                {vo2ThresholdConflictWarning && (
                  <p className="flex items-start gap-1.5 text-[11px] text-accent">
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                    <span>
                      Sudah ada sesi keras di minggu ini — hindari menjadwalkan
                      VO2max 4×4 dan Threshold berdekatan.
                    </span>
                  </p>
                )}

                {treadmillType !== "none" && (
                  <div className="grid grid-cols-2 gap-2.5 sm:max-w-xs">
                    <div className="space-y-1">
                      <Label htmlFor="musculo-tm-dur" className="text-[11px]">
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
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="musculo-tm-rpe" className="text-[11px]">
                        RPE (1–10)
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
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2.5 border-t border-rule pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan sesi hari ini (opsional)"
                  className="h-9 text-xs"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted bh-num shrink-0">
                  +{liveAerobicMinutes} mnt aerobik · Load {liveSessionLoad}
                </span>
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit()}
                  className="shrink-0"
                >
                  {saving ? "Menyimpan..." : "Simpan Latihan"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Surface>
  );
}
