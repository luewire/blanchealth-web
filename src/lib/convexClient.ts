import { ConvexClient, ConvexHttpClient } from "convex/browser";

let realtimeSingleton: ConvexClient | null = null;

export function getConvexClient(): ConvexHttpClient {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_CONVEX_URL belum dikonfigurasi.");
  }
  return new ConvexHttpClient(url);
}

export function getRealtimeConvexClient(): ConvexClient | null {
  if (typeof window === "undefined") return null;
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return null;
  if (!realtimeSingleton) {
    realtimeSingleton = new ConvexClient(url);
  }
  return realtimeSingleton;
}

export interface SourcePriority {
  metric: string;
  provider: string;
  rank: number;
}

export type WorkoutMode = "hybrid" | "strength" | "endurance";
export type WorkoutEquipment = "gym" | "dumbbell" | "home";
export type WorkoutReadiness = "full" | "light" | "recovery";

export interface MusculoExerciseActual {
  name: string;
  actual: string;
}

export type MusculoStatus = "rest" | "light" | "gym";
export type MusculoCommuteMode = "jalan" | "motor" | "lari" | "none";
export type MusculoSoreness = "segar" | "agak_pegal" | "sangat_pegal";
export type MusculoPlanKey = "A" | "B" | "C" | "upper_light" | "none";
export type MusculoTreadmillType =
  | "none"
  | "walk"
  | "easy"
  | "threshold"
  | "vo2max_4x4";

export interface MusculoGymLog {
  _id?: string;
  localDate: string;
  timestampMs: number;
  status: MusculoStatus;
  lightKind?: string;
  didStrengthTraining: boolean;
  planKey: string;
  outbound: string;
  inbound: string;
  outboundMinutes: number;
  inboundMinutes: number;
  soreness: MusculoSoreness;
  treadmillType: string;
  treadmillMinutes: number;
  treadmillRpe: number;
  treadmillLoad: number;
  strengthDuration: number;
  strengthRpe: number;
  strengthLoad: number;
  duration: number;
  rpe: number;
  sessionLoad: number;
  aerobicMinutes: number;
  isHardTreadmill: boolean;
  isHeavyLegs: boolean;
  isHeavyStrength: boolean;
  exercisesActual: MusculoExerciseActual[];
  notes: string;
  updatedAt: number;
}

export interface DailySummary {
  localDate: string;
  caloriesKcal: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  waterMl: number;
  sleepMinutes?: number;
  steps?: number;
  weightKg?: number;
  weightSource?: string;
  sleepSource?: string;
  stepsSource?: string;
  lightMinutes?: number;
  moderateMinutes?: number;
  vigorousMinutes?: number;
  activeZoneMinutes?: number;
  activityCaloriesKcal?: number;
  exercisesSummary?: string;
  workoutSessionKey?: string;
  workoutSessionTitle?: string;
  workoutReadinessChoice?: string;
  workoutAdherenceStatus?: string;
  workoutCompletedSource?: string;
}

export interface DashboardState {
  user: {
    _id: string;
    externalAuthId: string;
    displayName?: string;
    timezone: string;
    primaryChannel: "telegram" | "whatsapp" | "line";
    role?: "user" | "admin";
  };
  settings: {
    timezone: string;
    dailyReportEnabled: boolean;
    dailyReportHour: number;
    quietHoursStart?: number;
    quietHoursEnd?: number;
    targetCalories?: number;
    targetProteinGrams?: number;
    targetWaterMl?: number;
    workoutProgramEnabled?: boolean;
    workoutProgramMode?: WorkoutMode;
    workoutEquipment?: WorkoutEquipment;
    workoutDaysPerWeek?: number;
    workoutPreferLowImpact?: boolean;
    workoutProteinPerKg?: number;
    runningFamiliar?: boolean;
    anchorWeightKg?: number;
    manualCaloriesBackup?: number;
    manualProteinBackup?: number;
    manualWaterBackup?: number;
    sourcePriorities: SourcePriority[];
  } | null;
  latestKnownWeight?: {
    weightKg: number;
    localDate: string;
    source?: string;
  } | null;
  identities: Array<{
    _id: string;
    channel: "telegram" | "whatsapp" | "line";
    externalId: string;
    linkedAt: number;
  }>;
  connections: Array<{
    _id: string;
    provider: string;
    state:
      | "waiting"
      | "verifying"
      | "connected"
      | "error"
      | "timeout"
      | "disconnected";
    lastSyncAt?: number;
    lastError?: string;
  }>;
  geminiSecret: {
    masked: string;
    status: "pending" | "valid" | "invalid";
    error?: string;
    keyVersion: number;
    updatedAt: number;
  } | null;
  recentCommands: Array<{
    _id: string;
    type: string;
    status: string;
    lastError?: string;
    createdAt: number;
  }>;
  summaries: DailySummary[];
  musculoLogs?: MusculoGymLog[];
  workerHeartbeat: {
    workerId: string;
    version: string;
    uptimeSec: number;
    memoryBytes: number;
    googleHealthClientId?: string;
    lastSeenAt: number;
  } | null;
}
