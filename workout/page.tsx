"use client";
import { useEffect, useState } from "react";
import NavBar from "@/components/NavBar";
import { Card, Badge, Spinner } from "@/components/Card";
import type { AppData, WorkoutSession, ExerciseLog } from "@/lib/types";
import { todayISO } from "@/lib/utils";

const DAYS_FULL = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];

export default function WorkoutPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [activeEx, setActiveEx] = useState<number | null>(null);
  const [sessionRpe, setSessionRpe] = useState(7);
  const [feeling, setFeeling] = useState(7);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>("");

  useEffect(() => {
    fetch("/api/appdata").then(r => r.json()).then((d: AppData) => {
      setData(d);
      const todayName = DAYS_FULL[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
      const s = d.currentWorkoutPlan?.sessions.find(s => s.day === todayName) ?? d.currentWorkoutPlan?.sessions[0] ?? null;
      setSession(s);
      setSelectedDay(s?.day ?? "");
      if (s) {
        setLogs(s.exercises.map(ex => ({
          exercise: ex.exercise,
          setsCompleted: 0,
          setsTarget: ex.sets,
          repsPerSet: Array(ex.sets).fill(Number((ex.reps.toString().split("-")[0])) || 8),
          loadKg: typeof ex.loadKg === "number" ? ex.loadKg : 0,
          rpePerSet: Array(ex.sets).fill(ex.rpe),
          notes: "",
        })));
      }
    });
  }, []);

  function selectSession(day: string) {
    if (!data?.currentWorkoutPlan) return;
    const s = data.currentWorkoutPlan.sessions.find(s => s.day === day) ?? null;
    setSession(s);
    setSelectedDay(day);
    if (s) {
      setLogs(s.exercises.map(ex => ({
        exercise: ex.exercise,
        setsCompleted: 0,
        setsTarget: ex.sets,
        repsPerSet: Array(ex.sets).fill(Number((ex.reps.toString().split("-")[0])) || 8),
        loadKg: typeof ex.loadKg === "number" ? ex.loadKg : 0,
        rpePerSet: Array(ex.sets).fill(ex.rpe),
        notes: "",
      })));
    }
  }

  function updateLog(i: number, field: keyof ExerciseLog, val: any) {
    setLogs(prev => { const n = [...prev]; (n[i] as any)[field] = val; return n; });
  }

  function updateReps(exIdx: number, setIdx: number, val: number) {
    setLogs(prev => {
      const n = [...prev];
      const reps = [...n[exIdx].repsPerSet];
      reps[setIdx] = val;
      n[exIdx] = { ...n[exIdx], repsPerSet: reps };
      return n;
    });
  }

  function markSetsCompleted(exIdx: number, completed: number) {
    setLogs(prev => {
      const n = [...prev];
      n[exIdx] = { ...n[exIdx], setsCompleted: completed };
      return n;
    });
  }

  async function saveSession() {
    if (!data?.profile || !session) return;
    setSaving(true);
    const avgRpe = logs.length > 0 ? logs.reduce((s, l) => s + (l.rpePerSet[0] ?? 7), 0) / logs.length : sessionRpe;
    const checkIn = {
      userId: data.profile.userId,
      date: todayISO(),
      weekNumber: data.currentWeek,
      dayType: "training",
      workoutLog: {
        sessionCompleted: true,
        sessionId: session.sessionId,
        sessionDurationMin: session.durationMin,
        avgRpe: Math.round(avgRpe * 10) / 10,
        overallFeeling: feeling,
        exercisesLogged: logs,
        newPainReported: false,
      },
      nutritionLog: { mealsLogged: 0, caloriesActual: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0, waterLitres: 0, adherencePct: 0 },
      wellness: { sleepHours: 7, sleepQuality: 7, stressLevel: 4, energyLevel: feeling, soreness: "mild" as const },
    };
    await fetch("/api/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(checkIn) });
    setSaving(false);
    setSaved(true);
  }

  if (!data) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;

  const sessions = data.currentWorkoutPlan?.sessions ?? [];

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-4">
        <h1 className="text-xl font-bold">Workout</h1>

        {/* Session selector */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sessions.map(s => (
            <button key={s.day} onClick={() => selectSession(s.day)}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium border transition-all
                ${selectedDay === s.day ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted hover:text-white"}`}>
              {s.day.slice(0,3).toUpperCase()} · {s.sessionId}
            </button>
          ))}
        </div>

        {session ? (
          <>
            <Card>
              <h2 className="font-bold text-brand-teal text-lg">{session.focus}</h2>
              <p className="text-brand-muted text-sm">{session.exercises.length} exercises · {session.durationMin} min</p>
            </Card>

            {/* Exercise list */}
            <div className="space-y-3">
              {session.exercises.map((ex, i) => (
                <Card key={i}>
                  <button className="w-full text-left" onClick={() => setActiveEx(activeEx === i ? null : i)}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{ex.order}. {ex.exercise}</p>
                        <p className="text-brand-muted text-sm">{ex.sets} sets · {ex.reps} reps · {ex.loadKg ? `${ex.loadKg}kg` : "bodyweight"} · RPE {ex.rpe}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {logs[i]?.setsCompleted >= ex.sets && <Badge color="green">✓</Badge>}
                        <span className="text-brand-muted">{activeEx === i ? "▲" : "▼"}</span>
                      </div>
                    </div>
                    {activeEx === i && (
                      <p className="text-brand-teal text-xs mt-2 italic">💡 {ex.cue}</p>
                    )}
                  </button>

                  {activeEx === i && (
                    <div className="mt-3 space-y-2 border-t border-brand-border pt-3">
                      {/* Load input */}
                      <div className="flex gap-3">
                        <div className="flex-1">
                          <label className="label">Load (kg)</label>
                          <input type="number" className="input-field" value={logs[i]?.loadKg ?? 0}
                            onChange={e => updateLog(i, "loadKg", Number(e.target.value))} />
                        </div>
                        <div className="flex-1">
                          <label className="label">Sets done</label>
                          <input type="number" className="input-field" min={0} max={ex.sets} value={logs[i]?.setsCompleted ?? 0}
                            onChange={e => markSetsCompleted(i, Number(e.target.value))} />
                        </div>
                      </div>
                      {/* Reps per set */}
                      <div>
                        <label className="label">Reps per set</label>
                        <div className="flex gap-2 flex-wrap">
                          {Array(ex.sets).fill(0).map((_, si) => (
                            <input key={si} type="number" className="input-field w-16 text-center"
                              value={logs[i]?.repsPerSet[si] ?? 0}
                              onChange={e => updateReps(i, si, Number(e.target.value))} />
                          ))}
                        </div>
                      </div>
                      {/* Notes */}
                      <div>
                        <label className="label">Notes (optional)</label>
                        <input className="input-field" placeholder="e.g. felt heavy today" value={logs[i]?.notes ?? ""}
                          onChange={e => updateLog(i, "notes", e.target.value)} />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => markSetsCompleted(i, ex.sets)}
                          className="flex-1 py-2 rounded-xl bg-brand-teal text-black text-sm font-semibold">
                          ✓ Mark complete
                        </button>
                        <button onClick={() => setActiveEx(null)}
                          className="px-4 py-2 rounded-xl border border-brand-border text-brand-muted text-sm">
                          Close
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>

            {/* Session complete */}
            {!saved ? (
              <Card>
                <h3 className="font-semibold mb-3">Finish Session</h3>
                <div className="space-y-3">
                  <div>
                    <label className="label">Overall RPE: <strong>{sessionRpe}</strong></label>
                    <input type="range" className="w-full" min={1} max={10} value={sessionRpe} onChange={e => setSessionRpe(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="label">How did it feel? <strong>{feeling}/10</strong></label>
                    <input type="range" className="w-full" min={1} max={10} value={feeling} onChange={e => setFeeling(Number(e.target.value))} />
                  </div>
                  <button onClick={saveSession} disabled={saving}
                    className="w-full py-3 rounded-xl bg-brand-teal text-black font-semibold disabled:opacity-50">
                    {saving ? "Saving..." : "✓ Complete Session"}
                  </button>
                </div>
              </Card>
            ) : (
              <Card className="border-green-500/30 bg-green-500/5 text-center py-6">
                <p className="text-3xl mb-2">🎉</p>
                <p className="font-bold text-green-400">Session logged!</p>
                <p className="text-brand-muted text-sm mt-1">{session.progressionRule}</p>
              </Card>
            )}
          </>
        ) : (
          <Card className="text-center py-8">
            <p className="text-3xl mb-2">😴</p>
            <p className="text-brand-muted">Rest day — no session planned today.</p>
          </Card>
        )}
      </div>
      <NavBar />
    </div>
  );
}
