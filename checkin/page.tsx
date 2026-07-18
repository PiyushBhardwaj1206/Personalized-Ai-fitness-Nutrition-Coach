"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/components/NavBar";
import { Card, Badge, Spinner } from "@/components/Card";
import type { AppData } from "@/lib/types";
import { todayISO } from "@/lib/utils";

const BODY_PARTS = ["lower_back","upper_back","shoulder_left","shoulder_right","knee_left","knee_right","elbow_left","elbow_right","hamstring","ankle_left","ankle_right","hip_left","hip_right"];

function Slider({ label, value, min = 1, max = 10, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <label className="label">{label}</label>
        <span className="text-brand-teal font-bold text-sm">{value}</span>
      </div>
      <input type="range" className="w-full" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} />
    </div>
  );
}

export default function CheckInPage() {
  const router = useRouter();
  const [data, setData] = useState<AppData | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [runningAdaptive, setRunningAdaptive] = useState(false);
  const [adaptiveResult, setAdaptiveResult] = useState<any>(null);

  // Wellness
  const [sleepHours, setSleepHours] = useState(7);
  const [sleepQuality, setSleepQuality] = useState(7);
  const [stress, setStress] = useState(4);
  const [energy, setEnergy] = useState(7);
  const [soreness, setSoreness] = useState<"none"|"mild"|"moderate"|"severe">("mild");

  // Nutrition
  const [calories, setCalories] = useState(0);
  const [protein, setProtein] = useState(0);
  const [carbs, setCarbs] = useState(0);
  const [fat, setFat] = useState(0);
  const [water, setWater] = useState(2);
  const [mealsLogged, setMealsLogged] = useState(4);

  // Body metrics
  const [weight, setWeight] = useState<string>("");

  // Injury
  const [newPain, setNewPain] = useState(false);
  const [painPart, setPainPart] = useState("");
  const [painSeverity, setPainSeverity] = useState<"mild"|"moderate"|"severe">("mild");
  const [painNotes, setPainNotes] = useState("");
  const [injuryLoading, setInjuryLoading] = useState(false);
  const [injuryResult, setInjuryResult] = useState<any>(null);

  // Life event
  const [lifeEvent, setLifeEvent] = useState("");

  useEffect(() => {
    fetch("/api/appdata").then(r => r.json()).then((d: AppData) => {
      setData(d);
      if (d.currentMealPlan?.macroTargets) {
        setCalories(d.currentMealPlan.macroTargets.calories);
        setProtein(d.currentMealPlan.macroTargets.proteinG);
        setCarbs(d.currentMealPlan.macroTargets.carbsG);
        setFat(d.currentMealPlan.macroTargets.fatG);
      }
      if (d.profile?.personal.weightKg) setWeight(String(d.profile.personal.weightKg));
    });
  }, []);

  async function handleSave() {
    if (!data?.profile) return;
    setSaving(true);
    const macros = data.currentMealPlan?.macroTargets;
    const adherence = macros
      ? Math.round(((calories / macros.calories) * 0.4 + (protein / macros.proteinG) * 0.6) * 100)
      : 0;

    const checkIn = {
      userId: data.profile.userId,
      date: todayISO(),
      weekNumber: data.currentWeek,
      dayType: "rest",
      workoutLog: {
        sessionCompleted: false,
        exercisesLogged: [],
        newPainReported: newPain,
        painLocation: newPain ? painPart : undefined,
        painSeverity: newPain ? painSeverity : undefined,
      },
      nutritionLog: {
        mealsLogged,
        caloriesActual: calories,
        proteinG: protein,
        carbsG: carbs,
        fatG: fat,
        fibreG: 0,
        waterLitres: water,
        adherencePct: Math.min(adherence, 100),
      },
      wellness: {
        sleepHours,
        sleepQuality,
        stressLevel: stress,
        energyLevel: energy,
        soreness,
        lifeEvent: lifeEvent || undefined,
      },
      bodyMetrics: weight ? { weightKg: parseFloat(weight) } : undefined,
    };

    await fetch("/api/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(checkIn),
    });

    setSaving(false);
    setSaved(true);
  }

  async function handleInjuryModify() {
    if (!painPart) return;
    setInjuryLoading(true);
    const res = await fetch("/api/injury-modify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bodyPart: painPart, severity: painSeverity, notes: painNotes }),
    });
    const result = await res.json();
    setInjuryResult(result);
    setInjuryLoading(false);
  }

  async function handleAdaptiveLoop() {
    setRunningAdaptive(true);
    const res = await fetch("/api/adaptive-loop", { method: "POST" });
    const result = await res.json();
    setAdaptiveResult(result);
    setRunningAdaptive(false);
  }

  if (!data) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;

  const macros = data.currentMealPlan?.macroTargets;
  const adherencePct = macros ? Math.min(Math.round(((calories / macros.calories) * 0.4 + (protein / macros.proteinG) * 0.6) * 100), 100) : 0;

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-4">
        <h1 className="text-xl font-bold">Daily Check-in</h1>
        <p className="text-brand-muted text-sm">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · Week {data.currentWeek}</p>

        {saved ? (
          <div className="space-y-4">
            <Card className="border-green-500/30 bg-green-500/5 text-center py-6">
              <p className="text-3xl mb-2">✅</p>
              <p className="font-bold text-green-400">Check-in saved!</p>
              <p className="text-brand-muted text-sm mt-1">Adherence: {adherencePct}%</p>
            </Card>

            {/* Adaptive loop trigger */}
            <Card className="border-brand-teal/30 bg-brand-teal/5">
              <p className="font-semibold mb-1">End of week?</p>
              <p className="text-brand-muted text-sm mb-3">Run the adaptive loop to generate next week's plan based on your performance.</p>
              {!adaptiveResult ? (
                <button onClick={handleAdaptiveLoop} disabled={runningAdaptive}
                  className="w-full py-3 rounded-xl bg-brand-teal text-black font-semibold disabled:opacity-50">
                  {runningAdaptive ? "Generating new plan... (~30s)" : "🔄 Generate Week " + (data.currentWeek + 1) + " Plan"}
                </button>
              ) : (
                <div className="space-y-2">
                  <Badge color={adaptiveResult.classificationLabel === "NORMAL_PROGRESSION" ? "teal" : adaptiveResult.classificationLabel === "BAD_DAY_FATIGUE" ? "orange" : "red"}>
                    {adaptiveResult.classificationLabel}
                  </Badge>
                  {adaptiveResult.coachingMessage && (
                    <p className="text-sm text-white mt-2">{adaptiveResult.coachingMessage}</p>
                  )}
                  <button onClick={() => router.push("/dashboard")} className="w-full py-2 rounded-xl bg-brand-teal text-black font-semibold mt-2">
                    View Week {adaptiveResult.newWeek} Plan →
                  </button>
                </div>
              )}
            </Card>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Wellness */}
            <Card>
              <h2 className="font-semibold mb-3">Wellness</h2>
              <div className="space-y-4">
                <Slider label="Sleep hours" value={sleepHours} min={0} max={12} onChange={setSleepHours} />
                <Slider label="Sleep quality" value={sleepQuality} onChange={setSleepQuality} />
                <Slider label="Stress level (1=calm, 10=stressed)" value={stress} onChange={setStress} />
                <Slider label="Energy level" value={energy} onChange={setEnergy} />
                <div>
                  <label className="label">Soreness</label>
                  <div className="flex gap-2 mt-1">
                    {(["none","mild","moderate","severe"] as const).map(s => (
                      <button key={s} onClick={() => setSoreness(s)}
                        className={`flex-1 py-2 rounded-xl text-xs border transition-all
                          ${soreness === s ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Life event (optional)</label>
                  <input className="input-field" placeholder="e.g. travel, exam week, illness" value={lifeEvent} onChange={e => setLifeEvent(e.target.value)} />
                </div>
              </div>
            </Card>

            {/* Nutrition */}
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold">Nutrition</h2>
                <Badge color={adherencePct >= 90 ? "teal" : adherencePct >= 70 ? "orange" : "red"}>{adherencePct}%</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {([["Calories (kcal)", calories, setCalories, macros?.calories], ["Protein (g)", protein, setProtein, macros?.proteinG], ["Carbs (g)", carbs, setCarbs, macros?.carbsG], ["Fat (g)", fat, setFat, macros?.fatG]] as [string, number, (v: number) => void, number | undefined][]).map(([label, val, fn, tgt]) => (
                  <div key={label}>
                    <label className="label">{label} <span className="text-brand-teal">/ {tgt}</span></label>
                    <input type="number" className="input-field" value={val} onChange={e => fn(Number(e.target.value))} />
                  </div>
                ))}
                <div>
                  <label className="label">Water (litres)</label>
                  <input type="number" step="0.1" className="input-field" value={water} onChange={e => setWater(Number(e.target.value))} />
                </div>
                <div>
                  <label className="label">Meals logged</label>
                  <input type="number" className="input-field" min={0} max={8} value={mealsLogged} onChange={e => setMealsLogged(Number(e.target.value))} />
                </div>
              </div>
            </Card>

            {/* Body metrics */}
            <Card>
              <h2 className="font-semibold mb-3">Body Metrics <span className="text-brand-muted text-xs">(optional)</span></h2>
              <div>
                <label className="label">Weight (kg)</label>
                <input type="number" step="0.1" className="input-field" placeholder={data.profile?.personal.weightKg?.toString()} value={weight} onChange={e => setWeight(e.target.value)} />
              </div>
            </Card>

            {/* Injury */}
            <Card>
              <h2 className="font-semibold mb-3">Any new pain?</h2>
              <label className="flex items-center gap-3 cursor-pointer mb-3">
                <input type="checkbox" className="w-4 h-4 accent-brand-teal" checked={newPain} onChange={e => setNewPain(e.target.checked)} />
                <span className="text-sm">I have new pain or discomfort</span>
              </label>
              {newPain && (
                <div className="space-y-3">
                  <select className="input-field" value={painPart} onChange={e => setPainPart(e.target.value)}>
                    <option value="">Select body part</option>
                    {BODY_PARTS.map(b => <option key={b} value={b}>{b.replace(/_/g," ")}</option>)}
                  </select>
                  <div className="flex gap-2">
                    {(["mild","moderate","severe"] as const).map(s => (
                      <button key={s} onClick={() => setPainSeverity(s)}
                        className={`flex-1 py-2 rounded-xl text-xs border transition-all ${painSeverity === s ? "bg-brand-orange text-white border-brand-orange" : "border-brand-border text-brand-muted"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                  <input className="input-field" placeholder="Describe the pain (optional)" value={painNotes} onChange={e => setPainNotes(e.target.value)} />
                  {!injuryResult ? (
                    <button onClick={handleInjuryModify} disabled={injuryLoading || !painPart}
                      className="w-full py-2 rounded-xl bg-brand-orange text-white font-semibold text-sm disabled:opacity-50">
                      {injuryLoading ? "Modifying plan..." : "⚠️ Modify plan to avoid injury"}
                    </button>
                  ) : (
                    <div className="bg-brand-orange/10 border border-brand-orange/30 rounded-xl p-3 space-y-2">
                      <p className="text-brand-orange text-sm font-semibold">Plan modified</p>
                      <p className="text-sm">{injuryResult.recoveryGuidance}</p>
                      {injuryResult.physioNote && <p className="text-xs text-brand-muted">{injuryResult.physioNote}</p>}
                      {(injuryResult.substitutions ?? []).slice(0,3).map((s: any, i: number) => (
                        <div key={i} className="text-xs text-brand-muted">✕ {s.original} → ✓ {s.substitute}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>

            <button onClick={handleSave} disabled={saving}
              className="w-full py-4 rounded-xl bg-brand-teal text-black font-bold text-lg disabled:opacity-50">
              {saving ? "Saving..." : "Save Check-in ✓"}
            </button>
          </div>
        )}
      </div>
      <NavBar />
    </div>
  );
}
