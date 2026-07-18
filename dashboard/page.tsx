"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import MacroRing from "@/components/MacroRing";
import { Card, Badge, Spinner } from "@/components/Card";
import { capitalize, todayISO } from "@/lib/utils";
import type { AppData, DailyCheckIn } from "@/lib/types";

const DAYS_SHORT = ["M", "T", "W", "T", "F", "S", "S"];
const DAYS_FULL = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];

export default function DashboardPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [todayCheckIn, setTodayCheckIn] = useState<DailyCheckIn | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/appdata")
      .then((r) => r.json())
      .then((d: AppData) => {
        setData(d);
        const today = d.checkIns.find((c) => c.date === todayISO()) ?? null;
        setTodayCheckIn(today);
        setLoading(false);
      });
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner />
    </div>
  );

  if (!data?.profile) return (
    <div className="min-h-screen flex items-center justify-center flex-col gap-4">
      <p className="text-brand-muted">No profile found.</p>
      <Link href="/onboarding" className="btn-primary">Start Onboarding</Link>
    </div>
  );

  const { profile, currentWorkoutPlan, currentMealPlan, currentWeek } = data;
  const todayName = DAYS_FULL[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const todaySession = currentWorkoutPlan?.sessions.find((s) => s.day === todayName);
  const todayMeals = currentMealPlan?.days.find((d) => d.day === todayName);
  const macros = currentMealPlan?.macroTargets;

  // Weekly streak: count consecutive weeks with ≥80% completion
  const weekCheckIns = data.checkIns.filter((c) => c.weekNumber === currentWeek);
  const completedSessions = weekCheckIns.filter((c) => c.workoutLog.sessionCompleted).length;
  const targetSessions = profile.schedule.daysPerWeek;
  const weekPct = Math.round((completedSessions / Math.max(targetSessions, 1)) * 100);

  // Today's nutrition from check-in
  const todayNutrition = todayCheckIn?.nutritionLog;

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Hey, {profile.personal.name.split(" ")[0]} 👋</h1>
            <p className="text-brand-muted text-sm">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-brand-teal flex items-center justify-center font-bold text-black">
            {profile.personal.name.charAt(0)}
          </div>
        </div>

        {/* Week progress bar */}
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">Week {currentWeek} Progress</span>
            <Badge color={weekPct >= 80 ? "teal" : weekPct >= 50 ? "orange" : "red"}>
              {completedSessions}/{targetSessions} sessions
            </Badge>
          </div>
          <div className="w-full h-2 bg-brand-border rounded-full overflow-hidden">
            <div className="h-2 bg-brand-teal rounded-full transition-all" style={{ width: `${weekPct}%` }} />
          </div>
          {/* Day strip */}
          <div className="flex gap-1.5 mt-3">
            {DAYS_FULL.map((d, i) => {
              const planned = currentWorkoutPlan?.sessions.some((s) => s.day === d);
              const done = weekCheckIns.some((c) => c.workoutLog.sessionCompleted && DAYS_FULL[new Date(c.date).getDay() === 0 ? 6 : new Date(c.date).getDay() - 1] === d);
              const isToday = d === todayName;
              return (
                <div key={d} className={`flex-1 h-8 rounded-lg flex items-center justify-center text-xs font-semibold transition-all
                  ${isToday ? "ring-2 ring-brand-teal" : ""}
                  ${done ? "bg-brand-teal text-black" : planned ? "bg-brand-border text-brand-muted" : "bg-brand-surface text-brand-border"}`}>
                  {DAYS_SHORT[i]}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Today's Workout */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Today's Workout</h2>
            {todayCheckIn?.workoutLog.sessionCompleted && <Badge color="green">✓ Done</Badge>}
          </div>
          {todaySession ? (
            <>
              <p className="text-brand-teal font-bold text-lg">{todaySession.focus}</p>
              <p className="text-brand-muted text-sm mb-3">
                {todaySession.exercises.length} exercises · {todaySession.durationMin} min · Session {todaySession.sessionId}
              </p>
              <div className="space-y-1 mb-4">
                {todaySession.exercises.slice(0, 4).map((ex) => (
                  <div key={ex.order} className="flex justify-between text-sm">
                    <span className="text-white">{ex.exercise}</span>
                    <span className="text-brand-muted">{ex.sets}×{ex.reps}</span>
                  </div>
                ))}
                {todaySession.exercises.length > 4 && (
                  <p className="text-brand-muted text-xs">+{todaySession.exercises.length - 4} more exercises</p>
                )}
              </div>
              <Link href="/workout" className="block w-full text-center py-3 rounded-xl bg-brand-teal text-black font-semibold hover:bg-brand-teal/90 transition-all">
                {todayCheckIn?.workoutLog.sessionCompleted ? "View Session" : "Start Workout →"}
              </Link>
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-2xl mb-2">😴</p>
              <p className="text-brand-muted">Rest day — recovery is progress too.</p>
            </div>
          )}
        </Card>

        {/* Today's Nutrition */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Today's Nutrition</h2>
            <Link href="/meals" className="text-brand-teal text-xs hover:underline">View plan →</Link>
          </div>
          {macros ? (
            <div className="flex justify-around">
              <MacroRing label="Calories" value={todayNutrition?.caloriesActual ?? 0} target={macros.calories} color="#3ECFB2" unit="kcal" />
              <MacroRing label="Protein" value={todayNutrition?.proteinG ?? 0} target={macros.proteinG} color="#FF6B35" />
              <MacroRing label="Carbs" value={todayNutrition?.carbsG ?? 0} target={macros.carbsG} color="#6C63FF" />
              <MacroRing label="Fat" value={todayNutrition?.fatG ?? 0} target={macros.fatG} color="#FFD166" />
            </div>
          ) : (
            <p className="text-brand-muted text-sm">Meal plan not yet generated.</p>
          )}
          <Link href="/checkin" className="mt-3 block w-full text-center py-2 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:border-white text-sm transition-all">
            Log today's meals →
          </Link>
        </Card>

        {/* Coaching message */}
        {currentWeek > 1 && (
          <Card className="border-brand-teal/30 bg-brand-teal/5">
            <p className="text-xs text-brand-teal font-semibold mb-1">COACH MESSAGE — WEEK {currentWeek}</p>
            <p className="text-sm text-white">{data.currentWorkoutPlan?.rawResponse?.match(/"coachingMessage"\s*:\s*"([^"]+)"/)?.[1] ?? "Keep pushing — consistency is everything."}</p>
          </Card>
        )}

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-3">
          <Link href="/progress" className="card-btn text-center py-4">
            <span className="text-2xl block mb-1">📈</span>
            <span className="text-sm font-medium">Progress</span>
          </Link>
          <Link href="/checkin" className="card-btn text-center py-4">
            <span className="text-2xl block mb-1">✅</span>
            <span className="text-sm font-medium">Check-in</span>
          </Link>
        </div>

      </div>
      <NavBar />
    </div>
  );
}
