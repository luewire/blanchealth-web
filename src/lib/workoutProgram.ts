import type { Muscle } from "react-body-highlighter";
import type {
  DailySummary,
  WorkoutEquipment,
  WorkoutMode,
  WorkoutReadiness,
} from "@/lib/convexClient";

export type TrainingMode = "hybrid" | "strength_machines" | "running";
export type ExperienceLevel = "beginner" | "returning" | "regular";
export type IntervalVariant = "run_walk_1_1" | "norwegian_4x4";
export type SessionKind =
  | "machine_strength"
  | "easy_run"
  | "run_walk_intervals"
  | "norwegian_4x4"
  | "mobility"
  | "rest";
export type SessionStatus = "planned" | "completed" | "skipped" | "replaced";
export type PainReported = "none" | "mild" | "interfering";

export interface PlannedMove {
  slug: string;
  name: string;
  sets: number;
  reps: string;
  rir: string;
  tempo: string;
  cueId: string;
  muscles: Muscle[];
  phaseLabel?: "Pemanasan" | "Inti" | "Pendinginan";
  alternatives?: Array<{
    slug: string;
    name: string;
    cueId: string;
    muscles: Muscle[];
  }>;
}

export interface RunSegment {
  label: string;
  minutes: number;
  zone: "warmup" | "zone2" | "tempo" | "cooldown";
  rpe: string;
}

export interface IntervalTimerStep {
  label: string;
  durationSec: number;
  phase: "warmup" | "work" | "rest" | "cooldown";
  cue: string;
}

export interface PlannedSession {
  key: string;
  kind: SessionKind;
  title: string;
  shortTitle: string;
  modality: "strength" | "running" | "recovery" | "rest";
  durationMinutes: number;
  waterBonusMl: number;
  summaryId: string;
  hardSession: boolean;
  moves: PlannedMove[];
  runSegments?: RunSegment[];
  timerSteps?: IntervalTimerStep[];
}

export interface WeekDayPlan {
  localDate: string;
  weekdayIndex: number; // 0 = Sen .. 6 = Min
  dayShort: string; // Sn, Sl, Rb, Km, Jm, Sb, Mg
  dayMedium: string; // Sen, Sel, Rab...
  isToday: boolean;
  session: PlannedSession;
  status: SessionStatus;
  completed: boolean;
  completedSource?: string;
  readiness: WorkoutReadiness;
}

export const MODE_META: Record<
  WorkoutMode,
  {
    label: string;
    shortLabel: string;
    effectBadge: string;
    tagline: string;
  }
> = {
  hybrid: {
    label: "Campuran (Lari + Kekuatan)",
    shortLabel: "Campuran",
    effectBadge: "5 Hari Latihan · 2 Istirahat",
    tagline:
      "Kombinasi latihan kekuatan & lari santai + 1 sesi lari cepat mingguan (Lari-Jalan 1:1 atau Interval 4×4 Menit).",
  },
  strength: {
    label: "Fokus Otot (Kekuatan)",
    shortLabel: "Otot",
    effectBadge: "Kekuatan · 4–5 Hari Aktif",
    tagline:
      "Latihan kekuatan tubuh atas dan bawah dengan set & repetisi sesuai level, plus 2 hari istirahat.",
  },
  endurance: {
    label: "Fokus Lari",
    shortLabel: "Lari",
    effectBadge: "1 Sesi Cepat/Minggu · Santai",
    tagline:
      "Mayoritas lari santai (masih bisa mengobrol) + 1 sesi lari cepat mingguan & 2 hari istirahat.",
  },
};

export const EQUIPMENT_META: Record<
  WorkoutEquipment,
  { label: string; shortLabel: string }
> = {
  gym: { label: "Mesin Gym & Cable", shortLabel: "Mesin Gym" },
  dumbbell: { label: "Dumbbell Saja", shortLabel: "Dumbbell" },
  home: { label: "Rumah / Tanpa Alat", shortLabel: "Rumah" },
};

export function roundProtein5g(weightKg: number, multiplier = 1.6): number {
  const mult = Math.min(2.2, Math.max(1.4, multiplier));
  const raw = Math.min(220, Math.max(45, weightKg * mult));
  return Math.max(45, Math.round(raw / 5) * 5);
}

export function baselineWaterMl(
  weightKg: number,
  manualBackup?: number,
): number {
  const computed = Math.min(
    3800,
    Math.max(1800, Math.round((weightKg * 32) / 50) * 50),
  );
  return Math.max(manualBackup ?? 2000, computed);
}

export function computeSmoothedWeight(
  summaries: DailySummary[],
  latestKnownWeight?: { weightKg: number; localDate: string; source?: string } | null,
  anchorWeightKg?: number,
): { weightKg: number; sourceLabel: string } | null {
  const recentWeights = summaries
    .slice(-14)
    .map((s) => s.weightKg)
    .filter((w): w is number => typeof w === "number" && w >= 25 && w <= 300);

  if (recentWeights.length > 0) {
    const sorted = [...recentWeights].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const med =
      sorted.length % 2 === 1
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2;
    const rounded = Math.round(med * 10) / 10;
    return {
      weightKg: rounded,
      sourceLabel:
        recentWeights.length >= 2
          ? `Median ${recentWeights.length} timbangan terakhir`
          : "Timbangan perangkat terakhir",
    };
  }

  if (typeof anchorWeightKg === "number" && anchorWeightKg > 0) {
    return {
      weightKg: Math.round(anchorWeightKg * 10) / 10,
      sourceLabel: "Patokan berat tersimpan",
    };
  }

  if (latestKnownWeight && latestKnownWeight.weightKg > 0) {
    return {
      weightKg: Math.round(latestKnownWeight.weightKg * 10) / 10,
      sourceLabel: latestKnownWeight.localDate
        ? `Catatan ${latestKnownWeight.localDate}`
        : "Catatan terakhir",
    };
  }

  return null;
}

function machineUpperAMoves(eq: WorkoutEquipment, sets = 3): PlannedMove[] {
  if (eq === "gym") {
    return [
      {
        slug: "machine-chest-press",
        name: "Machine Chest Press",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Dorong pegangan mesin terkontrol ke depan, jaga bahu tetap menempel bantalan.",
        muscles: ["chest", "front-deltoids", "triceps"],
        alternatives: [
          {
            slug: "pec-deck",
            name: "Pec Deck Fly",
            cueId: "Rapatkan lengan di depan dada dengan siku sedikit menekuk.",
            muscles: ["chest", "front-deltoids"],
          },
          {
            slug: "bench-press",
            name: "Barbell Bench Press",
            cueId: "Turunkan bar terkontrol ke dada bawah, dorong penuh.",
            muscles: ["chest", "front-deltoids", "triceps"],
          },
        ],
      },
      {
        slug: "seated-row",
        name: "Seated Cable Row",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Tarik pegangan ke perut sambil merapatkan tulang belikat.",
        muscles: ["upper-back", "trapezius", "biceps"],
        alternatives: [
          {
            slug: "lat-pulldown",
            name: "Lat Pulldown (Cable)",
            cueId: "Tarik palang ke dada atas, arahkan siku ke lantai.",
            muscles: ["upper-back", "biceps", "back-deltoids"],
          },
          {
            slug: "barbell-row",
            name: "Barbell Bent-Over Row",
            cueId: "Jaga punggung netral ~45°, tarik siku ke arah pinggul.",
            muscles: ["upper-back", "trapezius", "biceps"],
          },
        ],
      },
      {
        slug: "machine-shoulder-press",
        name: "Machine Shoulder Press",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (2 RIR)",
        tempo: "2-0-2",
        cueId: "Sandarkan punggung rapat pada bantalan, dorong vertikal stabil.",
        muscles: ["front-deltoids", "triceps"],
        alternatives: [
          {
            slug: "cable-lateral-raise",
            name: "Cable Lateral Raise",
            cueId: "Angkat kabel ke samping sejajar bahu dengan siku rileks.",
            muscles: ["front-deltoids", "back-deltoids"],
          },
          {
            slug: "overhead-press",
            name: "Overhead Shoulder Press",
            cueId: "Kencangkan perut & dorong vertikal tanpa melengkungkan pinggang.",
            muscles: ["front-deltoids", "triceps", "trapezius"],
          },
        ],
      },
      {
        slug: "tricep-pushdown",
        name: "Cable Tricep Pushdown",
        sets,
        reps: "10–14 rep",
        rir: "Terkontrol",
        tempo: "2-1-2",
        cueId: "Kunci siku di samping rusuk dan luruskan lengan penuh ke bawah.",
        muscles: ["triceps"],
        alternatives: [
          {
            slug: "plank",
            name: "Forearm Plank",
            cueId: "Tarik tulang rusuk ke bawah dan jaga garis lurus tubuh.",
            muscles: ["abs", "obliques"],
          },
        ],
      },
    ];
  }
  if (eq === "dumbbell") {
    return [
      {
        slug: "dumbbell-bench-press",
        name: "Dumbbell Bench Press",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Turunkan dumbbell terkontrol sejajar dada, dorong penuh.",
        muscles: ["chest", "front-deltoids", "triceps"],
      },
      {
        slug: "one-arm-dumbbell-row",
        name: "One-Arm Dumbbell Row",
        sets,
        reps: "10–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Tarik beban ke arah pinggul dan tahan 1 detik di puncak.",
        muscles: ["upper-back", "biceps", "back-deltoids"],
      },
      {
        slug: "seated-dumbbell-press",
        name: "Seated Dumbbell Press",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (2 RIR)",
        tempo: "2-0-2",
        cueId: "Turunkan sejajar telinga secara perlahan sebelum mendorong naik.",
        muscles: ["front-deltoids", "triceps"],
      },
      {
        slug: "dead-bug",
        name: "Dead Bug Core",
        sets,
        reps: "10 rep/sisi",
        rir: "Terkontrol",
        tempo: "2-1-2",
        cueId: "Tempelkan punggung bawah rapat ke lantai sepanjang gerakan.",
        muscles: ["abs", "obliques"],
      },
    ];
  }
  return [
    {
      slug: "push-up",
      name: "Push-Up (atau Incline)",
      sets,
      reps: "8–15 rep",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Turunkan dada terkontrol, dorong penuh hingga belikat membuka.",
      muscles: ["chest", "front-deltoids", "triceps"],
    },
    {
      slug: "doorway-row",
      name: "Doorway / Towel Row",
      sets,
      reps: "10–15 rep",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Tarik dada mendekati tumpuan pintu/handuk dengan merapatkan belikat.",
      muscles: ["upper-back", "biceps", "back-deltoids"],
    },
    {
      slug: "pike-push-up",
      name: "Pike Push-Up",
      sets,
      reps: "8–12 rep",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Pinggul tinggi membentuk huruf V terbalik untuk bahu.",
      muscles: ["front-deltoids", "triceps", "trapezius"],
    },
    {
      slug: "plank",
      name: "Forearm Plank",
      sets,
      reps: "45 detik",
      rir: "Terkontrol",
      tempo: "Tahan",
      cueId: "Kencangkan perut sambil menjaga napas teratur.",
      muscles: ["abs", "obliques"],
    },
  ];
}

function machineLowerAMoves(eq: WorkoutEquipment, sets = 3): PlannedMove[] {
  if (eq === "gym") {
    return [
      {
        slug: "leg-press",
        name: "Leg Press Machine",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "3-1-1",
        cueId: "Dorong platform merata dari tumit dan telapak kaki tanpa mengunci lutut keras.",
        muscles: ["quadriceps", "gluteal"],
        alternatives: [
          {
            slug: "hack-squat",
            name: "Hack Squat Machine",
            cueId: "Turun terkontrol dengan punggung rata menempel bantalan mesin.",
            muscles: ["quadriceps", "gluteal"],
          },
          {
            slug: "squat",
            name: "Barbell Back Squat",
            cueId: "Turun terkontrol hingga paha minimal sejajar lantai.",
            muscles: ["quadriceps", "gluteal", "adductor"],
          },
        ],
      },
      {
        slug: "seated-leg-curl",
        name: "Seated Leg Curl Machine",
        sets,
        reps: "10–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Tarik tumit ke belakang penuh dan tahan 1 detik sebelum kembali perlahan.",
        muscles: ["hamstring"],
        alternatives: [
          {
            slug: "romanian-deadlift",
            name: "Romanian Deadlift",
            cueId: "Dorong pinggul ke belakang hingga hamstring meregang.",
            muscles: ["hamstring", "gluteal", "lower-back"],
          },
        ],
      },
      {
        slug: "leg-extension",
        name: "Leg Extension Machine",
        sets,
        reps: "10–15 rep",
        rir: "Usaha opsional (2 RIR)",
        tempo: "2-1-2",
        cueId: "Luruskan lutut penuh di puncak dan turunkan beban perlahan.",
        muscles: ["quadriceps"],
        alternatives: [
          {
            slug: "walking-lunge",
            name: "Walking Lunge",
            cueId: "Langkah stabil, dorong naik menggunakan tumit kaki depan.",
            muscles: ["quadriceps", "gluteal"],
          },
        ],
      },
      {
        slug: "standing-calf-raise",
        name: "Calf Raise Machine",
        sets,
        reps: "12–15 rep",
        rir: "Terkontrol",
        tempo: "2-1-2",
        cueId: "Tahan 1 detik di puncak jinjit dan regangkan penuh di bawah.",
        muscles: ["calves"],
      },
    ];
  }
  if (eq === "dumbbell") {
    return [
      {
        slug: "goblet-squat",
        name: "Dumbbell Goblet Squat",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "3-1-1",
        cueId: "Pegang dumbbell rapat di depan dada, dada tegak dan turun dalam.",
        muscles: ["quadriceps", "gluteal"],
      },
      {
        slug: "dumbbell-romanian-deadlift",
        name: "Dumbbell Romanian Deadlift",
        sets,
        reps: "10–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "3-1-1",
        cueId: "Engsel di pinggul dengan punggung rata, rasakan tarikan paha belakang.",
        muscles: ["hamstring", "gluteal", "lower-back"],
      },
      {
        slug: "walking-lunge",
        name: "Dumbbell Walking Lunge",
        sets,
        reps: "10 rep/kaki",
        rir: "Terkontrol",
        tempo: "2-0-2",
        cueId: "Jaga torso stabil agar glutes & paha depan aktif.",
        muscles: ["quadriceps", "gluteal"],
      },
      {
        slug: "calf-raise",
        name: "Dumbbell Calf Raise",
        sets,
        reps: "12–15 rep",
        rir: "Terkontrol",
        tempo: "2-1-2",
        cueId: "Rentang gerak penuh untuk memperkuat betis.",
        muscles: ["calves"],
      },
    ];
  }
  return [
    {
      slug: "squat",
      name: "Tempo Bodyweight Squat",
      sets,
      reps: "12–18 rep",
      rir: "Terkontrol",
      tempo: "3-1-1",
      cueId: "Turun perlahan 3 detik dan tahan 1 detik di posisi bawah.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "glute-bridge-march",
      name: "Glute Bridge March",
      sets,
      reps: "12 rep/sisi",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Kunci pinggul tetap sejajar tanpa turun saat mengangkat kaki.",
      muscles: ["gluteal", "hamstring", "abs"],
    },
    {
      slug: "walking-lunge",
      name: "Reverse / Walking Lunge",
      sets,
      reps: "12 rep/kaki",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Kontrol lutut belakang mendekati lantai tanpa membentur.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "single-leg-calf-raise",
      name: "Single-Leg Calf Raise",
      sets,
      reps: "12–15 rep/kaki",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Berpegangan ringan pada dinding, jinjit maksimal.",
      muscles: ["calves"],
    },
  ];
}

function machineFullBodyMoves(
  eq: WorkoutEquipment,
  variant: "A" | "B",
  sets = 3,
): PlannedMove[] {
  if (eq === "gym") {
    if (variant === "A") {
      return [
        {
          slug: "leg-press",
          name: "Leg Press Machine",
          sets,
          reps: "8–12 rep",
          rir: "Usaha opsional (2 RIR)",
          tempo: "2-1-2",
          cueId: "Dorong platform dengan kontrol penuh, cocok untuk menjaga kaki tetap segar.",
          muscles: ["quadriceps", "gluteal"],
          alternatives: [
            {
              slug: "hack-squat",
              name: "Hack Squat Machine",
              cueId: "Turun terkontrol dengan punggung menempel bantalan.",
              muscles: ["quadriceps", "gluteal"],
            },
          ],
        },
        {
          slug: "machine-chest-press",
          name: "Machine Chest Press",
          sets,
          reps: "8–12 rep",
          rir: "Usaha opsional (1–2 RIR)",
          tempo: "2-1-2",
          cueId: "Dorong stabil ke depan dan kontrol fase kembali.",
          muscles: ["chest", "front-deltoids", "triceps"],
          alternatives: [
            {
              slug: "pec-deck",
              name: "Pec Deck Fly",
              cueId: "Rapatkan lengan di depan dada secara terkontrol.",
              muscles: ["chest", "front-deltoids"],
            },
          ],
        },
        {
          slug: "seated-row",
          name: "Seated Cable Row",
          sets,
          reps: "10–12 rep",
          rir: "Usaha opsional (1–2 RIR)",
          tempo: "2-1-2",
          cueId: "Tarik ke arah perut atas dan rapatkan tulang belikat.",
          muscles: ["upper-back", "biceps", "trapezius"],
          alternatives: [
            {
              slug: "lat-pulldown",
              name: "Lat Pulldown (Cable)",
              cueId: "Tarik palang ke dada atas dengan bahu turun rileks.",
              muscles: ["upper-back", "biceps"],
            },
          ],
        },
        {
          slug: "plank",
          name: "Core / Forearm Plank",
          sets,
          reps: "45 detik",
          rir: "Terkontrol",
          tempo: "Tahan",
          cueId: "Kencangkan perut & jaga garis lurus kepala–tumit.",
          muscles: ["abs", "obliques"],
        },
      ];
    }
    return [
      {
        slug: "seated-leg-curl",
        name: "Seated Leg Curl Machine",
        sets,
        reps: "10–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Tekuk lutut penuh ke belakang untuk menguatkan hamstring.",
        muscles: ["hamstring"],
        alternatives: [
          {
            slug: "leg-extension",
            name: "Leg Extension Machine",
            cueId: "Luruskan lutut penuh di puncak gerakan.",
            muscles: ["quadriceps"],
          },
        ],
      },
      {
        slug: "lat-pulldown",
        name: "Lat Pulldown (Cable)",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (1–2 RIR)",
        tempo: "2-1-2",
        cueId: "Tarik palang ke dada atas, kontrol fase naik.",
        muscles: ["upper-back", "biceps", "back-deltoids"],
        alternatives: [
          {
            slug: "face-pull",
            name: "Cable Face Pull",
            cueId: "Tarik tali ke arah dahi untuk kesehatan bahu belakang.",
            muscles: ["back-deltoids", "trapezius", "upper-back"],
          },
        ],
      },
      {
        slug: "machine-shoulder-press",
        name: "Machine Shoulder Press",
        sets,
        reps: "8–12 rep",
        rir: "Usaha opsional (2 RIR)",
        tempo: "2-0-2",
        cueId: "Dorong vertikal stabil dengan punggung menempel bantalan.",
        muscles: ["front-deltoids", "triceps"],
        alternatives: [
          {
            slug: "cable-lateral-raise",
            name: "Cable Lateral Raise",
            cueId: "Angkat kabel ke samping sejajar bahu.",
            muscles: ["front-deltoids", "back-deltoids"],
          },
        ],
      },
      {
        slug: "standing-calf-raise",
        name: "Calf Raise Machine",
        sets,
        reps: "12–15 rep",
        rir: "Terkontrol",
        tempo: "2-1-2",
        cueId: "Rentang gerak penuh di pergelangan kaki.",
        muscles: ["calves"],
      },
    ];
  }
  // Fallback Dumbbell / Rumah
  return variant === "A" ? machineUpperAMoves(eq, sets) : machineLowerAMoves(eq, sets);
}

function buildIntervalSteps(
  rounds: number,
  workSec: number,
  restSec: number,
  workLabel: string,
  restLabel: string,
  workCue: string,
  warmupMin = 10,
  cooldownMin = 5,
): IntervalTimerStep[] {
  const steps: IntervalTimerStep[] = [
    {
      label: `Pemanasan (${warmupMin} mnt)`,
      durationSec: warmupMin * 60,
      phase: "warmup",
      cue: "Jalan cepat / jog sangat ringan + ayunan kaki dinamis.",
    },
  ];
  for (let i = 1; i <= rounds; i++) {
    steps.push({
      label: `Putaran ${i}/${rounds} · ${workLabel}`,
      durationSec: workSec,
      phase: "work",
      cue: workCue,
    });
    steps.push({
      label: `Putaran ${i}/${rounds} · ${restLabel}`,
      durationSec: restSec,
      phase: "rest",
      cue: "Turunkan napas secara terkontrol sebelum putaran berikutnya.",
    });
  }
  steps.push({
    label: `Pendinginan (${cooldownMin} mnt)`,
    durationSec: cooldownMin * 60,
    phase: "cooldown",
    cue: "Jalan santai 5–10 menit lalu regangkan betis.",
  });
  return steps;
}

/**
 * Sesi lari kualitas berdasarkan pilihan varian (`run_walk_1_1` atau `norwegian_4x4`)
 * serta tingkat pengalaman (`beginner` / `returning` / `regular`).
 */
export function buildQualityRunSession(
  variant: IntervalVariant,
  experience: ExperienceLevel,
  lowImpact: boolean,
  hasInterferingPain: boolean,
): PlannedSession {
  const slug = lowImpact ? "cycling" : "running";

  if (experience === "beginner" || experience === "returning" || hasInterferingPain) {
    return {
      key: "run_easy_beginner",
      kind: "easy_run",
      title: hasInterferingPain
        ? "Lari Mudah / Jalan (Opsi Aman)"
        : "Lari / Jalan Mudah (Pemula & Kembali)",
      shortTitle: "Easy 20m",
      modality: "running",
      durationMinutes: 28,
      waterBonusMl: 350,
      hardSession: false,
      summaryId: hasInterferingPain
        ? "Keluhan nyeri dilaporkan — sesi keras ditunda. Pilih jalan santai/lari mudah atau hentikan bila nyeri menetap."
        : "Pengguna pemula/kembali memulai dengan lari/jalan mudah (talk-test) dan menunda interval keras.",
      runSegments: [
        { label: "Pemanasan", minutes: 5, zone: "warmup", rpe: "RPE 2" },
        { label: "Lari/Jalan Mudah", minutes: 18, zone: "zone2", rpe: "RPE 3–4" },
        { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
      ],
      timerSteps: buildIntervalSteps(
        6,
        60,
        120,
        "Jog Sangat Ringan",
        "Jalan Santai",
        "Pertahankan talk-test nyaman; boleh berhenti atau ganti jalan penuh kapan saja.",
        5,
        5,
      ),
      moves: [
        {
          slug: "leg-swings-stretch",
          name: "Dynamic Leg Swings",
          sets: 1,
          reps: "10 ayunan/kaki",
          rir: "Pemanasan",
          tempo: "Dinamis",
          cueId: "Ayunkan kaki depan-belakang bertahap untuk membuka pinggul.",
          muscles: ["hamstring", "gluteal"],
          phaseLabel: "Pemanasan",
        },
        {
          slug,
          name: "Lari / Jalan Mudah (6× 1m jog / 2m jalan)",
          sets: 6,
          reps: "1m jog / 2m jalan",
          rir: "Talk-Test Nyaman",
          tempo: "Ritme Stabil",
          cueId: "Jaga usaha ringan dan terkendali.",
          muscles: ["quadriceps", "hamstring", "calves", "gluteal"],
          phaseLabel: "Inti",
        },
        {
          slug: "wall-calf-stretch",
          name: "Wall Calf Stretch",
          sets: 1,
          reps: "30 detik/sisi",
          rir: "Pendinginan",
          tempo: "Tahan",
          cueId: "Regangkan betis & Achilles setelah jalan pendinginan.",
          muscles: ["calves"],
          phaseLabel: "Pendinginan",
        },
      ],
    };
  }

  if (variant === "norwegian_4x4") {
    return {
      key: "quality_norwegian_4x4",
      kind: "norwegian_4x4",
      title: "Interval 4×4 Menit",
      shortTitle: "Interval 4×4",
      modality: "running",
      durationMinutes: 43,
      waterBonusMl: 600,
      hardSession: true,
      summaryId:
        "4 × 4 menit lari cepat terkendali (usaha 8/10, bukan sprint) diselingi 3 menit jalan/joging santai.",
      runSegments: [
        { label: "Pemanasan", minutes: 10, zone: "warmup", rpe: "Santai (2–3/10)" },
        { label: "4×4 Cepat", minutes: 16, zone: "tempo", rpe: "Usaha 8/10" },
        { label: "3m Pulih×3", minutes: 9, zone: "zone2", rpe: "Ringan (3/10)" },
        { label: "Pendinginan", minutes: 8, zone: "cooldown", rpe: "Santai (2/10)" },
      ],
      timerSteps: buildIntervalSteps(
        4,
        240,
        180,
        "Kerja 4m (Keras Terkendali)",
        "Pemulihan Aktif 3m",
        "Keras tetapi terkendali (~RPE 8/10), tidak bergantung hanya pada angka HR wearable.",
        10,
        5,
      ),
      moves: [
        {
          slug: "leg-swings-stretch",
          name: "Pemanasan 10m + Leg Swings",
          sets: 1,
          reps: "10 mnt + 10 ayunan",
          rir: "Pemanasan",
          tempo: "Dinamis",
          cueId: "10 menit jalan cepat/jog ringan agar jantung siap naik bertahap.",
          muscles: ["hamstring", "gluteal", "quadriceps"],
          phaseLabel: "Pemanasan",
        },
        {
          slug,
          name: "Interval 4×4 Menit (4 × 4 mnt / 3 mnt pulih)",
          sets: 4,
          reps: "4m cepat / 3m jog ringan",
          rir: "Usaha 8/10 (Terkendali)",
          tempo: "Ritme Stabil",
          cueId: "Jaga usaha keras tetapi terkendali (tidak perlu sprint); akhiri bila bentuk lari memburuk.",
          muscles: ["quadriceps", "hamstring", "calves", "gluteal"],
          phaseLabel: "Inti",
        },
        {
          slug: "wall-calf-stretch",
          name: "Pendinginan + Calf Stretch",
          sets: 1,
          reps: "5–10m jalan + 30d",
          rir: "Pendinginan",
          tempo: "Tahan",
          cueId: "Turunkan napas bertahap dengan jalan kaki lalu regangkan betis.",
          muscles: ["calves"],
          phaseLabel: "Pendinginan",
        },
      ],
    };
  }

  // Pilihan Interval 1:1 (`run_walk_1_1`)
  const rounds = 6;
  return {
    key: "quality_interval_1_1",
    kind: "run_walk_intervals",
    title: `Lari-Jalan 1:1 (${rounds} Putaran)`,
    shortTitle: `Lari-Jalan ×${rounds}`,
    modality: "running",
    durationMinutes: 15 + rounds * 2,
    waterBonusMl: 500,
    hardSession: true,
    summaryId:
      "1 menit lari cepat terkendali (bukan sprint maksimal) + 1 menit jalan pemulihan. Opsi interval terstruktur; paling banyak 1 sesi keras per minggu.",
    runSegments: [
      { label: "Pemanasan", minutes: 10, zone: "warmup", rpe: "Santai (2–3/10)" },
      { label: `Cepat ×${rounds}`, minutes: rounds, zone: "tempo", rpe: "Usaha 7/10" },
      { label: `Jalan ×${rounds}`, minutes: rounds, zone: "zone2", rpe: "Santai (2/10)" },
      { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "Santai (2/10)" },
    ],
    timerSteps: buildIntervalSteps(
      rounds,
      60,
      60,
      "Cepat Terkendali (RPE 7/10)",
      "Jalan Pemulihan",
      "1 menit cepat terkendali, bukan sprint maksimal.",
      10,
      5,
    ),
    moves: [
      {
        slug: "leg-swings-stretch",
        name: "Pemanasan 10m + Leg Swings",
        sets: 1,
        reps: "10 mnt + 10 ayunan",
        rir: "Pemanasan",
        tempo: "Dinamis",
        cueId: "10 menit jalan cepat/jog sangat ringan + ayunan kaki dinamis.",
        muscles: ["hamstring", "gluteal", "quadriceps"],
        phaseLabel: "Pemanasan",
      },
      {
        slug,
        name: `Lari-Jalan 1:1 (${rounds} Putaran)`,
        sets: rounds,
        reps: "1m cepat / 1m jalan",
        rir: "Usaha 7/10 (Terkontrol)",
        tempo: "Ritme Stabil",
        cueId: "Cepat terkendali, bukan sprint maksimal; jaga postur tetap tegak.",
        muscles: ["quadriceps", "hamstring", "calves", "gluteal"],
        phaseLabel: "Inti",
      },
      {
        slug: "wall-calf-stretch",
        name: "Pendinginan 5–10m + Calf Stretch",
        sets: 1,
        reps: "5m jalan + 30d/sisi",
        rir: "Pendinginan",
        tempo: "Tahan",
        cueId: "Jalan santai 5–10 menit lalu regangkan betis.",
        muscles: ["calves"],
        phaseLabel: "Pendinginan",
      },
    ],
  };
}

function easyRunSession(
  durationLabel: string,
  durationMins: number,
  lowImpact: boolean,
  shortTitle: string,
  title: string,
): PlannedSession {
  const slug = lowImpact ? "treadmill-incline-walk" : "running";
  return {
    key: `easy_${durationMins}`,
    kind: "easy_run",
    title: lowImpact ? `${title} (Low-Impact)` : title,
    shortTitle: lowImpact ? "Kardio Z2" : shortTitle,
    modality: "running",
    durationMinutes: durationMins + 10,
    waterBonusMl: durationMins >= 30 ? 450 : 350,
    hardSession: false,
    summaryId:
      "Blok steady berbasis talk-test / RPE ringan (masih bisa mengobrol nyaman), tanpa syarat pace atau zona wearable.",
    runSegments: [
      { label: "Pemanasan", minutes: 5, zone: "warmup", rpe: "RPE 2" },
      { label: "Steady Easy", minutes: durationMins, zone: "zone2", rpe: "Talk-Test" },
      { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
    ],
    timerSteps: buildIntervalSteps(
      1,
      durationMins * 60,
      60,
      "Lari Mudah (Talk-Test)",
      "Jalan Santai",
      "Jaga intensitas ringan agar bisa mengobrol dengan nyaman.",
      5,
      5,
    ),
    moves: [
      {
        slug: "leg-swings-stretch",
        name: "Dynamic Leg Swings",
        sets: 1,
        reps: "10 ayunan/kaki",
        rir: "Pemanasan",
        tempo: "Dinamis",
        cueId: "Ayunkan kaki depan-belakang bertahap untuk membuka pinggul.",
        muscles: ["hamstring", "gluteal"],
        phaseLabel: "Pemanasan",
      },
      {
        slug,
        name: lowImpact ? "Jalan Incline / Sepeda" : `Lari Mudah (${durationLabel})`,
        sets: 1,
        reps: durationLabel,
        rir: "Talk-Test (RPE 3–4)",
        tempo: "Ritme Stabil",
        cueId: "Pertahankan pace santai & nyaman.",
        muscles: ["quadriceps", "hamstring", "calves", "gluteal"],
        phaseLabel: "Inti",
      },
      {
        slug: "wall-calf-stretch",
        name: "Wall Calf Stretch",
        sets: 1,
        reps: "30 detik/sisi",
        rir: "Pendinginan",
        tempo: "Tahan",
        cueId: "Regangkan betis & Achilles setelah selesai.",
        muscles: ["calves"],
        phaseLabel: "Pendinginan",
      },
    ],
  };
}

export function recoveryMobilityMoves(): PlannedMove[] {
  return [
    {
      slug: "cat-cow-stretch",
      name: "Mobilitas Punggung Bawah",
      sets: 2,
      reps: "8 siklus napas",
      rir: "Ringan",
      tempo: "3-1-3",
      cueId: "Sinkronkan gerakan punggung dengan tarikan dan embusan napas panjang.",
      muscles: ["upper-back", "lower-back", "abs"],
    },
    {
      slug: "worlds-greatest-stretch",
      name: "World's Greatest Stretch",
      sets: 2,
      reps: "5 rep/sisi",
      rir: "Ringan",
      tempo: "2-1-2",
      cueId: "Buka panggul dan bahu perlahan tanpa memaksa rasa nyeri.",
      muscles: ["gluteal", "hamstring", "upper-back"],
    },
    {
      slug: "kneeling-hip-flexor-stretch",
      name: "Hip Flexor & Lat Stretch",
      sets: 2,
      reps: "30 detik/sisi",
      rir: "Ringan",
      tempo: "Tahan",
      cueId: "Melepas ketegangan pinggul akibat duduk atau berlari.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "childs-pose",
      name: "Child's Pose / Kneeling Stretch",
      sets: 1,
      reps: "60 detik",
      rir: "Relaksasi",
      tempo: "Tahan",
      cueId: "Fokus napas panjang untuk relaksasi.",
      muscles: ["lower-back", "upper-back"],
    },
  ];
}

/**
 * Mengikuti tepat Section 4 `model-data-metode-latihan-blanchealth.md`:
 * 7 hari kalender, 5 hari aktif + 2 hari istirahat (Senin=0 .. Minggu=6).
 */
export function plannedSessionForWeekday(
  weekdayIdx: number, // 0=Sen .. 6=Min
  opts: {
    mode: WorkoutMode;
    equipment: WorkoutEquipment;
    daysPerWeek: number;
    preferLowImpact: boolean;
    readiness: WorkoutReadiness;
    intervalVariant?: IntervalVariant;
    experience?: ExperienceLevel;
    hasPainFlag?: boolean;
  },
): PlannedSession {
  const {
    mode,
    equipment,
    preferLowImpact,
    readiness,
    intervalVariant = "run_walk_1_1",
    experience = "regular",
    hasPainFlag = false,
  } = opts;

  const baseSets = experience === "beginner" || experience === "returning" ? 2 : 3;
  let base: PlannedSession;

  if (mode === "hybrid") {
    // Hybrid (lari + mesin): Sen Istirahat, Sel Mesin FB A, Rab Lari Mudah, Kam Mesin FB B, Jum Istirahat, Sab Sesi Kualitas, Min Lari Mudah Singkat
    if (weekdayIdx === 1) {
      base = {
        key: "hybrid_machine_a",
        kind: "machine_strength",
        title: "Latihan Tubuh Penuh A",
        shortTitle: "Latihan A",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 400,
        hardSession: false,
        summaryId:
          "Sesi mesin gym full body (Leg Press, Chest Press, Seated Row, Core) — gerakan dapat ditukar ke mesin sejenis.",
        moves: machineFullBodyMoves(equipment, "A", baseSets),
      };
    } else if (weekdayIdx === 2) {
      base = easyRunSession(
        "25–30 menit",
        28,
        preferLowImpact,
        "Lari Santai",
        "Lari Santai (Masih Bisa Mengobrol)",
      );
    } else if (weekdayIdx === 3) {
      base = {
        key: "hybrid_machine_b",
        kind: "machine_strength",
        title: "Latihan Tubuh Penuh B",
        shortTitle: "Latihan B",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 400,
        hardSession: false,
        summaryId:
          "Sesi mesin gym ke-2 (Leg Curl, Lat Pulldown, Shoulder Press, Calf Raise) menjaga beban tetap mudah dipulihkan.",
        moves: machineFullBodyMoves(equipment, "B", baseSets),
      };
    } else if (weekdayIdx === 5) {
      base = buildQualityRunSession(
        intervalVariant,
        experience,
        preferLowImpact,
        hasPainFlag,
      );
    } else if (weekdayIdx === 6) {
      base = easyRunSession(
        "20–25 menit",
        22,
        preferLowImpact,
        "Lari Ringan",
        "Lari Santai Singkat / Pemulihan Aktif",
      );
    } else {
      // Senin (0) & Jumat (4) = 2 Hari Istirahat
      base = {
        key: "rest_day",
        kind: "rest",
        title: "Hari Istirahat",
        shortTitle: "Istirahat",
        modality: "rest",
        durationMinutes: 0,
        waterBonusMl: 0,
        hardSession: false,
        summaryId:
          "Satu siklus berisi 5 hari latihan dan 2 hari istirahat. Gunakan hari ini untuk pulih.",
        moves: recoveryMobilityMoves(),
      };
    }
  } else if (mode === "strength") {
    // Fokus Otot (mesin gym): Sen Istirahat, Sel Upper A, Rab Lower A, Kam Pemulihan Aktif, Jum Upper B, Sab Lower B, Min Istirahat
    if (weekdayIdx === 1) {
      base = {
        key: "str_machine_upper_a",
        kind: "machine_strength",
        title: "Mesin Upper A",
        shortTitle: "Upper A",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 400,
        hardSession: false,
        summaryId:
          "Sesi mesin tubuh atas (Chest Press, Seated Row, Shoulder Press, Tricep). Tidak wajib mencapai gagal otot.",
        moves: machineUpperAMoves(equipment, baseSets),
      };
    } else if (weekdayIdx === 2) {
      base = {
        key: "str_machine_lower_a",
        kind: "machine_strength",
        title: "Mesin Lower A",
        shortTitle: "Lower A",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 450,
        hardSession: false,
        summaryId:
          "Sesi mesin tubuh bawah (Leg Press, Seated Leg Curl, Leg Extension, Calf Raise).",
        moves: machineLowerAMoves(equipment, baseSets),
      };
    } else if (weekdayIdx === 3) {
      base = {
        key: "str_active_mobility",
        kind: "mobility",
        title: "Pemulihan Aktif / Mobilitas Ringan",
        shortTitle: "Mobilitas",
        modality: "recovery",
        durationMinutes: 15,
        waterBonusMl: 150,
        hardSession: false,
        summaryId:
          "Sesi ringan untuk menjaga kelenturan sendi di antara jadwal Upper/Lower.",
        moves: recoveryMobilityMoves(),
      };
    } else if (weekdayIdx === 4) {
      base = {
        key: "str_machine_upper_b",
        kind: "machine_strength",
        title: "Mesin Upper B",
        shortTitle: "Upper B",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 400,
        hardSession: false,
        summaryId:
          "Variasi tarik-dorong mesin & cable (Lat Pulldown, Machine Shoulder Press, Face Pull).",
        moves: machineFullBodyMoves(equipment, "B", baseSets),
      };
    } else if (weekdayIdx === 5) {
      base = {
        key: "str_machine_lower_b",
        kind: "machine_strength",
        title: "Mesin Lower B",
        shortTitle: "Lower B",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 450,
        hardSession: false,
        summaryId:
          "Penguatan paha depan, hamstring, dan betis berbasis mesin untuk distribusi volume mingguan.",
        moves: machineLowerAMoves(equipment, baseSets),
      };
    } else {
      // Senin (0) & Minggu (6) = 2 Hari Istirahat
      base = {
        key: "rest_day",
        kind: "rest",
        title: "Hari Istirahat",
        shortTitle: "Istirahat",
        modality: "rest",
        durationMinutes: 0,
        waterBonusMl: 0,
        hardSession: false,
        summaryId:
          "Hari istirahat (2 hari per siklus 7 hari). Penuhi kebutuhan protein harian untuk pemulihan.",
        moves: recoveryMobilityMoves(),
      };
    }
  } else {
    // Fokus Lari: Sen Istirahat, Sel Lari Mudah, Rab Mobilitas Ringan, Kam Sesi Kualitas (1:1 atau 4x4), Jum Istirahat, Sab Lari Mudah, Min Lari Mudah Singkat
    if (weekdayIdx === 1) {
      base = easyRunSession(
        "25–30 menit",
        28,
        false,
        "Easy 28m",
        "Lari Mudah (Talk-Test)",
      );
    } else if (weekdayIdx === 2) {
      base = {
        key: "run_mobility",
        kind: "mobility",
        title: "Pemulihan Aktif / Mobilitas Ringan",
        shortTitle: "Mobilitas",
        modality: "recovery",
        durationMinutes: 15,
        waterBonusMl: 150,
        hardSession: false,
        summaryId:
          "Peregangan ringan pinggul & betis sebelum sesi kualitas Kamis.",
        moves: recoveryMobilityMoves(),
      };
    } else if (weekdayIdx === 3) {
      base = buildQualityRunSession(
        intervalVariant,
        experience,
        false,
        hasPainFlag,
      );
    } else if (weekdayIdx === 5) {
      base = easyRunSession(
        "25–35 menit",
        32,
        false,
        "Easy 32m",
        "Lari Mudah Akhir Pekan",
      );
    } else if (weekdayIdx === 6) {
      base = easyRunSession(
        "20–25 menit",
        22,
        false,
        "Easy 22m",
        "Lari Mudah Singkat / Aktivitas Ringan",
      );
    } else {
      // Senin (0) & Jumat (4) = 2 Hari Istirahat
      base = {
        key: "rest_day",
        kind: "rest",
        title: "Hari Istirahat",
        shortTitle: "Istirahat",
        modality: "rest",
        durationMinutes: 0,
        waterBonusMl: 0,
        hardSession: false,
        summaryId:
          "Hari istirahat menjaga dua sesi keras tidak berurutan (5 hari aktif + 2 istirahat).",
        moves: recoveryMobilityMoves(),
      };
    }
  }

  if (base.modality === "rest" || readiness === "full") {
    return base;
  }

  if (readiness === "light") {
    if (base.modality === "running") {
      return easyRunSession(
        "20–25 menit",
        22,
        preferLowImpact,
        "Ringan 22m",
        `${base.title} · Diubah ke Lari Mudah`,
      );
    }
    return {
      ...base,
      title: `${base.title} · Versi Ringan`,
      durationMinutes: Math.max(20, Math.round(base.durationMinutes * 0.75)),
      waterBonusMl: Math.max(200, Math.round(base.waterBonusMl * 0.75)),
      summaryId: "Set dikurangi agar tetap nyaman tanpa memaksakan kelelahan.",
      moves: base.moves.map((m) =>
        m.sets > 2 ? { ...m, sets: m.sets - 1 } : m,
      ),
    };
  }

  return {
    key: `${base.key}_recovery`,
    kind: "mobility",
    title: "Istirahat & Mobilitas Ringan (15 mnt)",
    shortTitle: "Pulih",
    modality: "recovery",
    durationMinutes: 15,
    waterBonusMl: 150,
    hardSession: false,
    summaryId:
      "Melewatkan atau mengganti sesi tidak memutus streak — istirahat atau lakukan mobilitas ringan hari ini.",
    moves: recoveryMobilityMoves(),
  };
}

const DAY_SHORT = ["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"];
const DAY_MEDIUM = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildWeekSchedule(
  anchorDateStr: string,
  opts: {
    mode: WorkoutMode;
    equipment: WorkoutEquipment;
    daysPerWeek: number;
    preferLowImpact: boolean;
    intervalVariant?: IntervalVariant;
    experience?: ExperienceLevel;
    hasPainFlag?: boolean;
  },
  summaries: DailySummary[],
  localReadinessByDate: Record<string, WorkoutReadiness>,
  localStatusByDate: Record<string, SessionStatus | undefined>,
): {
  days: WeekDayPlan[];
  completedSessions: number;
  plannedSessions: number;
} {
  const baseDate = new Date(`${anchorDateStr}T00:00:00`);
  const validBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const monOffset = (validBase.getDay() + 6) % 7;
  const monday = new Date(validBase);
  monday.setDate(validBase.getDate() - monOffset);

  const byDate = new Map(summaries.map((s) => [s.localDate, s]));
  const days: WeekDayPlan[] = [];
  let completedSessions = 0;
  let plannedSessions = 0;

  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const dStr = formatDateISO(cur);
    const sum = byDate.get(dStr);
    const savedReadiness = (sum?.workoutReadinessChoice ?? "full") as WorkoutReadiness;
    const readiness: WorkoutReadiness =
      localReadinessByDate[dStr] ??
      (savedReadiness === "light" || savedReadiness === "recovery"
        ? savedReadiness
        : "full");

    const session = plannedSessionForWeekday(i, {
      ...opts,
      readiness,
    });

    // Data rencana dan data pelaksanaan dipisah:
    // Wearable tidak otomatis menimpa status program pada model ini.
    const savedStatus = sum?.workoutAdherenceStatus;
    const mappedSaved: SessionStatus =
      savedStatus === "completed_manual" || savedStatus === "completed"
        ? "completed"
        : savedStatus === "skipped"
          ? "skipped"
          : savedStatus === "replaced"
            ? "replaced"
            : "planned";
    const status: SessionStatus = localStatusByDate[dStr] ?? mappedSaved;
    const completed = status === "completed";

    if (session.modality !== "rest") {
      plannedSessions++;
      if (completed) completedSessions++;
    }

    days.push({
      localDate: dStr,
      weekdayIndex: i,
      dayShort: DAY_SHORT[i],
      dayMedium: DAY_MEDIUM[i],
      isToday: dStr === anchorDateStr,
      session,
      status,
      completed,
      completedSource: completed ? "manual" : undefined,
      readiness,
    });
  }

  return { days, completedSessions, plannedSessions };
}
