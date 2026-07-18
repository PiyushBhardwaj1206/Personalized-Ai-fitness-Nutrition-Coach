"use client";
import { useEffect, useState } from "react";
import NavBar from "@/components/NavBar";
import { Card, Badge, Spinner } from "@/components/Card";
import MacroRing from "@/components/MacroRing";
import type { AppData, DayMealPlan } from "@/lib/types";

const DAYS_FULL = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];

export default function MealsPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [selectedDay, setSelectedDay] = useState(0);
  const [expandedMeal, setExpandedMeal] = useState<number | null>(null);
  const [showShopping, setShowShopping] = useState(false);

  useEffect(() => {
    fetch("/api/appdata").then(r => r.json()).then((d: AppData) => {
      setData(d);
      const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
      setSelectedDay(todayIdx);
    });
  }, []);

  if (!data) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;

  const mealPlan = data.currentMealPlan;
  if (!mealPlan) return (
    <div className="min-h-screen flex items-center justify-center flex-col gap-3 pb-24">
      <p className="text-4xl">🥗</p>
      <p className="text-brand-muted">No meal plan yet. Complete onboarding first.</p>
      <NavBar />
    </div>
  );

  const dayPlan: DayMealPlan | undefined = mealPlan.days[selectedDay] ?? mealPlan.days.find(d => d.day === DAYS_FULL[selectedDay]);
  const macros = mealPlan.macroTargets;

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Meal Plan — Week {mealPlan.planWeek}</h1>
          <button onClick={() => setShowShopping(!showShopping)}
            className="text-brand-teal text-sm hover:underline">
            {showShopping ? "← Plan" : "🛒 Shopping"}
          </button>
        </div>

        {showShopping ? (
          <ShoppingListView items={mealPlan.shoppingList} batchNotes={mealPlan.batchPrepNotes} />
        ) : (
          <>
            {/* Day selector */}
            <div className="flex gap-1 overflow-x-auto pb-1">
              {DAYS_FULL.map((d, i) => (
                <button key={d} onClick={() => { setSelectedDay(i); setExpandedMeal(null); }}
                  className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs font-medium border transition-all
                    ${selectedDay === i ? "bg-brand-teal text-black border-brand-teal" : "border-brand-border text-brand-muted"}`}>
                  {d.slice(0, 3).toUpperCase()}
                </button>
              ))}
            </div>

            {dayPlan ? (
              <>
                {/* Macro summary */}
                <Card>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold capitalize">{dayPlan.day}</p>
                      <Badge color={dayPlan.dayType === "training" ? "teal" : "orange"}>
                        {dayPlan.dayType === "training" ? "Training day" : "Rest day"}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-brand-teal font-bold text-lg">{dayPlan.totals.kcal} kcal</p>
                      <p className="text-brand-muted text-xs">target {macros.calories}</p>
                    </div>
                  </div>
                  <div className="flex justify-around">
                    <MacroRing label="Protein" value={dayPlan.totals.protein} target={macros.proteinG} color="#FF6B35" />
                    <MacroRing label="Carbs" value={dayPlan.totals.carbs} target={macros.carbsG} color="#6C63FF" />
                    <MacroRing label="Fat" value={dayPlan.totals.fat} target={macros.fatG} color="#FFD166" />
                    <MacroRing label="Fibre" value={dayPlan.totals.fibre} target={macros.fibreG} color="#3ECFB2" />
                  </div>
                </Card>

                {/* Meals */}
                <div className="space-y-3">
                  {dayPlan.meals.map((meal, i) => (
                    <Card key={i}>
                      <button className="w-full text-left" onClick={() => setExpandedMeal(expandedMeal === i ? null : i)}>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{meal.name}</p>
                            {meal.mealTiming && <p className="text-brand-teal text-xs">{meal.mealTiming}</p>}
                            <p className="text-brand-muted text-sm mt-0.5">
                              {meal.macros.kcal} kcal · {meal.macros.protein}g protein
                            </p>
                          </div>
                          <span className="text-brand-muted ml-2">{expandedMeal === i ? "▲" : "▼"}</span>
                        </div>
                      </button>

                      {expandedMeal === i && (
                        <div className="mt-3 border-t border-brand-border pt-3 space-y-3">
                          {/* Ingredients */}
                          <div>
                            <p className="text-xs text-brand-muted font-semibold uppercase mb-1">Ingredients</p>
                            <div className="space-y-1">
                              {meal.ingredients.map((ing, j) => (
                                <div key={j} className="flex justify-between text-sm">
                                  <span>{ing.item}</span>
                                  <span className="text-brand-muted">{ing.grams}g</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          {/* Macros detail */}
                          <div className="grid grid-cols-4 gap-2 text-center text-xs">
                            {[["Kcal", meal.macros.kcal, "#3ECFB2"], ["Protein", meal.macros.protein, "#FF6B35"], ["Carbs", meal.macros.carbs, "#6C63FF"], ["Fat", meal.macros.fat, "#FFD166"]].map(([l, v, c]) => (
                              <div key={l as string} className="bg-brand-border/30 rounded-lg py-2">
                                <p className="font-bold" style={{ color: c as string }}>{v}</p>
                                <p className="text-brand-muted">{l}</p>
                              </div>
                            ))}
                          </div>
                          {/* Prep */}
                          <div>
                            <p className="text-xs text-brand-muted font-semibold uppercase mb-1">Prep</p>
                            <p className="text-sm text-white">{meal.prepInstructions}</p>
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </>
            ) : (
              <Card className="text-center py-8">
                <p className="text-brand-muted">No meal data for this day yet.</p>
              </Card>
            )}
          </>
        )}
      </div>
      <NavBar />
    </div>
  );
}

function ShoppingListView({ items, batchNotes }: { items: any[]; batchNotes: string }) {
  const sections = Array.from(new Set(items.map((i: any) => i.section as string)));
  const total = items.reduce((s, i) => s + (i.estimatedCostUsd ?? 0), 0);
  return (
    <div className="space-y-4">
      <Card className="border-brand-teal/30 bg-brand-teal/5">
        <p className="text-xs text-brand-teal font-semibold uppercase mb-1">Batch Prep Notes</p>
        <p className="text-sm">{batchNotes || "Cook proteins and grains on Sunday for the week."}</p>
      </Card>
      {sections.map(section => (
        <Card key={section}>
          <p className="font-semibold text-brand-teal mb-2">{section}</p>
          <div className="space-y-2">
            {items.filter(i => i.section === section).map((item, j) => (
              <div key={j} className="flex justify-between text-sm">
                <span>{item.name} <span className="text-brand-muted">({item.quantity})</span></span>
                <span className="text-brand-muted">${(item.estimatedCostUsd ?? 0).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Card className="flex justify-between font-bold">
        <span>Estimated total</span>
        <span className="text-brand-teal">${total.toFixed(2)}</span>
      </Card>
    </div>
  );
}
