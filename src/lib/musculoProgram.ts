import type {
  MusculoCommuteMode,
  MusculoExerciseActual,
  MusculoGymLog,
  MusculoPlanKey,
  MusculoSoreness,
  MusculoTreadmillType,
} from "@/lib/convexClient";

export const MUSCULO_ROUTE_INFO = {
  gymName: "Musculo Gym",
  distanceKm: 2.1,
  defaultWalkMinutes: 29,
  defaultRunMinutes: 16,
  executionRules: [
    "Minggu awal: lakukan 2 set per gerakan.",
    "Sisakan 2–3 repetisi sebelum gagal (RIR).",
    "Istirahat 2–3 menit untuk gerakan besar, 1–2 menit untuk aksesori.",
  ],
};

export interface MusculoMoveSpec {
  name: string;
  normalSetsReps: string;
  adjustedSetsReps?: string;
  equipment: string;
  isLegMove?: boolean;
}

export interface MusculoPlanSpec {
  key: Exclude<MusculoPlanKey, "none">;
  title: string;
  subtitle: string;
  moves: MusculoMoveSpec[];
}

export const MUSCULO_PLANS: Record<
  Exclude<MusculoPlanKey, "none">,
  MusculoPlanSpec
> = {
  A: {
    key: "A",
    title: "Beban A — Seluruh Tubuh, Fokus Kaki",
    subtitle: "Fokus kekuatan tubuh bawah & dorong-tarik utama",
    moves: [
      {
        name: "Squat",
        normalSetsReps: "2–3 × 6–10",
        adjustedSetsReps: "1–2 × 6–10",
        equipment: "Smith machine atau dumbbell goblet squat",
        isLegMove: true,
      },
      {
        name: "Romanian deadlift",
        normalSetsReps: "2–3 × 8–12",
        adjustedSetsReps: "1–2 × 8–12",
        equipment: "Dumbbell atau barbell",
        isLegMove: true,
      },
      {
        name: "Chest press",
        normalSetsReps: "2–3 × 8–12",
        equipment: "Mesin chest press atau dumbbell di bangku",
      },
      {
        name: "Lat pulldown",
        normalSetsReps: "2–3 × 8–12",
        equipment: "Cable machine",
      },
      {
        name: "Hip abductor",
        normalSetsReps: "2 × 12–15",
        adjustedSetsReps: "1 × 12–15",
        equipment: "Mesin (opsional, jika tersedia)",
        isLegMove: true,
      },
    ],
  },
  B: {
    key: "B",
    title: "Beban B — Tubuh Atas",
    subtitle: "Aman saat kaki lelah atau setelah sesi lari/kaki berat",
    moves: [
      {
        name: "Incline dumbbell press",
        normalSetsReps: "2–3 × 8–12",
        equipment: "Dumbbell + bangku incline",
      },
      {
        name: "Seated row",
        normalSetsReps: "2–3 × 8–12",
        equipment: "Cable machine atau mesin row",
      },
      {
        name: "Shoulder press",
        normalSetsReps: "2 × 8–12",
        equipment: "Dumbbell atau mesin",
      },
      {
        name: "Face pull",
        normalSetsReps: "2 × 12–15",
        equipment: "Cable machine",
      },
      {
        name: "Biceps curl",
        normalSetsReps: "2 × 10–15",
        equipment: "Dumbbell atau kabel",
      },
      {
        name: "Triceps pushdown",
        normalSetsReps: "2 × 10–15",
        equipment: "Cable machine",
      },
    ],
  },
  C: {
    key: "C",
    title: "Beban C — Seluruh Tubuh, Lebih Ringan",
    subtitle: "Variasi mesin & unilateral dengan volume terkendali",
    moves: [
      {
        name: "Leg press / Hack squat",
        normalSetsReps: "2 × 8–12",
        adjustedSetsReps: "1 × 8–12",
        equipment: "Mesin (fallback: DB goblet squat)",
        isLegMove: true,
      },
      {
        name: "Seated leg curl",
        normalSetsReps: "2 × 10–15",
        adjustedSetsReps: "1 × 10–15",
        equipment: "Mesin (fallback: DB RDL)",
        isLegMove: true,
      },
      {
        name: "Dumbbell bench press",
        normalSetsReps: "2 × 8–12",
        equipment: "Dumbbell + bangku",
      },
      {
        name: "One-arm dumbbell row",
        normalSetsReps: "2 × 8–12 / sisi",
        equipment: "Dumbbell + bangku",
      },
      {
        name: "Dead bug atau plank",
        normalSetsReps: "2 set",
        equipment: "Berat badan",
      },
    ],
  },
  upper_light: {
    key: "upper_light",
    title: "Tubuh Atas Ringan / Mobilitas",
    subtitle: "Opsi aman saat kaki sangat pegal dan tetap memutuskan ke gym",
    moves: [
      {
        name: "Seated row ringan",
        normalSetsReps: "2 × 10–12",
        equipment: "Cable machine atau mesin row",
      },
      {
        name: "Chest press ringan",
        normalSetsReps: "2 × 10–12",
        equipment: "Mesin chest press atau dumbbell",
      },
      {
        name: "Face pull",
        normalSetsReps: "2 × 12–15",
        equipment: "Cable machine",
      },
      {
        name: "Mobilitas pinggul & pergelangan",
        normalSetsReps: "10 menit",
        equipment: "Matras / area peregangan",
      },
    ],
  },
};

export interface MusculoDecision {
  recommendedPlanKey: Exclude<MusculoPlanKey, "none">;
  normalRotationKey: "A" | "B" | "C";
  suggestRestOrLight: boolean;
  reduceLegSets: boolean;
  recommendedTreadmillType: Exclude<MusculoTreadmillType, "vo2max_4x4">;
  hasRecentHardOrHeavyLegs48h: boolean;
  weeklyThresholdCount: number;
  sharpPainWarning: boolean;
  treadmillGuidanceTitle: string;
  treadmillGuidanceDetail: string;
}

export interface MusculoWeeklyProgress {
  weekStart: string;
  weekEnd: string;
  strengthSessions: number;
  qualitySessions: number;
  aerobicMinutes: number;
  strengthLoad: number;
  treadmillLoad: number;
  totalSessionLoad: number;
  prevWeekStrengthLoad: number;
  prevWeekTreadmillLoad: number;
  prevWeekSessionLoad: number;
}

export function parseIsoDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function formatIsoDateUTC(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function addDaysIso(dateStr: string, deltaDays: number): string {
  const dt = parseIsoDateUTC(dateStr);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return formatIsoDateUTC(dt);
}

export function getMonSunWeekDates(activeDate: string): string[] {
  const dt = parseIsoDateUTC(activeDate);
  const utcDay = dt.getUTCDay(); // 0 Sun .. 6 Sat
  const offsetToMon = utcDay === 0 ? -6 : 1 - utcDay;
  dt.setUTCDate(dt.getUTCDate() + offsetToMon);
  const res: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(dt.getTime());
    cur.setUTCDate(dt.getUTCDate() + i);
    res.push(formatIsoDateUTC(cur));
  }
  return res;
}

export function computeMusculoDecision(
  activeDate: string,
  logs: MusculoGymLog[],
  opts: {
    outbound: MusculoCommuteMode;
    inbound: MusculoCommuteMode;
    soreness: MusculoSoreness;
    runningFamiliar: boolean;
    nowMs?: number;
  },
): MusculoDecision {
  const targetMs = parseIsoDateUTC(activeDate).getTime();
  const nowMs = opts.nowMs ?? Date.now();

  const hasRecentHardOrHeavyLegs48h = logs.some((log) => {
    if (!(log.isHardTreadmill || log.isHeavyLegs)) return false;
    const prevMs = parseIsoDateUTC(log.localDate).getTime();
    const diffDays = Math.round((targetMs - prevMs) / 86_400_000);
    if (diffDays === 1) return true;
    if (diffDays === 2) {
      if (log.timestampMs > 0 && nowMs > log.timestampMs) {
        return nowMs - log.timestampMs < 48 * 3_600_000;
      }
      return true;
    }
    return false;
  });

  const prevStrengthLogs = logs
    .filter(
      (l) =>
        l.localDate < activeDate &&
        l.didStrengthTraining &&
        (l.planKey === "A" || l.planKey === "B" || l.planKey === "C"),
    )
    .sort((a, b) => a.localDate.localeCompare(b.localDate));

  const lastPlan = prevStrengthLogs[prevStrengthLogs.length - 1]?.planKey;
  const normalRotationKey: "A" | "B" | "C" =
    lastPlan === "A" ? "B" : lastPlan === "B" ? "C" : "A";

  const hasCommuteRun = opts.outbound === "lari" || opts.inbound === "lari";

  let recommendedPlanKey: Exclude<MusculoPlanKey, "none"> = normalRotationKey;
  let suggestRestOrLight = false;
  let reduceLegSets = false;
  let sharpPainWarning = false;

  if (opts.soreness === "sangat_pegal") {
    recommendedPlanKey = "upper_light";
    suggestRestOrLight = true;
    reduceLegSets = true;
    sharpPainWarning = true;
  } else if (opts.soreness === "agak_pegal") {
    recommendedPlanKey = normalRotationKey === "C" ? "C" : "B";
    reduceLegSets = true;
  } else if (hasRecentHardOrHeavyLegs48h || hasCommuteRun) {
    recommendedPlanKey = normalRotationKey === "C" ? "C" : "B";
    reduceLegSets = true;
  }

  const weekDates = getMonSunWeekDates(activeDate);
  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];
  const weeklyThresholdCount = logs.filter(
    (l) =>
      l.localDate >= weekStart &&
      l.localDate <= weekEnd &&
      l.localDate !== activeDate &&
      (l.isHardTreadmill ||
        l.treadmillType === "threshold" ||
        l.treadmillType === "vo2max_4x4"),
  ).length;

  const hasMotor = opts.outbound === "motor" || opts.inbound === "motor";
  const thresholdEligible =
    !hasRecentHardOrHeavyLegs48h &&
    weeklyThresholdCount < 1 &&
    opts.runningFamiliar;

  let recommendedTreadmillType: Exclude<MusculoTreadmillType, "vo2max_4x4"> =
    "none";
  let treadmillGuidanceTitle = "Tidak ada treadmill wajib";
  let treadmillGuidanceDetail =
    "Perjalanan jalan/lari sudah dihitung sebagai kardio aktual. Lari 2,1 km pulang tidak otomatis dihitung sebagai sesi threshold terstruktur.";

  if (hasMotor) {
    if (opts.soreness === "sangat_pegal") {
      recommendedTreadmillType = "walk";
      treadmillGuidanceTitle = "Treadmill Wajib: Jalan Santai";
      treadmillGuidanceDetail =
        "Karena menggunakan motor dan kaki sangat pegal, lakukan jalan santai di treadmill (atau pilih Rest untuk membatalkan sesi gym & kewajiban treadmill).";
    } else if (opts.soreness === "segar" && thresholdEligible) {
      recommendedTreadmillType = "threshold";
      treadmillGuidanceTitle = "Treadmill Kualitas (Threshold)";
      treadmillGuidanceDetail =
        "10–15 mnt pemanasan → 3 × 6 mnt berat-terkendali (jeda 2 mnt joging ringan) → 5–10 mnt pendinginan. Kuota minggu ini 0/1.";
    } else {
      recommendedTreadmillType = "easy";
      treadmillGuidanceTitle = "Treadmill Mudah (20–30 mnt)";
      const reason = !opts.runningFamiliar
        ? "Status terbiasa lari belum diaktifkan"
        : weeklyThresholdCount >= 1
          ? "Kuota Threshold minggu ini sudah terisi (1/1)"
          : hasRecentHardOrHeavyLegs48h
            ? "Ada sesi keras / kaki berat <48 jam"
            : "Kondisi kaki agak pegal";
      treadmillGuidanceDetail = `${reason} — lakukan 20–30 mnt jalan cepat atau joging santai pada intensitas percakapan nyaman.`;
    }
  }

  return {
    recommendedPlanKey,
    normalRotationKey,
    suggestRestOrLight,
    reduceLegSets,
    recommendedTreadmillType,
    hasRecentHardOrHeavyLegs48h,
    weeklyThresholdCount,
    sharpPainWarning,
    treadmillGuidanceTitle,
    treadmillGuidanceDetail,
  };
}

export function computeMusculoWeeklyProgress(
  activeDate: string,
  logs: MusculoGymLog[],
): MusculoWeeklyProgress {
  const weekDates = getMonSunWeekDates(activeDate);
  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];
  const prevStart = addDaysIso(weekStart, -7);
  const prevEnd = addDaysIso(weekStart, -1);

  const out: MusculoWeeklyProgress = {
    weekStart,
    weekEnd,
    strengthSessions: 0,
    qualitySessions: 0,
    aerobicMinutes: 0,
    strengthLoad: 0,
    treadmillLoad: 0,
    totalSessionLoad: 0,
    prevWeekStrengthLoad: 0,
    prevWeekTreadmillLoad: 0,
    prevWeekSessionLoad: 0,
  };

  for (const log of logs) {
    if (log.localDate >= weekStart && log.localDate <= weekEnd) {
      if (log.didStrengthTraining) out.strengthSessions += 1;
      if (
        log.isHardTreadmill ||
        log.treadmillType === "threshold" ||
        log.treadmillType === "vo2max_4x4"
      ) {
        out.qualitySessions += 1;
      }
      out.aerobicMinutes += log.aerobicMinutes;
      out.strengthLoad += log.strengthLoad;
      out.treadmillLoad += log.treadmillLoad;
      out.totalSessionLoad += log.sessionLoad;
    } else if (log.localDate >= prevStart && log.localDate <= prevEnd) {
      out.prevWeekStrengthLoad += log.strengthLoad;
      out.prevWeekTreadmillLoad += log.treadmillLoad;
      out.prevWeekSessionLoad += log.sessionLoad;
    }
  }
  return out;
}

export function findLastActualForExercise(
  activeDate: string,
  logs: MusculoGymLog[],
  exerciseName: string,
): string | null {
  const target = exerciseName.trim().toLowerCase();
  const sorted = [...logs]
    .filter((l) => l.localDate <= activeDate && l.exercisesActual.length > 0)
    .sort((a, b) => b.localDate.localeCompare(a.localDate));

  for (const log of sorted) {
    const hit: MusculoExerciseActual | undefined = log.exercisesActual.find(
      (e) => e.name.trim().toLowerCase() === target && e.actual.trim() !== "",
    );
    if (hit) return hit.actual;
  }
  return null;
}
