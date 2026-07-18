"use client";
import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend
} from "recharts";
import NavBar from "@/components/NavBar";
import { Card, Badge, Spinner } from "@/components/Card";
import type { AppData, ProgressPoint } from "@/lib/types";

type Tab = "strength" | "body" | "nutrition";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-brand-surface border border-brand-border rounded-xl p-3 text-xs">
      <p className="text-brand-muted mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
};

export default function ProgressPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [tab, setTab] = useState<Tab>("strength");

  useEffect(() => {
    fetch("/api/appdata").then(r => r.json()).then(setData);
  }, []);

  if (!data) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;

  const history: ProgressPoint[] = data.progressHistory ?? [];
  const profile = data.profile;

  // Format dates for X axis
  const chartData = history.map(p => ({
    ...p,
    date: new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  }));

  // KPIs
  const latest = history[history.length - 1];
  const first = history[0];
  const weightChange = latest?.weightKg && first?.weightKg ? (latest.weightKg - first.weightKg).toFixed(1) : null;
  const avgAdherence = history.length > 0 ? Math.round(history.reduce((s, p) => s + (p.adherencePct ?? 0), 0) / history.length) : 0;
  const totalSessions = data.checkIns.filter(c => c.workoutLog.sessionCompleted).length;

  const tabs: { key: Tab; label: string }[] = [
    { key: "strength", label: "💪 Strength" },
    { key: "body", label: "⚖️ Body" },
    { key: "nutrition", label: "🥗 Nutrition" },
  ];

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-4">
        <h1 className="text-xl font-bold">Progress</h1>

        {/* KPI tiles */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="text-center py-3">
            <p className="text-2xl font-bold text-brand-teal">{totalSessions}</p>
            <p className="text-brand-muted text-xs">Sessions done</p>
          </Card>
          <Card className="text-center py-3">
            <p className={`text-2xl font-bold ${weightChange && Number(weightChange) < 0 ? "text-brand-teal" : "text-brand-orange"}`}>
              {weightChange !== null ? `${Number(weightChange) > 0 ? "+" : ""}${weightChange}kg` : "–"}
            </p>
            <p className="text-brand-muted text-xs">Weight change</p>
          </Card>
          <Card className="text-center py-3">
            <p className={`text-2xl font-bold ${avgAdherence >= 90 ? "text-brand-teal" : avgAdherence >= 70 ? "text-brand-orange" : "text-red-400"}`}>
              {avgAdherence}%
            </p>
            <p className="text-brand-muted text-xs">Avg adherence</p>
          </Card>
        </div>

        {/* 12-week projection */}
        {profile && latest?.weightKg && (
          <Card className="border-brand-teal/30 bg-brand-teal/5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-brand-teal font-semibold uppercase">12-Week Projection</p>
                <p className="text-white mt-1">
                  At current rate → <strong>{(latest.weightKg + (Number(weightChange ?? 0) / Math.max(data.currentWeek, 1)) * (profile.goals.timeframeWeeks - data.currentWeek)).toFixed(1)} kg</strong>
                </p>
                <p className="text-brand-muted text-xs">Target: {profile.goals.targetWeightKg} kg</p>
              </div>
              <Badge color={Math.abs(latest.weightKg - profile.goals.targetWeightKg) < 3 ? "teal" : "orange"}>
                {Math.abs(latest.weightKg - profile.goals.targetWeightKg) < 3 ? "On track" : "Keep going"}
              </Badge>
            </div>
          </Card>
        )}

        {/* Tab selector */}
        <div className="flex gap-2">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-all
                ${tab === t.key ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {history.length === 0 ? (
          <Card className="text-center py-10">
            <p className="text-3xl mb-2">📊</p>
            <p className="text-brand-muted">No data yet. Log workouts and check-ins to see your progress.</p>
          </Card>
        ) : (
          <>
            {tab === "strength" && (
              <Card>
                <p className="font-semibold mb-3">Estimated 1RM — Key Lifts (kg)</p>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
                    <XAxis dataKey="date" tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11, color: "#A0A8BF" }} />
                    <Line type="monotone" dataKey="squatEst1rm" name="Squat" stroke="#3ECFB2" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="deadliftEst1rm" name="Deadlift" stroke="#A0A8BF" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="benchEst1rm" name="Bench" stroke="#FF6B35" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="ohpEst1rm" name="OHP" stroke="#6C63FF" strokeWidth={2} dot={false} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}

            {tab === "body" && (
              <>
                <Card>
                  <p className="font-semibold mb-3">Body Weight (kg)</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
                      <XAxis dataKey="date" tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <YAxis domain={["auto", "auto"]} tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <Tooltip content={<CustomTooltip />} />
                      {profile?.goals.targetWeightKg && (
                        <ReferenceLine y={profile.goals.targetWeightKg} stroke="#3ECFB2" strokeDasharray="4 4" label={{ value: "Target", fill: "#3ECFB2", fontSize: 10 }} />
                      )}
                      <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#3ECFB2" strokeWidth={2} dot={{ fill: "#3ECFB2", r: 3 }} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
                {chartData.some(p => p.bodyFatPct) && (
                  <Card>
                    <p className="font-semibold mb-3">Body Fat %</p>
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
                        <XAxis dataKey="date" tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                        <YAxis tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line type="monotone" dataKey="bodyFatPct" name="Body fat %" stroke="#FF6B35" strokeWidth={2} dot={false} connectNulls />
                      </LineChart>
                    </ResponsiveContainer>
                  </Card>
                )}
              </>
            )}

            {tab === "nutrition" && (
              <>
                <Card>
                  <p className="font-semibold mb-3">Daily Calories vs Target</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
                      <XAxis dataKey="date" tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <YAxis tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <Tooltip content={<CustomTooltip />} />
                      {data.currentMealPlan?.macroTargets.calories && (
                        <ReferenceLine y={data.currentMealPlan.macroTargets.calories} stroke="#A0A8BF" strokeDasharray="4 4" />
                      )}
                      <Line type="monotone" dataKey="caloriesActual" name="Calories" stroke="#3ECFB2" strokeWidth={2} dot={false} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
                <Card>
                  <p className="font-semibold mb-3">Protein (g) per Day</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
                      <XAxis dataKey="date" tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <YAxis tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <Tooltip content={<CustomTooltip />} />
                      {data.currentMealPlan?.macroTargets.proteinG && (
                        <ReferenceLine y={data.currentMealPlan.macroTargets.proteinG} stroke="#FF6B35" strokeDasharray="4 4" />
                      )}
                      <Line type="monotone" dataKey="proteinG" name="Protein (g)" stroke="#FF6B35" strokeWidth={2} dot={false} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
                <Card>
                  <p className="font-semibold mb-3">Adherence % (7-day rolling)</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A2D3A" />
                      <XAxis dataKey="date" tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#A0A8BF", fontSize: 10 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <ReferenceLine y={80} stroke="#3ECFB2" strokeDasharray="4 4" />
                      <Line type="monotone" dataKey="adherencePct" name="Adherence %" stroke="#6C63FF" strokeWidth={2} dot={false} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
              </>
            )}
          </>
        )}
      </div>
      <NavBar />
    </div>
  );
}
