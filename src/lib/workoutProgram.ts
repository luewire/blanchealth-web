import type { Muscle } from "react-body-highlighter";
import type {
  DailySummary,
  WorkoutEquipment,
  WorkoutMode,
  WorkoutReadiness,
} from "@/lib/convexClient";

export type RunningLevel = "beginner" | "intermediate";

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
  title: string;
  shortTitle: string;
  modality: "strength" | "running" | "recovery" | "rest";
  durationMinutes: number;
  waterBonusMl: number;
  summaryId: string;
  isHardSession?: boolean;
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
    label: "Hybrid (Lari + Beban)",
    shortLabel: "Hybrid",
    effectBadge: "Hipertrofi ES ≈0,85 + Interval 1:1 / 4×4",
    tagline:
      "Kombinasi latihan beban (barbel + mesin) & program lari 8 minggu (Interval 1:1, Norwegian 4×4, & Easy Run).",
  },
  strength: {
    label: "Fokus Otot (Strength)",
    shortLabel: "Otot",
    effectBadge: "Hipertrofi Tertinggi ES ≈1,23",
    tagline:
      "Rentang praktis 10–20 set/otot/minggu, variasi barbel & mesin/cable, 1–2 RIR, & protein 1,6 g/kg.",
  },
  endurance: {
    label: "Lari (Endurance)",
    shortLabel: "Lari",
    effectBadge: "Rotasi 8 Minggu: Interval 1:1 & 4×4",
    tagline:
      "Maksimal 1 sesi kualitas/minggu (Interval 1:1 & Norwegian 4×4) + lari mudah ngobrol & versi pemula.",
  },
};

export const EQUIPMENT_META: Record<
  WorkoutEquipment,
  { label: string; shortLabel: string }
> = {
  gym: { label: "Gym Lengkap (Barbel + Mesin)", shortLabel: "Gym" },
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

function upperAMoves(eq: WorkoutEquipment): PlannedMove[] {
  if (eq === "gym") {
    return [
      {
        slug: "bench-press",
        name: "Barbell Bench Press",
        sets: 3,
        reps: "6–10 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId:
          "Turunkan bar terkontrol ke dada bawah, dorong penuh sambil buang napas.",
        muscles: ["chest", "front-deltoids", "triceps"],
        alternatives: [
          {
            slug: "machine-chest-press",
            name: "Machine Chest Press",
            cueId: "Dorong pegangan mesin ke depan tanpa mengunci siku keras; kontrol saat kembali.",
            muscles: ["chest", "front-deltoids", "triceps"],
          },
          {
            slug: "pec-deck",
            name: "Pec Deck Fly",
            cueId: "Rapatkan lengan di depan dada dengan siku sedikit menekuk, rasakan regangan dada.",
            muscles: ["chest", "front-deltoids"],
          },
        ],
      },
      {
        slug: "lat-pulldown",
        name: "Lat Pulldown (Cable)",
        sets: 3,
        reps: "8–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Tarik palang ke dada atas dengan mengarahkan siku ke lantai, jaga dada tegak.",
        muscles: ["upper-back", "biceps", "back-deltoids"],
        alternatives: [
          {
            slug: "seated-row",
            name: "Seated Cable Row",
            cueId: "Tarik pegangan ke arah perut bawah sambil merapatkan tulang belikat.",
            muscles: ["upper-back", "trapezius", "biceps"],
          },
          {
            slug: "barbell-row",
            name: "Barbell Bent-Over Row",
            cueId: "Jaga punggung netral ~45°, tarik siku mengarah ke pinggul.",
            muscles: ["upper-back", "trapezius", "biceps", "back-deltoids"],
          },
        ],
      },
      {
        slug: "overhead-press",
        name: "Overhead Shoulder Press",
        sets: 3,
        reps: "8–10 rep",
        rir: "2 RIR",
        tempo: "2-0-2",
        cueId:
          "Kencangkan perut & glutes, dorong vertikal tanpa melengkungkan pinggang.",
        muscles: ["front-deltoids", "triceps", "trapezius"],
        alternatives: [
          {
            slug: "machine-shoulder-press",
            name: "Machine Shoulder Press",
            cueId: "Sandarkan punggung rapat pada bantalan, dorong vertikal dengan jalur stabil.",
            muscles: ["front-deltoids", "triceps"],
          },
          {
            slug: "cable-lateral-raise",
            name: "Cable Lateral Raise",
            cueId: "Angkat kabel ke samping sejajar bahu dengan siku sedikit rileks.",
            muscles: ["front-deltoids", "back-deltoids"],
          },
        ],
      },
      {
        slug: "tricep-pushdown",
        name: "Cable Tricep Pushdown",
        sets: 3,
        reps: "10–14 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Kunci siku di samping rusuk dan luruskan lengan penuh ke bawah.",
        muscles: ["triceps"],
        alternatives: [
          {
            slug: "plank",
            name: "Forearm Plank",
            cueId: "Tarik tulang rusuk ke bawah dan jaga garis lurus kepala–tumit.",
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
        sets: 3,
        reps: "8–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-3",
        cueId:
          "Rentang gerak penuh di bawah, siku membentuk sudut ~45° dari bahu.",
        muscles: ["chest", "front-deltoids", "triceps"],
      },
      {
        slug: "one-arm-dumbbell-row",
        name: "One-Arm Dumbbell Row",
        sets: 3,
        reps: "10–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId:
          "Tarik beban ke arah saku celana dan tahan 1 detik di puncak kontraksi.",
        muscles: ["upper-back", "biceps", "back-deltoids"],
      },
      {
        slug: "seated-dumbbell-press",
        name: "Seated Dumbbell Press",
        sets: 3,
        reps: "8–12 rep",
        rir: "2 RIR",
        tempo: "2-0-2",
        cueId:
          "Turunkan sejajar telinga secara perlahan sebelum mendorong naik.",
        muscles: ["front-deltoids", "triceps"],
      },
      {
        slug: "dead-bug",
        name: "Dead Bug Core",
        sets: 3,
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
      sets: 3,
      reps: "8–15 rep",
      rir: "1–2 RIR",
      tempo: "2-1-3",
      cueId:
        "Turunkan dada mendekati lantai dalam 3 detik, dorong penuh hingga belikat membuka.",
      muscles: ["chest", "front-deltoids", "triceps"],
    },
    {
      slug: "doorway-row",
      name: "Doorway / Towel Row",
      sets: 3,
      reps: "10–15 rep",
      rir: "1–2 RIR",
      tempo: "2-1-2",
      cueId:
        "Tarik dada mendekati tumpuan pintu/handuk dengan merapatkan tulang belikat.",
      muscles: ["upper-back", "biceps", "back-deltoids"],
    },
    {
      slug: "pike-push-up",
      name: "Pike Push-Up",
      sets: 3,
      reps: "8–12 rep",
      rir: "2 RIR",
      tempo: "2-1-2",
      cueId:
        "Pinggul tinggi membentuk huruf V terbalik untuk menargetkan otot bahu.",
      muscles: ["front-deltoids", "triceps", "trapezius"],
    },
    {
      slug: "plank",
      name: "Forearm Plank",
      sets: 3,
      reps: "45 detik",
      rir: "Terkontrol",
      tempo: "Tahan",
      cueId: "Kencangkan perut sambil menjaga napas tetap teratur.",
      muscles: ["abs", "obliques"],
    },
  ];
}

function lowerAMoves(eq: WorkoutEquipment, preferMachines = false): PlannedMove[] {
  if (eq === "gym") {
    if (preferMachines) {
      return [
        {
          slug: "leg-press",
          name: "Leg Press Machine",
          sets: 3,
          reps: "8–12 rep",
          rir: "1–2 RIR",
          tempo: "3-1-1",
          cueId: "Turunkan beban dalam rentang gerak nyaman tanpa mengangkat bokong dari bantalan.",
          muscles: ["quadriceps", "gluteal"],
          alternatives: [
            {
              slug: "hack-squat",
              name: "Hack Squat Machine",
              cueId: "Turun dalam dengan punggung menempel rata pada sandaran untuk fokus quad.",
              muscles: ["quadriceps", "gluteal"],
            },
            {
              slug: "squat",
              name: "Barbell Back Squat",
              cueId: "Turun terkontrol 3 detik hingga paha minimal sejajar lantai.",
              muscles: ["quadriceps", "gluteal", "adductor"],
            },
          ],
        },
        {
          slug: "seated-leg-curl",
          name: "Seated Leg Curl Machine",
          sets: 3,
          reps: "10–12 rep",
          rir: "1–2 RIR",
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
          sets: 3,
          reps: "10–15 rep",
          rir: "1–2 RIR",
          tempo: "2-1-2",
          cueId: "Luruskan lutut penuh di puncak dan turunkan beban secara terkontrol.",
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
          name: "Standing Calf Raise",
          sets: 3,
          reps: "12–15 rep",
          rir: "1 RIR",
          tempo: "2-1-2",
          cueId: "Tahan 1 detik di puncak jinjit dan regangkan penuh di bawah.",
          muscles: ["calves"],
        },
      ];
    }

    return [
      {
        slug: "squat",
        name: "Barbell Back Squat",
        sets: 3,
        reps: "6–10 rep",
        rir: "1–2 RIR",
        tempo: "3-1-1",
        cueId:
          "Turun terkontrol 3 detik hingga paha minimal sejajar lantai, lutut searah ujung kaki.",
        muscles: ["quadriceps", "gluteal", "adductor"],
        alternatives: [
          {
            slug: "leg-press",
            name: "Leg Press Machine",
            cueId: "Dorong platform penuh dengan telapak kaki menapak rata, lutut tidak terkunci keras.",
            muscles: ["quadriceps", "gluteal"],
          },
          {
            slug: "hack-squat",
            name: "Hack Squat Machine",
            cueId: "Turun terkontrol dengan punggung rata menempel bantalan mesin.",
            muscles: ["quadriceps", "gluteal"],
          },
        ],
      },
      {
        slug: "romanian-deadlift",
        name: "Romanian Deadlift",
        sets: 3,
        reps: "8–10 rep",
        rir: "2 RIR",
        tempo: "3-1-1",
        cueId:
          "Dorong pinggul ke belakang hingga hamstring meregang, jaga bar dekat tulang kering.",
        muscles: ["hamstring", "gluteal", "lower-back"],
        alternatives: [
          {
            slug: "seated-leg-curl",
            name: "Seated Leg Curl Machine",
            cueId: "Isolasi hamstring dengan tekukan penuh dan kontrol fase kembali.",
            muscles: ["hamstring"],
          },
        ],
      },
      {
        slug: "walking-lunge",
        name: "Walking Lunge",
        sets: 3,
        reps: "10 rep/kaki",
        rir: "2 RIR",
        tempo: "2-0-2",
        cueId:
          "Langkah stabil, dorong naik menggunakan tumit dan telapak kaki depan.",
        muscles: ["quadriceps", "gluteal"],
        alternatives: [
          {
            slug: "leg-extension",
            name: "Leg Extension Machine",
            cueId: "Fokus kontraksi paha depan di puncak gerakan tanpa mengayun.",
            muscles: ["quadriceps"],
          },
        ],
      },
      {
        slug: "standing-calf-raise",
        name: "Standing Calf Raise",
        sets: 3,
        reps: "12–15 rep",
        rir: "1 RIR",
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
        sets: 3,
        reps: "8–12 rep",
        rir: "1–2 RIR",
        tempo: "3-1-1",
        cueId:
          "Pegang dumbbell rapat di depan dada, dada tegak dan turun dalam.",
        muscles: ["quadriceps", "gluteal"],
      },
      {
        slug: "dumbbell-romanian-deadlift",
        name: "Dumbbell Romanian Deadlift",
        sets: 3,
        reps: "10–12 rep",
        rir: "1–2 RIR",
        tempo: "3-1-1",
        cueId:
          "Engsel di pinggul dengan punggung rata, rasakan tarikan paha belakang.",
        muscles: ["hamstring", "gluteal", "lower-back"],
      },
      {
        slug: "walking-lunge",
        name: "Dumbbell Walking Lunge",
        sets: 3,
        reps: "10 rep/kaki",
        rir: "2 RIR",
        tempo: "2-0-2",
        cueId:
          "Jaga torso sedikit condong ke depan agar glutes & paha depan aktif.",
        muscles: ["quadriceps", "gluteal"],
      },
      {
        slug: "calf-raise",
        name: "Dumbbell Calf Raise",
        sets: 3,
        reps: "12–15 rep",
        rir: "1 RIR",
        tempo: "2-1-2",
        cueId: "Rentang gerak penuh untuk memperkuat betis & tendon Achilles.",
        muscles: ["calves"],
      },
    ];
  }
  return [
    {
      slug: "squat",
      name: "Tempo Bodyweight Squat",
      sets: 3,
      reps: "12–18 rep",
      rir: "1–2 RIR",
      tempo: "3-1-1",
      cueId: "Turun perlahan 3 detik dan tahan 1 detik di posisi bawah.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "glute-bridge-march",
      name: "Glute Bridge March",
      sets: 3,
      reps: "12 rep/sisi",
      rir: "1–2 RIR",
      tempo: "2-1-2",
      cueId:
        "Kunci pinggul tetap sejajar tanpa turun saat mengangkat kaki bergantian.",
      muscles: ["gluteal", "hamstring", "abs"],
    },
    {
      slug: "walking-lunge",
      name: "Reverse / Walking Lunge",
      sets: 3,
      reps: "12 rep/kaki",
      rir: "1–2 RIR",
      tempo: "2-1-2",
      cueId: "Kontrol lutut belakang mendekati lantai tanpa membentur.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "single-leg-calf-raise",
      name: "Single-Leg Calf Raise",
      sets: 3,
      reps: "12–15 rep/kaki",
      rir: "1 RIR",
      tempo: "2-1-2",
      cueId:
        "Berpegangan ringan pada dinding untuk keseimbangan, jinjit maksimal.",
      muscles: ["calves"],
    },
  ];
}

function fullBodyMoves(eq: WorkoutEquipment): PlannedMove[] {
  if (eq === "gym") {
    return [
      {
        slug: "machine-chest-press",
        name: "Machine Chest Press",
        sets: 3,
        reps: "8–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Fokus kontraksi dada dengan jalur mesin yang stabil.",
        muscles: ["chest", "front-deltoids", "triceps"],
        alternatives: [
          {
            slug: "incline-bench-press",
            name: "Incline Bench Press",
            cueId: "Fokus dada atas & bahu depan dengan kontrol penuh.",
            muscles: ["chest", "front-deltoids", "triceps"],
          },
        ],
      },
      {
        slug: "seated-row",
        name: "Seated Cable Row",
        sets: 3,
        reps: "10–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Tarik pegangan ke arah ulu hati/perut atas, rapatkan tulang belikat.",
        muscles: ["upper-back", "biceps", "trapezius"],
        alternatives: [
          {
            slug: "barbell-row",
            name: "Barbell Row",
            cueId: "Tarik menggunakan siku, hindari mengayun pinggang.",
            muscles: ["upper-back", "biceps", "trapezius"],
          },
        ],
      },
      {
        slug: "leg-press",
        name: "Leg Press / Hip Thrust",
        sets: 3,
        reps: "10–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Dorong merata dari tumit dan telapak kaki sepanjang rentang gerak.",
        muscles: ["quadriceps", "gluteal"],
        alternatives: [
          {
            slug: "hip-thrust",
            name: "Barbell Hip Thrust",
            cueId: "Jaga dagu sedikit masuk dan peras glutes 1 detik di puncak.",
            muscles: ["gluteal", "hamstring"],
          },
        ],
      },
      {
        slug: "face-pull",
        name: "Cable Face Pull",
        sets: 3,
        reps: "12–15 rep",
        rir: "2 RIR",
        tempo: "2-1-2",
        cueId: "Tarik tali ke arah dahi/telinga untuk menjaga kesehatan bahu belakang.",
        muscles: ["back-deltoids", "trapezius", "upper-back"],
        alternatives: [
          {
            slug: "dead-bug",
            name: "Dead Bug Core",
            cueId: "Stabilitas inti tanpa mengangkat punggung bawah.",
            muscles: ["abs", "obliques"],
          },
        ],
      },
    ];
  }
  if (eq === "dumbbell") {
    return [
      {
        slug: "goblet-squat",
        name: "Dumbbell Goblet Squat",
        sets: 3,
        reps: "10–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Jaga tekanan merata di seluruh telapak kaki.",
        muscles: ["quadriceps", "gluteal"],
      },
      {
        slug: "dumbbell-bench-press",
        name: "Dumbbell Bench Press",
        sets: 3,
        reps: "10–12 rep",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Turunkan terkontrol hingga sejajar dada.",
        muscles: ["chest", "front-deltoids", "triceps"],
      },
      {
        slug: "one-arm-dumbbell-row",
        name: "One-Arm Dumbbell Row",
        sets: 3,
        reps: "10–12 rep/sisi",
        rir: "1–2 RIR",
        tempo: "2-1-2",
        cueId: "Tarik belikat ke belakang bawah sebelum menekuk siku.",
        muscles: ["upper-back", "biceps", "back-deltoids"],
      },
      {
        slug: "bird-dog",
        name: "Bird Dog Stability",
        sets: 3,
        reps: "10 rep/sisi",
        rir: "Terkontrol",
        tempo: "2-1-2",
        cueId: "Rentangkan lengan & kaki berlawanan tanpa memutar panggul.",
        muscles: ["lower-back", "abs", "gluteal"],
      },
    ];
  }
  return [
    {
      slug: "incline-push-up",
      name: "Incline / Standard Push-Up",
      sets: 3,
      reps: "10–15 rep",
      rir: "1–2 RIR",
      tempo: "2-1-2",
      cueId:
        "Sesuaikan tinggi tumpuan agar mencapai 1–2 repetisi sebelum gagal.",
      muscles: ["chest", "front-deltoids", "triceps"],
    },
    {
      slug: "towel-row",
      name: "Towel / Doorway Row",
      sets: 3,
      reps: "12–15 rep",
      rir: "1–2 RIR",
      tempo: "2-1-2",
      cueId: "Tahan puncak tarikan 1 detik untuk aktivasi punggung tengah.",
      muscles: ["upper-back", "biceps"],
    },
    {
      slug: "step-up",
      name: "Step-Up Kursi / Tangga",
      sets: 3,
      reps: "10–12 rep/kaki",
      rir: "1–2 RIR",
      tempo: "2-1-2",
      cueId:
        "Dorong murni dari tumit kaki atas tanpa menolak keras dari kaki bawah.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "bird-dog",
      name: "Bird Dog Core",
      sets: 3,
      reps: "10 rep/sisi",
      rir: "Terkontrol",
      tempo: "2-1-2",
      cueId: "Jaga pinggang tetap rata sepanjang rentang gerak.",
      muscles: ["abs", "lower-back", "gluteal"],
    },
  ];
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
 * Mengimplementasikan Program Lari BlancHealth (`program-lari-blanchealth.md`):
 * Rotasi 8 minggu (Interval 1:1 & Norwegian 4×4) + versi Pemula (jalan-jog bertahap).
 */
export function buildRunningQualitySession(
  runWeek: number,
  runLevel: RunningLevel,
  lowImpact: boolean,
  hasPainFlag: boolean,
): {
  title: string;
  shortTitle: string;
  durationMinutes: number;
  waterBonusMl: number;
  summaryId: string;
  isHardSession: boolean;
  moves: PlannedMove[];
  runSegments: RunSegment[];
  timerSteps: IntervalTimerStep[];
} {
  const wk = Math.min(8, Math.max(1, runWeek));
  const slug = lowImpact ? "cycling" : "running";

  // Versi pemula atau bila pengguna melaporkan nyeri -> tahan Norwegian 4x4, pakai walk-jog bertahap
  if (runLevel === "beginner" || hasPainFlag) {
    let rounds = 6;
    let workSec = 60;
    let restSec = 120;
    let title = `Pemula M${wk}: Interval Jog 1m / Jalan 2m (×6)`;
    let shortTitle = "Jog 1:2";
    let cue =
      "Jog sangat ringan 1 menit diselingi jalan 2 menit. Jika muncul nyeri tajam, hentikan sesi.";

    if (wk >= 3 && wk <= 4) {
      rounds = 7;
      workSec = 60;
      restSec = 60;
      title = `Pemula M${wk}: Interval Jog 1m / Jalan 1m (×7)`;
      shortTitle = "Jog 1:1";
      cue = "1 menit jog santai + 1 menit jalan kaki, napas tetap terkontrol.";
    } else if (wk >= 5 && wk <= 6) {
      rounds = 6;
      workSec = 120;
      restSec = 60;
      title = `Pemula M${wk}: Interval Jog 2m / Jalan 1m (×6)`;
      shortTitle = "Jog 2:1";
      cue = "2 menit jog ringan + 1 menit jalan kaki. Boleh kurangi putaran bila terasa berat.";
    } else if (wk >= 7) {
      rounds = 1;
      workSec = 25 * 60;
      restSec = 60;
      title = `Pemula M${wk}: Lari Mudah 25 Menit (Boleh Jeda Jalan)`;
      shortTitle = "Easy 25m";
      cue = "Lari mudah 20–30 menit dengan pace mengobrol nyaman; boleh sisipkan jeda jalan.";
    }

    const totalMin = Math.round(10 + (rounds * (workSec + restSec)) / 60 + 5);
    const segments: RunSegment[] =
      wk >= 7
        ? [
            { label: "Pemanasan", minutes: 5, zone: "warmup", rpe: "RPE 2–3" },
            { label: "Lari Mudah", minutes: 25, zone: "zone2", rpe: "RPE 3–4" },
            { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
          ]
        : [
            { label: "Pemanasan", minutes: 8, zone: "warmup", rpe: "RPE 2" },
            { label: `Jog ${workSec / 60}m×${rounds}`, minutes: Math.round((rounds * workSec) / 60), zone: "zone2", rpe: "RPE 4–5" },
            { label: "Jalan Jeda", minutes: Math.round((rounds * restSec) / 60), zone: "warmup", rpe: "RPE 2" },
            { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
          ];

    return {
      title,
      shortTitle,
      durationMinutes: totalMin,
      waterBonusMl: 350,
      summaryId: hasPainFlag
        ? "Catatan nyeri terdeteksi — Norwegian 4×4 ditahan otomatis dan diganti progresi aman."
        : "Versi pemula / kembali setelah jeda: bangun adaptasi sendi bertahap tanpa sprint atau 4×4.",
      isHardSession: false,
      runSegments: segments,
      timerSteps: buildIntervalSteps(
        rounds,
        workSec,
        restSec,
        "Jog Ringan",
        "Jalan Santai",
        cue,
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
          name: title,
          sets: rounds,
          reps: wk >= 7 ? "25 menit mudah" : `${workSec / 60}m jog / ${restSec / 60}m jalan`,
          rir: "RPE 3–5 (Terkontrol)",
          tempo: "Ritme Stabil",
          cueId: cue,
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
          cueId: "Regangkan betis & Achilles setelah selesai jalan pendinginan.",
          muscles: ["calves"],
          phaseLabel: "Pendinginan",
        },
      ],
    };
  }

  // Rotasi 8 Minggu (Terbiasa lari santai 20–30 menit)
  if (wk === 1 || wk === 2 || wk === 3 || wk === 4) {
    const rounds = wk === 1 ? 6 : wk === 2 ? 7 : wk === 3 ? 8 : 5;
    const isDeload = wk === 4;
    const title = isDeload
      ? "Minggu 4 (Ringan): Interval 1:1 × 5 Putaran"
      : `Minggu ${wk}: Interval 1:1 × ${rounds} Putaran`;
    return {
      title,
      shortTitle: `1:1 ×${rounds}`,
      durationMinutes: 15 + rounds * 2,
      waterBonusMl: 500,
      isHardSession: !isDeload,
      summaryId: isDeload
        ? "Minggu ringan tiap 3–4 minggu: turunkan ke 5 putaran agar tubuh pulih menjelang Norwegian 4×4."
        : "1 menit cepat terkendali (RPE 7/10, bukan sprint maksimal) diselingi 1 menit jalan kaki.",
      runSegments: [
        { label: "Pemanasan", minutes: 10, zone: "warmup", rpe: "RPE 2–3" },
        { label: `Cepat ×${rounds}`, minutes: rounds, zone: "tempo", rpe: "RPE 7/10" },
        { label: `Jalan ×${rounds}`, minutes: rounds, zone: "zone2", rpe: "RPE 2" },
        { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
      ],
      timerSteps: buildIntervalSteps(
        rounds,
        60,
        60,
        "Lari Cepat (RPE 7/10)",
        "Jalan Pulih",
        "1 menit lari cepat terkendali (RPE 7/10, bukan sprint maksimal).",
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
          cueId: "10 menit jalan cepat/lari sangat ringan dan ayunan kaki dinamis.",
          muscles: ["hamstring", "gluteal", "quadriceps"],
          phaseLabel: "Pemanasan",
        },
        {
          slug: "worlds-greatest-stretch",
          name: "World's Greatest Stretch",
          sets: 1,
          reps: "4 rep/sisi",
          rir: "Mobilitas",
          tempo: "2-1-2",
          cueId: "Buka panggul sebelum mulai fase interval cepat.",
          muscles: ["gluteal", "upper-back"],
          phaseLabel: "Pemanasan",
        },
        {
          slug,
          name: `Interval 1:1 (${rounds} Putaran)`,
          sets: rounds,
          reps: "1m cepat / 1m jalan",
          rir: "RPE 7/10 (Terkontrol)",
          tempo: "Ritme Stabil",
          cueId: "Pertahankan postur tegak di setiap 1 menit cepat; hentikan bila bentuk lari memburuk.",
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

  if (wk === 5 || wk === 7) {
    return {
      title: `Minggu ${wk}: Norwegian 4×4 Interval`,
      shortTitle: "4×4",
      durationMinutes: 43,
      waterBonusMl: 600,
      isHardSession: true,
      summaryId:
        "4 × 4 menit keras-terkendali (RPE 8/10, bukan sprint) diselingi 3 menit jog/jalan ringan. Bisa di tanjakan ringan atau treadmill.",
      runSegments: [
        { label: "Pemanasan", minutes: 10, zone: "warmup", rpe: "RPE 2–3" },
        { label: "4×4 Kerja", minutes: 16, zone: "tempo", rpe: "RPE 8/10" },
        { label: "3m Pulih×3", minutes: 9, zone: "zone2", rpe: "RPE 3" },
        { label: "Pendinginan", minutes: 8, zone: "cooldown", rpe: "RPE 2" },
      ],
      timerSteps: buildIntervalSteps(
        4,
        240,
        180,
        "Norwegian 4m (RPE 8/10)",
        "Jog / Jalan Ringan 3m",
        "4 menit terakhir seharusnya berat tapi masih terkontrol (jangan sprint).",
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
          name: "Norwegian 4×4 (4 × 4 mnt / 3 mnt pulih)",
          sets: 4,
          reps: "4m kerja / 3m jog ringan",
          rir: "RPE 8/10 (Terkontrol)",
          tempo: "Ritme Stabil",
          cueId: "Jaga pace merata di semua 4 putaran; hentikan interval bila bentuk lari memburuk.",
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
          cueId: "Turunkan denyut nadi bertahap dengan jalan kaki lalu regangkan betis.",
          muscles: ["calves"],
          phaseLabel: "Pendinginan",
        },
      ],
    };
  }

  // Minggu 6 & 8: Minggu pemulihan / ringan — Lari mudah saja, tanpa interval keras
  return {
    title: `Minggu ${wk} (Pemulihan): Lari Mudah 25–30 Menit`,
    shortTitle: "Pulih 25m",
    durationMinutes: 35,
    waterBonusMl: 450,
    isHardSession: false,
    summaryId:
      wk === 6
        ? "Minggu pemulihan pasca Norwegian 4×4: lari mudah saja tanpa interval keras."
        : "Minggu ringan akhir siklus 8 minggu: lari mudah tanpa sesi keras sebelum mengulang siklus.",
    runSegments: [
      { label: "Pemanasan", minutes: 5, zone: "warmup", rpe: "RPE 2" },
      { label: "Lari Mudah", minutes: 25, zone: "zone2", rpe: "RPE 3–4" },
      { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
    ],
    timerSteps: buildIntervalSteps(
      1,
      25 * 60,
      60,
      "Lari Mudah Nyaman",
      "Jalan Santai",
      "Pertahankan pace ngobrol nyaman agar adaptasi minggu keras terserap.",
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
        cueId: "Ayunan kaki rileks sebelum lari santai.",
        muscles: ["hamstring", "gluteal"],
        phaseLabel: "Pemanasan",
      },
      {
        slug,
        name: "Lari Mudah Pemulihan",
        sets: 1,
        reps: "25–30 menit",
        rir: "RPE 3–4 (Bisa Ngobrol)",
        tempo: "Ritme Stabil",
        cueId: "Pertahankan lari mudah benar-benar mudah.",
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
    title: lowImpact ? `${title} (Low-Impact)` : title,
    shortTitle: lowImpact ? "Kardio Z2" : shortTitle,
    modality: "running",
    durationMinutes: durationMins + 10,
    waterBonusMl: durationMins >= 35 ? 500 : 400,
    isHardSession: false,
    summaryId:
      "Pertahankan lari mudah benar-benar mudah (bisa mengobrol nyaman) untuk membangun fondasi aerobik tanpa menumpuk kelelahan.",
    runSegments: [
      { label: "Pemanasan", minutes: 5, zone: "warmup", rpe: "RPE 2" },
      { label: "Lari Mudah", minutes: durationMins, zone: "zone2", rpe: "RPE 3–4" },
      { label: "Pendinginan", minutes: 5, zone: "cooldown", rpe: "RPE 2" },
    ],
    timerSteps: buildIntervalSteps(
      1,
      durationMins * 60,
      60,
      "Lari Mudah (Zona 2)",
      "Jalan Santai",
      "Jaga napas tetap santai & bisa mengobrol.",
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
        name: lowImpact ? "Jalan Incline / Sepeda Zona 2" : `Lari Mudah (${durationLabel})`,
        sets: 1,
        reps: durationLabel,
        rir: "RPE 3–4 (Bisa Ngobrol)",
        tempo: "Ritme Stabil",
        cueId: "Langkah ringan (~170 langkah/menit), fokus ritme santai.",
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
        cueId: "Tempelkan tumit belakang ke lantai setelah sesi untuk merilekskan betis.",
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
      name: "Cat-Cow Spinal Mobility",
      sets: 2,
      reps: "8 siklus napas",
      rir: "Pemulihan",
      tempo: "3-1-3",
      cueId:
        "Sinkronkan lengkungan punggung dengan tarikan dan embusan napas panjang.",
      muscles: ["upper-back", "lower-back", "abs"],
    },
    {
      slug: "worlds-greatest-stretch",
      name: "World's Greatest Stretch",
      sets: 2,
      reps: "5 rep/sisi",
      rir: "Pemulihan",
      tempo: "2-1-2",
      cueId: "Buka panggul dan bahu perlahan tanpa memaksa rasa nyeri.",
      muscles: ["gluteal", "hamstring", "upper-back"],
    },
    {
      slug: "kneeling-hip-flexor-stretch",
      name: "Kneeling Hip Flexor Stretch",
      sets: 2,
      reps: "30 detik/sisi",
      rir: "Pemulihan",
      tempo: "Tahan",
      cueId:
        "Kencangkan glutes sisi belakang untuk melepas ketegangan pinggul akibat duduk/lari.",
      muscles: ["quadriceps", "gluteal"],
    },
    {
      slug: "childs-pose",
      name: "Child's Pose Breathing",
      sets: 1,
      reps: "60 detik",
      rir: "Relaksasi",
      tempo: "Tahan",
      cueId:
        "Fokus napas diafragma panjang untuk membantu pemulihan saraf parasimpatis.",
      muscles: ["lower-back", "upper-back"],
    },
  ];
}

export function plannedSessionForWeekday(
  weekdayIdx: number, // 0=Sen .. 6=Min
  opts: {
    mode: WorkoutMode;
    equipment: WorkoutEquipment;
    daysPerWeek: number;
    preferLowImpact: boolean;
    readiness: WorkoutReadiness;
    runWeek?: number;
    runLevel?: RunningLevel;
    hasPainFlag?: boolean;
  },
): PlannedSession {
  const {
    mode,
    equipment,
    daysPerWeek,
    preferLowImpact,
    readiness,
    runWeek = 1,
    runLevel = "intermediate",
    hasPainFlag = false,
  } = opts;

  let base: PlannedSession;

  if (mode === "hybrid") {
    if (weekdayIdx === 0) {
      base = {
        key: "hybrid_upper",
        title: "Upper Body Strength",
        shortTitle: "Upper",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 400,
        summaryId:
          "Fokus dorong & tarik tubuh atas (1–2 RIR). Saran optimal: bila digabung lari di hari yang sama, dahulukan beban atau beri jeda ~6 jam.",
        moves: upperAMoves(equipment),
      };
    } else if (weekdayIdx === 1) {
      const quality = buildRunningQualitySession(
        runWeek,
        runLevel,
        preferLowImpact,
        hasPainFlag,
      );
      base = {
        key: `hybrid_run_q_w${runWeek}`,
        modality: "running",
        ...quality,
      };
    } else if (weekdayIdx === 3) {
      base = {
        key: "hybrid_lower",
        title: "Lower Body & Core (48j Jeda dari Lari Keras)",
        shortTitle: "Lower",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 450,
        summaryId:
          "Berjarak ~48 jam dari sesi kualitas Selasa agar kaki segar; bisa tukar instan Barbel ↔ Mesin.",
        moves: lowerAMoves(equipment, false),
      };
    } else if (weekdayIdx === 4 && daysPerWeek >= 5) {
      base = easyRunSession(
        "20–30 menit",
        25,
        preferLowImpact,
        "Easy Run",
        "Lari Mudah (Pace Ngobrol)",
      );
    } else if (weekdayIdx === 5) {
      if (daysPerWeek >= 4) {
        base = {
          key: "hybrid_full",
          title: "Full Body (Variasi Mesin & Cable)",
          shortTitle: "Full Body",
          modality: "strength",
          durationMinutes: 45,
          waterBonusMl: 450,
          summaryId:
            "Sesi penutup pekan dengan variasi mesin/cable untuk menggenapkan rentang praktis volume otot.",
          moves: fullBodyMoves(equipment),
        };
      } else {
        base = easyRunSession(
          "25–35 menit",
          30,
          preferLowImpact,
          "Easy Run",
          "Lari Mudah Akhir Pekan",
        );
      }
    } else {
      base = {
        key: "rest_recovery",
        title: "Pemulihan Aktif & Jalan Santai",
        shortTitle: "Pulih",
        modality: "rest",
        durationMinutes: 15,
        waterBonusMl: 0,
        summaryId:
          "Hari istirahat atau jalan santai. Penuhi protein 1,6 g/kg untuk pemulihan.",
        moves: recoveryMobilityMoves(),
      };
    }
  } else if (mode === "strength") {
    if (weekdayIdx === 0) {
      base = {
        key: "str_upper_a",
        title: "Upper Body A (Push & Pull)",
        shortTitle: "Upper A",
        modality: "strength",
        durationMinutes: 50,
        waterBonusMl: 400,
        summaryId:
          "Hipertrofi dada, punggung, dan bahu pada tempo terkontrol menuju rentang praktis 10–20 set/minggu.",
        moves: upperAMoves(equipment),
      };
    } else if (weekdayIdx === 1) {
      base = {
        key: "str_lower_a",
        title: "Lower Body A (Free-Weight / Mesin)",
        shortTitle: "Lower A",
        modality: "strength",
        durationMinutes: 50,
        waterBonusMl: 450,
        summaryId:
          "Fokus squat & hip-hinge dengan rentang gerak penuh; tekan Tukar Alat bila ingin memakai Leg Press/Curl.",
        moves: lowerAMoves(equipment, false),
      };
    } else if (weekdayIdx === 3 && daysPerWeek >= 3) {
      base = {
        key: "str_upper_b",
        title: "Upper & Posterior B (Mesin + Cable)",
        shortTitle: "Upper B",
        modality: "strength",
        durationMinutes: 45,
        waterBonusMl: 400,
        summaryId:
          "Frekuensi ke-2 tubuh atas menggunakan mesin & cable untuk stabilitas tinggi dan kelelahan sendi rendah.",
        moves: fullBodyMoves(equipment),
      };
    } else if (weekdayIdx === 5 && daysPerWeek >= 4) {
      base = {
        key: "str_lower_b",
        title: "Lower Body B (Mesin Fokus Quad & Hamstring)",
        shortTitle: "Lower B",
        modality: "strength",
        durationMinutes: 50,
        waterBonusMl: 450,
        summaryId:
          "Variasi Leg Press, Seated Leg Curl, Leg Extension, dan betis untuk melengkapi volume kaki mingguan.",
        moves: lowerAMoves(equipment, true),
      };
    } else {
      base = {
        key: "rest_recovery",
        title: "Istirahat & Sintesis Otot",
        shortTitle: "Pulih",
        modality: "rest",
        durationMinutes: 15,
        waterBonusMl: 0,
        summaryId:
          "Otot tumbuh saat pemulihan. Fokus penuhi patokan protein 1,6 g/kg dan tidur 7–9 jam.",
        moves: recoveryMobilityMoves(),
      };
    }
  } else {
    // Endurance (Mengikuti persis jadwal `program-lari-blanchealth.md`)
    if (weekdayIdx === 1) {
      // Selasa: Sesi kualitas rotasi 8 minggu (Interval 1:1 / Norwegian 4x4 / Versi Pemula)
      const quality = buildRunningQualitySession(
        runWeek,
        runLevel,
        false,
        hasPainFlag,
      );
      base = {
        key: `run_quality_w${runWeek}`,
        modality: "running",
        ...quality,
      };
    } else if (weekdayIdx === 3) {
      // Kamis: Lari mudah 20-35 menit, intensitas ngobrol nyaman
      base = easyRunSession(
        "20–35 menit",
        28,
        false,
        "Easy 28m",
        "Lari Mudah (Intensitas Ngobrol Nyaman)",
      );
    } else if (weekdayIdx === 4 && daysPerWeek >= 4) {
      // Opsional jika pilih 4 hari: Prehab kaki pelari
      base = {
        key: "run_strength_prehab",
        title: "Prehab Kaki & Core Pelari",
        shortTitle: "Prehab",
        modality: "strength",
        durationMinutes: 25,
        waterBonusMl: 300,
        summaryId:
          "Penguatan ringan betis, glutes, dan core untuk mencegah cedera overuse lari.",
        moves: lowerAMoves("home"),
      };
    } else if (weekdayIdx === 5) {
      // Sabtu: Lari mudah 25-40 menit
      base = easyRunSession(
        "25–40 menit",
        35,
        false,
        "Easy 35m",
        "Lari Mudah Akhir Pekan (25–40 Menit)",
      );
    } else {
      base = {
        key: "rest_recovery",
        title: "Istirahat / Jalan Santai",
        shortTitle: "Istirahat",
        modality: "rest",
        durationMinutes: 15,
        waterBonusMl: 0,
        summaryId:
          "Istirahat atau jalan santai untuk menjaga jarak pemulihan ~48 jam antar sesi lari.",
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
      waterBonusMl: Math.max(250, Math.round(base.waterBonusMl * 0.75)),
      summaryId:
        "Porsi dikurangi ~1 set agar tetap konsisten tanpa memaksakan kelelahan.",
      moves: base.moves.map((m) =>
        m.sets > 2
          ? { ...m, sets: m.sets - 1, rir: "2–3 RIR (Buffer)" }
          : m,
      ),
    };
  }

  return {
    key: `${base.key}_recovery`,
    title: "Istirahat & Mobilitas Ringan (15 mnt)",
    shortTitle: "Istirahat",
    modality: "recovery",
    durationMinutes: 15,
    waterBonusMl: 200,
    summaryId:
      "Rencana memberi pilihan, bukan hukuman — ganti ke mobilitas ringan atau istirahat penuh hari ini.",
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

export function detectWearableCompletion(
  summary: DailySummary | undefined,
  modality: PlannedSession["modality"],
): { completed: boolean; source?: string } {
  if (!summary) return { completed: false };
  if (
    summary.workoutAdherenceStatus === "completed_wearable" ||
    summary.workoutAdherenceStatus === "completed_manual"
  ) {
    return {
      completed: true,
      source:
        summary.workoutCompletedSource ??
        (summary.workoutAdherenceStatus === "completed_wearable"
          ? "google_health"
          : "manual"),
    };
  }
  if (modality === "rest") return { completed: false };

  if (summary.exercisesSummary) {
    try {
      const parsed = JSON.parse(summary.exercisesSummary);
      if (
        Array.isArray(parsed) &&
        parsed.some(
          (it) => typeof it?.duration_minutes === "number" && it.duration_minutes >= 12,
        )
      ) {
        return { completed: true, source: "google_health" };
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const azm =
    summary.activeZoneMinutes ??
    (summary.moderateMinutes ?? 0) + (summary.vigorousMinutes ?? 0) * 2;
  if (modality === "running" && azm >= 25) {
    return { completed: true, source: "wearable" };
  }
  return { completed: false };
}

/**
 * Aturan `program-lari-blanchealth.md`:
 * Cek apakah dalam 48 jam terakhir (kemarin / 2 hari lalu) tercatat latihan keras (Vigorous >= 20m / AZM >= 45).
 */
export function detectRecentHardSession48h(
  summaries: DailySummary[],
  activeDateStr: string,
): boolean {
  const active = new Date(`${activeDateStr}T00:00:00`);
  if (Number.isNaN(active.getTime())) return false;
  for (const s of summaries) {
    if (s.localDate >= activeDateStr) continue;
    const d = new Date(`${s.localDate}T00:00:00`);
    const diffDays = Math.round(
      (active.getTime() - d.getTime()) / (24 * 60 * 60 * 1000),
    );
    if (diffDays >= 1 && diffDays <= 2) {
      const vig = s.vigorousMinutes ?? 0;
      const azm = s.activeZoneMinutes ?? 0;
      if (vig >= 20 || azm >= 45) return true;
    }
  }
  return false;
}

export function buildWeekSchedule(
  anchorDateStr: string,
  opts: {
    mode: WorkoutMode;
    equipment: WorkoutEquipment;
    daysPerWeek: number;
    preferLowImpact: boolean;
    runWeek?: number;
    runLevel?: RunningLevel;
    hasPainFlag?: boolean;
  },
  summaries: DailySummary[],
  localReadinessByDate: Record<string, WorkoutReadiness>,
  localCompletedByDate: Record<string, boolean | undefined>,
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

    const detected = detectWearableCompletion(sum, session.modality);
    const manualOverride = localCompletedByDate[dStr];
    const completed =
      manualOverride !== undefined ? manualOverride : detected.completed;

    if (session.modality !== "rest") {
      plannedSessions++;
      if (completed) completedSessions++;
    } else if (completed) {
      completedSessions++;
    }

    days.push({
      localDate: dStr,
      weekdayIndex: i,
      dayShort: DAY_SHORT[i],
      dayMedium: DAY_MEDIUM[i],
      isToday: dStr === anchorDateStr,
      session,
      completed,
      completedSource:
        manualOverride === true
          ? "web"
          : manualOverride === false
            ? undefined
            : detected.source,
      readiness,
    });
  }

  return { days, completedSessions, plannedSessions };
}
