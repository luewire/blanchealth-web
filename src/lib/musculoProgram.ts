import type { Muscle } from "react-body-highlighter";
import type {
  MusculoCommuteMode,
  MusculoExerciseActual,
  MusculoGymLog,
  MusculoPlanKey,
  MusculoSoreness,
  MusculoTreadmillType,
} from "@/lib/convexClient";
import type { PlannedMove } from "@/lib/workoutProgram";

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
  slug: string;
  cueId: string;
  tempo: string;
  muscles: Muscle[];
  normalSetsReps: string;
  adjustedSetsReps?: string;
  equipment: string;
  isLegMove?: boolean;
  optional?: boolean;
}

export interface MusculoPlanSpec {
  key: Exclude<MusculoPlanKey, "none">;
  title: string;
  subtitle: string;
  moves: MusculoMoveSpec[];
}

export function formatPlainSetsReps(setsReps: string): string {
  const m = setsReps.match(/^([\d–]+)\s*×\s*([\d–]+)(.*)$/);
  if (!m) return setsReps;
  const [, sets, reps, suffix] = m;
  return `${sets} ronde · ${reps} kali${suffix ? ` ${suffix.trim()}` : ""}`;
}
export function toPlannedMove(
  move: MusculoMoveSpec,
  reduceLegSets: boolean,
): PlannedMove {
  const sr =
    reduceLegSets && move.adjustedSetsReps
      ? move.adjustedSetsReps
      : move.normalSetsReps;
  const setsMatch = sr.match(/^(\d+)/);
  const sets = setsMatch ? Number(setsMatch[1]) : 2;
  return {
    slug: move.slug,
    name: move.name,
    sets,
    reps: sr,
    rir: "2–3 RIR",
    tempo: move.tempo,
    cueId: move.cueId,
    muscles: move.muscles,
    phaseLabel: "Inti",
  };
}

export const MUSCULO_PLANS: Record<
  Exclude<MusculoPlanKey, "none">,
  MusculoPlanSpec
> = {
  A: {
    key: "A",
    title: "Beban A — Seluruh Tubuh, Fokus Kaki",
    subtitle: "Kerjakan gerakan utama (gerakan opsional boleh dilewati)",
    moves: [
      {
        name: "Squat",
        slug: "squat",
        cueId: "Turun terkontrol dengan dada tegak, dorong lantai melalui tengah telapak kaki.",
        tempo: "3-1-1",
        muscles: ["quadriceps", "gluteal"],
        normalSetsReps: "2–3 × 6–10",
        adjustedSetsReps: "1–2 × 6–10",
        equipment: "Smith machine atau dumbbell goblet squat",
        isLegMove: true,
      },
      {
        name: "Romanian deadlift",
        slug: "romanian-deadlift",
        cueId:
          "Berdiri pegang beban di depan paha, dorong pantat ke belakang sambil menjaga punggung tetap lurus (lutut sedikit ditekuk saja) sampai paha belakang terasa ketarik, lalu berdiri tegak lagi.",
        tempo: "3-1-1",
        muscles: ["hamstring", "gluteal", "lower-back"],
        normalSetsReps: "2–3 × 8–12",
        adjustedSetsReps: "1–2 × 8–12",
        equipment: "Dumbbell atau barbell",
        isLegMove: true,
      },
      {
        name: "Chest press",
        slug: "machine-chest-press",
        cueId: "Dorong pegangan mesin terkontrol ke depan, jaga bahu tetap menempel bantalan.",
        tempo: "2-1-1",
        muscles: ["chest", "triceps", "front-deltoids"],
        normalSetsReps: "2–3 × 8–12",
        equipment: "Mesin chest press atau dumbbell di bangku",
      },
      {
        name: "Lat pulldown",
        slug: "lat-pulldown",
        cueId: "Tarik palang ke dada atas, arahkan siku ke bawah tanpa mengayun badan.",
        tempo: "2-1-2",
        muscles: ["upper-back", "biceps"],
        normalSetsReps: "2–3 × 8–12",
        equipment: "Cable machine",
      },
      {
        name: "Hip abductor",
        slug: "hip-thrust",
        cueId: "Buka paha ke samping secara terkontrol tanpa menghentak pinggang.",
        tempo: "2-1-2",
        muscles: ["gluteal", "abductors"],
        normalSetsReps: "2 × 12–15",
        adjustedSetsReps: "1 × 12–15",
        equipment: "Mesin (opsional, jika tersedia)",
        isLegMove: true,
        optional: true,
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
        slug: "incline-bench-press",
        cueId: "Turunkan dumbbell terkontrol ke dada atas, dorong stabil tanpa mengunci siku.",
        tempo: "2-1-1",
        muscles: ["chest", "front-deltoids", "triceps"],
        normalSetsReps: "2–3 × 8–12",
        equipment: "Dumbbell + bangku incline",
      },
      {
        name: "Seated row",
        slug: "seated-row",
        cueId: "Tarik pegangan ke perut sambil merapatkan tulang belikat.",
        tempo: "2-1-2",
        muscles: ["upper-back", "biceps"],
        normalSetsReps: "2–3 × 8–12",
        equipment: "Cable machine atau mesin row",
      },
      {
        name: "Shoulder press",
        slug: "seated-dumbbell-press",
        cueId: "Sandarkan punggung rapat, dorong vertikal stabil tanpa melengkungkan pinggang.",
        tempo: "2-1-1",
        muscles: ["front-deltoids", "triceps"],
        normalSetsReps: "2 × 8–12",
        equipment: "Dumbbell atau mesin",
      },
      {
        name: "Face pull",
        slug: "face-pull",
        cueId: "Tarik tali ke arah dahi/pelipis sambil membuka siku ke samping.",
        tempo: "2-1-2",
        muscles: ["back-deltoids", "upper-back"],
        normalSetsReps: "2 × 12–15",
        equipment: "Cable machine",
      },
      {
        name: "Biceps curl",
        slug: "dumbbell-bench-press",
        cueId: "Kunci siku di samping tubuh, angkat beban terkontrol tanpa mengayun bahu.",
        tempo: "2-1-2",
        muscles: ["biceps"],
        normalSetsReps: "2 × 10–15",
        equipment: "Dumbbell atau kabel",
      },
      {
        name: "Triceps pushdown",
        slug: "tricep-pushdown",
        cueId: "Kunci siku di samping rusuk dan luruskan lengan penuh ke bawah.",
        tempo: "2-1-2",
        muscles: ["triceps"],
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
        slug: "leg-press",
        cueId: "Dorong platform merata dari tumit dan telapak kaki tanpa mengunci lutut keras.",
        tempo: "3-1-1",
        muscles: ["quadriceps", "gluteal"],
        normalSetsReps: "2 × 8–12",
        adjustedSetsReps: "1 × 8–12",
        equipment: "Mesin (fallback: DB goblet squat)",
        isLegMove: true,
      },
      {
        name: "Seated leg curl",
        slug: "seated-leg-curl",
        cueId: "Tekuk lutut penuh ke belakang dan tahan 1 detik sebelum kembali perlahan.",
        tempo: "2-1-2",
        muscles: ["hamstring"],
        normalSetsReps: "2 × 10–15",
        adjustedSetsReps: "1 × 10–15",
        equipment: "Mesin (fallback: DB RDL)",
        isLegMove: true,
      },
      {
        name: "Dumbbell bench press",
        slug: "dumbbell-bench-press",
        cueId: "Turunkan dumbbell terkontrol sejajar dada, dorong penuh.",
        tempo: "2-1-1",
        muscles: ["chest", "triceps"],
        normalSetsReps: "2 × 8–12",
        equipment: "Dumbbell + bangku",
      },
      {
        name: "One-arm dumbbell row",
        slug: "one-arm-dumbbell-row",
        cueId: "Tarik beban ke arah pinggul dan tahan 1 detik di puncak.",
        tempo: "2-1-2",
        muscles: ["upper-back", "biceps"],
        normalSetsReps: "2 × 8–12 / sisi",
        equipment: "Dumbbell + bangku",
      },
      {
        name: "Dead bug atau plank",
        slug: "dead-bug",
        cueId: "Tempelkan punggung bawah rapat ke lantai sepanjang gerakan.",
        tempo: "2-1-2",
        muscles: ["abs"],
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
        slug: "seated-row",
        cueId: "Tarik pegangan ringan ke perut dengan tempo santai dan napas teratur.",
        tempo: "2-1-2",
        muscles: ["upper-back", "biceps"],
        normalSetsReps: "2 × 10–12",
        equipment: "Cable machine atau mesin row",
      },
      {
        name: "Chest press ringan",
        slug: "machine-chest-press",
        cueId: "Dorong beban ringan dengan kontrol penuh tanpa memaksakan kegagalan.",
        tempo: "2-1-1",
        muscles: ["chest", "triceps"],
        normalSetsReps: "2 × 10–12",
        equipment: "Mesin chest press atau dumbbell",
      },
      {
        name: "Face pull",
        slug: "face-pull",
        cueId: "Tarik tali ke arah dahi dengan beban ringan untuk postur bahu.",
        tempo: "2-1-2",
        muscles: ["back-deltoids", "upper-back"],
        normalSetsReps: "2 × 12–15",
        equipment: "Cable machine",
      },
      {
        name: "Mobilitas pinggul & pergelangan",
        slug: "kneeling-hip-flexor-stretch",
        cueId: "Lakukan peregangan pinggul dan pergelangan kaki secara perlahan tanpa memaksa nyeri.",
        tempo: "3-2-3",
        muscles: ["gluteal", "calves"],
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
      treadmillGuidanceTitle = "Treadmill Wajib: Jalan Santai (20 mnt)";
      treadmillGuidanceDetail =
        "Jalan kaki santai di treadmill untuk melemaskan kaki yang sangat pegal tanpa memaksa sendi (atau pilih Rest untuk istirahat penuh).";
    } else if (opts.soreness === "segar" && thresholdEligible) {
      recommendedTreadmillType = "threshold";
      treadmillGuidanceTitle = "Treadmill Kualitas (Threshold · 36 mnt)";
      treadmillGuidanceDetail =
        "Latihan lari tempo stabil (agak ngos-ngosan tapi masih terkontrol, bukan sprint): 10 mnt pemanasan jalan/joging → 3 ronde (6 mnt lari stabil + 2 mnt jalan/joging pelan) → 4 mnt jalan pendinginan. Cukup 1×/minggu (kuota 0/1).";
    } else {
      recommendedTreadmillType = "easy";
      treadmillGuidanceTitle = "Treadmill Mudah (25 mnt)";
      const reason = !opts.runningFamiliar
        ? "Status terbiasa lari belum diaktifkan"
        : weeklyThresholdCount >= 1
          ? "Kuota Threshold minggu ini sudah terisi (1/1)"
          : hasRecentHardOrHeavyLegs48h
            ? "Ada sesi keras / kaki berat <48 jam"
            : "Kondisi kaki agak pegal";
      treadmillGuidanceDetail = `${reason} — jalan cepat atau lari pelan 25 mnt dengan napas santai (masih nyaman buat mengobrol).`;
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

export interface MusculoWeeklySlot {
  dayIndexMon0: number; // 0 = Sen .. 6 = Min
  status: "rest" | "light" | "gym";
  lightKind?: "jalan_santai" | "mobilitas" | "easy_run_5k";
  defaultDuration?: number;
  defaultRpe?: number;
  shortBadge: string;
  title: string;
  subtitle: string;
  planKey: Exclude<MusculoPlanKey, "none">;
  didStrength: boolean;
  defaultTreadmill: Exclude<MusculoTreadmillType, "vo2max_4x4">;
}

/**
 * Jadwal otomatis 1 minggu (Senin–Minggu) agar user tidak perlu memilih menu manual:
 * - Senin: Beban A (Seluruh Tubuh · Fokus Kaki)
 * - Selasa: Rest (Pemulihan)
 * - Rabu: Beban B (Tubuh Atas)
 * - Kamis: Easy Run 5K (Lari santai Zona 2, ~35 mnt)
 * - Jumat: Rest (Pemulihan)
 * - Sabtu: Beban C (Seluruh Tubuh Ringan)
 * - Minggu: Rest Penuh
 */
export function getRecommendedWeeklySlot(
  dateStr: string,
  _runningFamiliar: boolean,
): MusculoWeeklySlot {
  const dt = parseIsoDateUTC(dateStr);
  const utcDay = dt.getUTCDay(); // 0 Sun .. 6 Sat
  const dayIndexMon0 = utcDay === 0 ? 6 : utcDay - 1;

  switch (dayIndexMon0) {
    case 0:
      return {
        dayIndexMon0,
        status: "gym",
        shortBadge: "Beban A",
        title: "Jadwal Senin: Beban A (Fokus Kaki)",
        subtitle: "Sesi kekuatan utama tubuh bawah & dorong-tarik.",
        planKey: "A",
        didStrength: true,
        defaultTreadmill: "none",
      };
    case 1:
      return {
        dayIndexMon0,
        status: "rest",
        shortBadge: "Rest",
        title: "Jadwal Selasa: Rest & Pemulihan",
        subtitle: "Istirahat penuh setelah sesi kaki kemarin.",
        planKey: "B",
        didStrength: false,
        defaultTreadmill: "none",
      };
    case 2:
      return {
        dayIndexMon0,
        status: "gym",
        shortBadge: "Beban B",
        title: "Jadwal Rabu: Beban B (Tubuh Atas)",
        subtitle: "Fokus dada, punggung, bahu, dan lengan.",
        planKey: "B",
        didStrength: true,
        defaultTreadmill: "none",
      };
    case 3:
      return {
        dayIndexMon0,
        status: "light",
        lightKind: "easy_run_5k",
        defaultDuration: 35,
        defaultRpe: 5,
        shortBadge: "Easy 5K",
        title: "Jadwal Kamis: Easy Run 5K (~35 mnt)",
        subtitle:
          "Lari santai 5 km dengan napas nyaman (intensitas percakapan, RPE 4–5).",
        planKey: "upper_light",
        didStrength: false,
        defaultTreadmill: "easy",
      };
    case 4:
      return {
        dayIndexMon0,
        status: "rest",
        shortBadge: "Rest",
        title: "Jadwal Jumat: Rest & Pemulihan",
        subtitle: "Istirahat sebelum sesi Beban C akhir pekan.",
        planKey: "C",
        didStrength: false,
        defaultTreadmill: "none",
      };
    case 5:
      return {
        dayIndexMon0,
        status: "gym",
        shortBadge: "Beban C",
        title: "Jadwal Sabtu: Beban C (Seluruh Tubuh Ringan)",
        subtitle: "Variasi mesin & dumbbell dengan volume terkendali.",
        planKey: "C",
        didStrength: true,
        defaultTreadmill: "none",
      };
    default:
      return {
        dayIndexMon0,
        status: "rest",
        shortBadge: "Rest",
        title: "Jadwal Minggu: Rest Penuh",
        subtitle: "Pemulihan total menyambut minggu baru.",
        planKey: "A",
        didStrength: false,
        defaultTreadmill: "none",
      };
  }
}
