"use client";

import { useMemo } from "react";
import Model, { type IExerciseData, type Muscle } from "react-body-highlighter";
import type { PlannedMove, WeekDayPlan } from "@/lib/workoutProgram";

interface MuscleVolumeMapProps {
  sessionMoves: PlannedMove[];
  weekDays: WeekDayPlan[];
  mode: "session" | "weekly";
}

const MUSCLE_LABELS_ID: Partial<Record<Muscle, string>> = {
  chest: "Dada",
  "upper-back": "Punggung Atas",
  "lower-back": "Punggung Bawah",
  trapezius: "Trapezius",
  "front-deltoids": "Bahu Depan",
  "back-deltoids": "Bahu Belakang",
  biceps: "Bisep",
  triceps: "Trisep",
  abs: "Core / Abs",
  obliques: "Obliques",
  quadriceps: "Paha Depan",
  hamstring: "Hamstring",
  gluteal: "Glutes",
  calves: "Betis",
  adductor: "Adduktor",
};

export function MuscleVolumeMap({
  sessionMoves,
  weekDays,
  mode,
}: MuscleVolumeMapProps) {
  const { modelData, topMuscles } = useMemo(() => {
    const setsByMuscle = new Map<Muscle, number>();

    if (mode === "session") {
      for (const m of sessionMoves) {
        for (const mus of m.muscles) {
          setsByMuscle.set(mus, (setsByMuscle.get(mus) ?? 0) + Math.max(1, m.sets));
        }
      }
    } else {
      for (const day of weekDays) {
        if (day.session.modality === "rest") continue;
        for (const m of day.session.moves) {
          if (m.phaseLabel === "Pemanasan" || m.phaseLabel === "Pendinginan") {
            continue;
          }
          for (const mus of m.muscles) {
            setsByMuscle.set(mus, (setsByMuscle.get(mus) ?? 0) + Math.max(1, m.sets));
          }
        }
      }
    }

    const entries = Array.from(setsByMuscle.entries()).sort(
      (a, b) => b[1] - a[1],
    );

    // react-body-highlighter mewarnai berdasarkan jumlah kemunculan otot di array `data` (1..3)
    const data: IExerciseData[] = [];
    for (const [muscle, sets] of entries) {
      const bucket =
        mode === "session"
          ? sets >= 5
            ? 3
            : sets >= 3
              ? 2
              : 1
          : sets > 20
            ? 3
            : sets >= 10
              ? 2
              : 1;
      for (let i = 0; i < bucket; i++) {
        data.push({
          name: `${MUSCLE_LABELS_ID[muscle] ?? muscle} (${sets} set)`,
          muscles: [muscle],
        });
      }
    }

    return {
      modelData: data,
      topMuscles: entries.slice(0, 5),
    };
  }, [sessionMoves, weekDays, mode]);

  return (
    <div className="space-y-3 rounded-well border border-rule bg-paper-3/65 p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-ink">
          {mode === "session"
            ? "Otot Target Sesi Ini"
            : "Distribusi Volume Rencana Mingguan"}
        </span>
        <span className="text-[11px] text-muted">
          {mode === "weekly" ? "Rentang praktis: 10–20 set" : "Depan & Belakang"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-well border border-rule bg-paper-2 py-3 px-2 [&_polygon]:stroke-[var(--color-rule-strong)] [&_polygon]:stroke-[5px]">
        <div className="flex flex-col items-center">
          <Model
            type="anterior"
            data={modelData}
            bodyColor="var(--color-paper-3)"
            highlightedColors={[
              "var(--heat-2)",
              "var(--heat-4)",
              "var(--heat-6)",
            ]}
            style={{ width: "100%", maxWidth: "110px" }}
          />
          <span className="mt-1 text-[10px] text-muted">Depan</span>
        </div>
        <div className="flex flex-col items-center">
          <Model
            type="posterior"
            data={modelData}
            bodyColor="var(--color-paper-3)"
            highlightedColors={[
              "var(--heat-2)",
              "var(--heat-4)",
              "var(--heat-6)",
            ]}
            style={{ width: "100%", maxWidth: "110px" }}
          />
          <span className="mt-1 text-[10px] text-muted">Belakang</span>
        </div>
      </div>

      {topMuscles.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {topMuscles.map(([muscle, sets]) => {
            const tierLabel =
              mode === "weekly"
                ? sets >= 10 && sets <= 20
                  ? "Optimal"
                  : sets > 20
                    ? "Volume Tinggi"
                    : "Dasar"
                : null;
            return (
              <span
                key={muscle}
                className="inline-flex items-center gap-1 rounded-full border border-rule bg-paper-2 px-2 py-0.5 text-[11px] text-ink-2"
              >
                <span className="font-medium text-ink">
                  {MUSCLE_LABELS_ID[muscle] ?? muscle}
                </span>
                <span className="font-mono text-muted bh-num">{sets} set</span>
                {tierLabel && (
                  <span className="text-[10px] text-accent">· {tierLabel}</span>
                )}
              </span>
            );
          })}
        </div>
      )}

      {mode === "weekly" && (
        <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-2 text-[10px] text-muted">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[var(--heat-2)]" /> 1–9 set
            (Dasar)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[var(--heat-4)]" /> 10–20 set
            (Rentang Praktis)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[var(--heat-6)]" /> &gt;20
            set (Volume Tinggi)
          </span>
        </div>
      )}
    </div>
  );
}
