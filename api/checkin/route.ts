import { NextRequest, NextResponse } from "next/server";
import { saveCheckIn, saveProgressPoint, getAppData } from "@/lib/storage";
import { epley1RM, todayISO } from "@/lib/utils";
import type { DailyCheckIn, ProgressPoint } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const checkIn: DailyCheckIn = await req.json();
    saveCheckIn(checkIn);

    // Build progress point from this check-in
    const data = getAppData();
    const point: ProgressPoint = {
      date: checkIn.date,
      weekNumber: checkIn.weekNumber,
      weightKg: checkIn.bodyMetrics?.weightKg,
      bodyFatPct: checkIn.bodyMetrics?.bodyFatPct,
      caloriesActual: checkIn.nutritionLog.caloriesActual,
      proteinG: checkIn.nutritionLog.proteinG,
      adherencePct: checkIn.nutritionLog.adherencePct,
      sleepQuality: checkIn.wellness.sleepQuality,
      stressLevel: checkIn.wellness.stressLevel,
    };

    // Calculate estimated 1RMs from logged exercises
    for (const ex of checkIn.workoutLog.exercisesLogged) {
      const reps = ex.repsPerSet[0] ?? 0;
      const load = ex.loadKg ?? 0;
      if (!load || !reps) continue;
      const est = epley1RM(load, reps);
      const name = ex.exercise.toLowerCase();
      if (name.includes("squat") && !name.includes("split") && !name.includes("goblet")) point.squatEst1rm = est;
      if (name.includes("deadlift") && name.includes("conventional")) point.deadliftEst1rm = est;
      if (name.includes("bench press") && name.includes("barbell")) point.benchEst1rm = est;
      if (name.includes("overhead press") || name.includes("ohp")) point.ohpEst1rm = est;
    }

    saveProgressPoint(point);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("checkin error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET() {
  const data = getAppData();
  return NextResponse.json({ checkIns: data.checkIns });
}
