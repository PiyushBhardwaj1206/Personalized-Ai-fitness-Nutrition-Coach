"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import type { UserProfile } from "@/lib/types";

// ─── Step sub-components ───────────────────────────────────────────────────────

function StepPersonal({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Tell us about you</h2>
      <p className="text-brand-muted text-sm">We use this to calculate your personalised calorie and training targets.</p>
      <input className="input-field" placeholder="Full name" value={v.name ?? ""} onChange={e => set("name", e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Age</label>
          <input type="number" className="input-field" placeholder="28" value={v.age ?? ""} onChange={e => set("age", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Sex</label>
          <select className="input-field" value={v.sex ?? ""} onChange={e => set("sex", e.target.value)}>
            <option value="">Select</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Height (cm)</label>
          <input type="number" className="input-field" placeholder="175" value={v.heightCm ?? ""} onChange={e => set("heightCm", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Weight (kg)</label>
          <input type="number" className="input-field" placeholder="80" value={v.weightKg ?? ""} onChange={e => set("weightKg", Number(e.target.value))} />
        </div>
      </div>
      <div>
        <label className="label">Body fat % <span className="text-brand-muted">(optional)</span></label>
        <input type="number" className="input-field" placeholder="Leave blank to estimate" value={v.bodyFatPct ?? ""} onChange={e => set("bodyFatPct", e.target.value ? Number(e.target.value) : undefined)} />
      </div>
    </div>
  );
}

const GOALS = [
  { value: "weight_loss", label: "🔥 Lose Weight" },
  { value: "muscle_gain", label: "💪 Build Muscle" },
  { value: "body_recomposition", label: "⚖️ Recomposition" },
  { value: "endurance", label: "🏃 Endurance" },
  { value: "strength", label: "🏋️ Get Stronger" },
  { value: "general_health", label: "❤️ General Health" },
];

function StepGoals({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">What's your main goal?</h2>
      <div className="grid grid-cols-2 gap-3">
        {GOALS.map(g => (
          <button key={g.value} type="button"
            className={`card-btn ${v.primaryGoal === g.value ? "ring-2 ring-brand-teal bg-brand-teal/10" : ""}`}
            onClick={() => set("primaryGoal", g.value)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Target weight (kg)</label>
          <input type="number" className="input-field" placeholder="74" value={v.targetWeightKg ?? ""} onChange={e => set("targetWeightKg", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Timeframe (weeks)</label>
          <input type="number" className="input-field" placeholder="12" min={4} max={52} value={v.timeframeWeeks ?? ""} onChange={e => set("timeframeWeeks", Number(e.target.value))} />
        </div>
      </div>
    </div>
  );
}

function StepFitness({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  const levels = [
    { value: "beginner", label: "🌱 Beginner", desc: "Less than 6 months" },
    { value: "intermediate", label: "⚡ Intermediate", desc: "6 months – 2 years" },
    { value: "advanced", label: "🔱 Advanced", desc: "2+ years consistent" },
  ];
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">How experienced are you?</h2>
      <div className="space-y-2">
        {levels.map(l => (
          <button key={l.value} type="button"
            className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${v.selfRating === l.value ? "border-brand-teal bg-brand-teal/10" : "border-brand-border bg-brand-surface"}`}
            onClick={() => set("selfRating", l.value)}>
            <span className="font-semibold">{l.label}</span>
            <span className="text-brand-muted text-sm ml-2">{l.desc}</span>
          </button>
        ))}
      </div>
      <div>
        <label className="label">Months training</label>
        <input type="number" className="input-field" placeholder="18" value={v.trainingAgeMonths ?? ""} onChange={e => set("trainingAgeMonths", Number(e.target.value))} />
      </div>
      <p className="text-brand-muted text-xs">Strength baselines (optional — leave blank to auto-estimate)</p>
      <div className="grid grid-cols-2 gap-3">
        {[["Squat (kg)", "squatKg"], ["Deadlift (kg)", "deadliftKg"], ["Bench press (kg)", "benchPressKg"], ["Overhead press (kg)", "overheadPressKg"]].map(([label, key]) => (
          <div key={key}>
            <label className="label">{label}</label>
            <input type="number" className="input-field" placeholder="–" value={v[key] ?? ""} onChange={e => set(key, e.target.value ? Number(e.target.value) : undefined)} />
          </div>
        ))}
      </div>
    </div>
  );
}

const DIET_TYPES = ["standard_omnivore","vegetarian","vegan","pescatarian","keto","paleo","mediterranean","halal","kosher"];
const ALLERGENS = ["gluten","dairy","nuts","eggs","soy","shellfish","fish","none"];

function StepDietary({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  const toggleAllergen = (a: string) => {
    const cur: string[] = v.allergies ?? [];
    set("allergies", cur.includes(a) ? cur.filter(x => x !== a) : [...cur, a]);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">How do you eat?</h2>
      <div>
        <label className="label">Diet type</label>
        <select className="input-field" value={v.dietType ?? ""} onChange={e => set("dietType", e.target.value)}>
          <option value="">Select diet</option>
          {DIET_TYPES.map(d => <option key={d} value={d}>{d.replace(/_/g," ")}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Allergies</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {ALLERGENS.map(a => (
            <button key={a} type="button"
              className={`px-3 py-1 rounded-full text-sm border transition-all ${(v.allergies ?? []).includes(a) ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted"}`}
              onClick={() => toggleAllergen(a)}>{a}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Meals per day</label>
          <input type="number" className="input-field" min={2} max={6} value={v.mealsPerDay ?? 4} onChange={e => set("mealsPerDay", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Weekly budget (USD)</label>
          <input type="number" className="input-field" placeholder="90" value={v.budgetPerWeekUsd ?? ""} onChange={e => set("budgetPerWeekUsd", Number(e.target.value))} />
        </div>
      </div>
      <div>
        <label className="label">Meal prep style</label>
        <select className="input-field" value={v.mealPrepStyle ?? ""} onChange={e => set("mealPrepStyle", e.target.value)}>
          <option value="">Select</option>
          <option value="daily_fresh">Fresh daily</option>
          <option value="batch_prep_weekly">Batch prep weekly</option>
          <option value="batch_prep_2x_weekly">Batch prep twice a week</option>
        </select>
      </div>
      <div>
        <label className="label">Calorie target</label>
        <select className="input-field" value={v.caloriePreference ?? "auto_calculate"} onChange={e => set("caloriePreference", e.target.value)}>
          <option value="auto_calculate">Auto-calculate from my profile</option>
          <option value="manual">I'll set it manually</option>
        </select>
      </div>
      {v.caloriePreference === "manual" && (
        <input type="number" className="input-field" placeholder="Daily calorie target (kcal)" value={v.manualCalorieTarget ?? ""} onChange={e => set("manualCalorieTarget", Number(e.target.value))} />
      )}
    </div>
  );
}

const BODY_PARTS = ["lower_back","upper_back","neck","shoulder_left","shoulder_right","elbow_left","elbow_right","wrist_left","wrist_right","hip_left","hip_right","knee_left","knee_right","ankle_left","ankle_right","hamstring","quadricep","calf","achilles"];

function StepInjuries({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  const injuries: any[] = v.currentInjuries ?? [];
  const addInjury = () => set("currentInjuries", [...injuries, { bodyPart: "", severity: "mild_discomfort", notes: "" }]);
  const removeInjury = (i: number) => set("currentInjuries", injuries.filter((_: any, idx: number) => idx !== i));
  const updateInjury = (i: number, key: string, val: string) => {
    const next = [...injuries];
    next[i] = { ...next[i], [key]: val };
    set("currentInjuries", next);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Any injuries?</h2>
      <p className="text-brand-muted text-sm">We'll never programme exercises that could make things worse.</p>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="w-4 h-4 accent-brand-teal" checked={v.hasInjuries ?? false} onChange={e => set("hasInjuries", e.target.checked)} />
        <span className="text-sm">I have current injuries</span>
      </label>
      {v.hasInjuries && (
        <div className="space-y-3">
          {injuries.map((inj: any, i: number) => (
            <div key={i} className="bg-brand-surface border border-brand-border rounded-xl p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <select className="input-field text-sm" value={inj.bodyPart} onChange={e => updateInjury(i, "bodyPart", e.target.value)}>
                  <option value="">Body part</option>
                  {BODY_PARTS.map(b => <option key={b} value={b}>{b.replace(/_/g," ")}</option>)}
                </select>
                <select className="input-field text-sm" value={inj.severity} onChange={e => updateInjury(i, "severity", e.target.value)}>
                  <option value="mild_discomfort">Mild discomfort</option>
                  <option value="moderate_pain">Moderate pain</option>
                  <option value="severe_avoid">Severe — avoid</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input className="input-field text-sm flex-1" placeholder="Notes (optional)" value={inj.notes ?? ""} onChange={e => updateInjury(i, "notes", e.target.value)} />
                <button type="button" onClick={() => removeInjury(i)} className="text-red-400 hover:text-red-300 text-sm px-2">✕</button>
              </div>
            </div>
          ))}
          <button type="button" onClick={addInjury} className="text-brand-teal text-sm hover:underline">+ Add injury</button>
        </div>
      )}
    </div>
  );
}

const EQUIPMENT_LIST = ["barbell","dumbbells","kettlebells","pull_up_bar","resistance_bands","cable_machine","smith_machine","leg_press","treadmill","bike","rowing_machine","bench_flat","bench_adjustable","squat_rack","battle_ropes","trx","medicine_ball","foam_roller","yoga_mat"];
const LOCATIONS = [
  { value: "full_gym", label: "🏋️ Full Commercial Gym" },
  { value: "home_basic", label: "🏠 Home — Basic" },
  { value: "home_fully_equipped", label: "🏠 Home — Fully Equipped" },
  { value: "outdoors_only", label: "🌳 Outdoors Only" },
  { value: "hotel_gym", label: "🏨 Hotel / Travel Gym" },
];

function StepEquipment({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  const eq: string[] = v.availableEquipment ?? [];
  const toggleEq = (e: string) => set("availableEquipment", eq.includes(e) ? eq.filter(x => x !== e) : [...eq, e]);
  const setLocation = (loc: string) => {
    set("trainingLocation", loc);
    if (loc === "full_gym") set("availableEquipment", EQUIPMENT_LIST);
    if (loc === "home_basic") set("availableEquipment", ["dumbbells","resistance_bands","pull_up_bar","yoga_mat"]);
    if (loc === "outdoors_only") set("availableEquipment", ["resistance_bands","yoga_mat"]);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Where do you train?</h2>
      <div className="space-y-2">
        {LOCATIONS.map(l => (
          <button key={l.value} type="button"
            className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${v.trainingLocation === l.value ? "border-brand-teal bg-brand-teal/10" : "border-brand-border bg-brand-surface"}`}
            onClick={() => setLocation(l.value)}>{l.label}</button>
        ))}
      </div>
      <div>
        <label className="label">Available equipment</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {EQUIPMENT_LIST.map(e => (
            <button key={e} type="button"
              className={`px-3 py-1 rounded-full text-sm border transition-all ${eq.includes(e) ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted"}`}
              onClick={() => toggleEq(e)}>{e.replace(/_/g," ")}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

const DAYS = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
const DAY_SHORT = ["M","T","W","T","F","S","S"];

function StepSchedule({ v, set }: { v: any; set: (k: string, val: any) => void }) {
  const preferred: string[] = v.preferredDays ?? [];
  const toggleDay = (d: string) => set("preferredDays", preferred.includes(d) ? preferred.filter(x => x !== d) : [...preferred, d]);
  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">When can you train?</h2>
      <div>
        <label className="label">Training days ({preferred.length} selected)</label>
        <div className="flex gap-2 mt-2">
          {DAYS.map((d, i) => (
            <button key={d} type="button"
              className={`w-9 h-9 rounded-full text-sm font-semibold border transition-all ${preferred.includes(d) ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted"}`}
              onClick={() => toggleDay(d)}>{DAY_SHORT[i]}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="label">Session duration: <strong>{v.sessionDurationMinutes ?? 60} min</strong></label>
        <input type="range" className="w-full mt-1" min={20} max={120} step={5} value={v.sessionDurationMinutes ?? 60} onChange={e => set("sessionDurationMinutes", Number(e.target.value))} />
        <div className="flex justify-between text-xs text-brand-muted"><span>20 min</span><span>120 min</span></div>
      </div>
      <div>
        <label className="label">Preferred time of day</label>
        <select className="input-field" value={v.preferredTimeOfDay ?? ""} onChange={e => set("preferredTimeOfDay", e.target.value)}>
          <option value="">No preference</option>
          <option value="morning">Morning</option>
          <option value="afternoon">Afternoon</option>
          <option value="evening">Evening</option>
        </select>
      </div>
    </div>
  );
}

function GeneratingStep() {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-6 text-center">
      <div className="w-16 h-16 border-4 border-brand-teal border-t-transparent rounded-full animate-spin" />
      <h2 className="text-2xl font-bold">Building your plan...</h2>
      <p className="text-brand-muted">Claude is generating your personalised workout plan.<br />ChatGPT is crafting your 7-day meal plan.</p>
      <p className="text-xs text-brand-muted">This takes about 20–30 seconds.</p>
    </div>
  );
}

// ─── Main Onboarding Page ─────────────────────────────────────────────────────

const STEPS = ["Personal","Goals","Fitness","Dietary","Injuries","Equipment","Schedule"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  // Each step stores its own partial state
  const [personal, setPersonalRaw] = useState<any>({});
  const [goals, setGoalsRaw] = useState<any>({});
  const [fitness, setFitnessRaw] = useState<any>({});
  const [dietary, setDietaryRaw] = useState<any>({ mealsPerDay: 4, caloriePreference: "auto_calculate", allergies: [] });
  const [injuries, setInjuriesRaw] = useState<any>({ hasInjuries: false, currentInjuries: [] });
  const [equipment, setEquipmentRaw] = useState<any>({ availableEquipment: [] });
  const [schedule, setScheduleRaw] = useState<any>({ preferredDays: [], sessionDurationMinutes: 60 });

  const setters = [
    (k: string, v: any) => setPersonalRaw((p: any) => ({ ...p, [k]: v })),
    (k: string, v: any) => setGoalsRaw((p: any) => ({ ...p, [k]: v })),
    (k: string, v: any) => setFitnessRaw((p: any) => ({ ...p, [k]: v })),
    (k: string, v: any) => setDietaryRaw((p: any) => ({ ...p, [k]: v })),
    (k: string, v: any) => setInjuriesRaw((p: any) => ({ ...p, [k]: v })),
    (k: string, v: any) => setEquipmentRaw((p: any) => ({ ...p, [k]: v })),
    (k: string, v: any) => setScheduleRaw((p: any) => ({ ...p, [k]: v })),
  ];

  const stepData = [personal, goals, fitness, dietary, injuries, equipment, schedule];
  const stepComponents = [
    <StepPersonal key="p" v={personal} set={setters[0]} />,
    <StepGoals key="g" v={goals} set={setters[1]} />,
    <StepFitness key="f" v={fitness} set={setters[2]} />,
    <StepDietary key="d" v={dietary} set={setters[3]} />,
    <StepInjuries key="i" v={injuries} set={setters[4]} />,
    <StepEquipment key="eq" v={equipment} set={setters[5]} />,
    <StepSchedule key="s" v={schedule} set={setters[6]} />,
  ];

  const isLast = step === STEPS.length - 1;

  async function handleNext() {
    if (!isLast) { setStep(s => s + 1); return; }
    setGenerating(true);
    setError("");

    const profile: UserProfile = {
      userId: uuidv4(),
      createdAt: new Date().toISOString(),
      personal: { name: personal.name, age: personal.age, sex: personal.sex, heightCm: personal.heightCm, weightKg: personal.weightKg, bodyFatPct: personal.bodyFatPct },
      goals: { primaryGoal: goals.primaryGoal, targetWeightKg: goals.targetWeightKg, timeframeWeeks: goals.timeframeWeeks },
      fitnessLevel: { selfRating: fitness.selfRating, trainingAgeMonths: fitness.trainingAgeMonths ?? 0, strengthBaselines: { squatKg: fitness.squatKg, deadliftKg: fitness.deadliftKg, benchPressKg: fitness.benchPressKg, overheadPressKg: fitness.overheadPressKg, pullUpsMaxReps: fitness.pullUpsMaxReps } },
      dietary: { dietType: dietary.dietType, allergies: dietary.allergies, mealsPerDay: dietary.mealsPerDay, mealPrepStyle: dietary.mealPrepStyle, budgetPerWeekUsd: dietary.budgetPerWeekUsd, caloriePreference: dietary.caloriePreference, manualCalorieTarget: dietary.manualCalorieTarget },
      injuryHistory: { hasInjuries: injuries.hasInjuries, currentInjuries: injuries.currentInjuries ?? [] },
      equipment: { trainingLocation: equipment.trainingLocation, availableEquipment: equipment.availableEquipment ?? [] },
      schedule: { daysPerWeek: schedule.preferredDays?.length ?? 3, preferredDays: schedule.preferredDays ?? [], sessionDurationMinutes: schedule.sessionDurationMinutes, preferredTimeOfDay: schedule.preferredTimeOfDay ?? "no_preference" },
    };

    try {
      const res = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      if (!res.ok) throw new Error(await res.text());
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message ?? "Something went wrong. Check your API keys in .env.local");
      setGenerating(false);
    }
  }

  if (generating) return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md"><GeneratingStep /></div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-brand-teal">FitAI Coach</h1>
          <p className="text-brand-muted text-sm mt-1">Your plan. Your pace. Always adapting.</p>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mb-6">
          {STEPS.map((_, i) => (
            <div key={i} className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-brand-teal" : i < step ? "w-2 bg-brand-teal/50" : "w-2 bg-brand-border"}`} />
          ))}
        </div>

        {/* Step label */}
        <p className="text-brand-muted text-xs text-center mb-4">Step {step + 1} of {STEPS.length} — {STEPS[step]}</p>

        {/* Step content */}
        <div className="bg-brand-surface border border-brand-border rounded-2xl p-6 shadow-xl">
          {stepComponents[step]}

          {error && <p className="mt-4 text-red-400 text-sm bg-red-400/10 rounded-lg p-3">{error}</p>}

          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <button type="button" onClick={() => setStep(s => s - 1)}
                className="flex-1 py-3 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:border-white transition-all">
                ← Back
              </button>
            )}
            <button type="button" onClick={handleNext}
              className="flex-1 py-3 rounded-xl bg-brand-teal text-black font-semibold hover:bg-brand-teal/90 transition-all">
              {isLast ? "Generate My Plan 🚀" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
