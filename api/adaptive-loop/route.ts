import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getAppData, saveWorkoutPlan, saveMealPlan, getWeekCheckIns, incrementWeek } from "@/lib/storage";
import { calculateMacros, classifyWeek } from "@/lib/utils";
import { buildAdaptivePrompt, buildMealPrompt, TRAINER_SYSTEM_PROMPT, DIETITIAN_SYSTEM_PROMPT } from "@/lib/prompts";
import type { WorkoutPlan, MealPlan } from "@/lib/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(_req: NextRequest) {
  try {
    const data = getAppData();
    if (!data.profile || !data.currentWorkoutPlan) {
      return NextResponse.json({ error: "No profile or plan found" }, { status: 400 });
    }

    const { profile, currentWorkoutPlan, currentWeek } = data;
    const checkIns = getWeekCheckIns(currentWeek);
    const classification = classifyWeek(checkIns);
    const macros = calculateMacros(profile);

    // ── GPT-4o: Adaptive workout plan ─────────────────────────────────────────
    const workoutMsg = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      messages: [
        { role: "system", content: TRAINER_SYSTEM_PROMPT },
        { role: "user", content: buildAdaptivePrompt(profile, currentWorkoutPlan, checkIns, currentWeek) },
      ],
    });

    const raw = workoutMsg.choices[0].message.content ?? "{}";
    let parsed: any = {};
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(match ? match[0] : raw);
    } catch {
      parsed = { sessions: currentWorkoutPlan.sessions, coachingMessage: raw, classificationLabel: classification };
    }

    const newWeek = currentWeek + 1;
    const newPlan: WorkoutPlan = {
      userId: profile.userId,
      planWeek: newWeek,
      generatedAt: new Date().toISOString(),
      trainingSplit: parsed.trainingSplit ?? currentWorkoutPlan.trainingSplit,
      calorieTargetKcal: macros.calories,
      sessions: parsed.sessions ?? currentWorkoutPlan.sessions,
      rawResponse: raw,
    };
    saveWorkoutPlan(newPlan);

    // ── GPT-4o: New meal plan ─────────────────────────────────────────────────
    const mealMsg = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      messages: [
        { role: "system", content: DIETITIAN_SYSTEM_PROMPT },
        { role: "user", content: buildMealPrompt(profile, macros, newWeek) },
      ],
    });

    const mealRaw = mealMsg.choices[0].message.content ?? "{}";
    let mealData: any = {};
    try {
      const match = mealRaw.match(/\{[\s\S]*\}/);
      mealData = JSON.parse(match ? match[0] : mealRaw);
    } catch {
      mealData = { days: [], shoppingList: [], batchPrepNotes: "" };
    }

    const newMeal: MealPlan = {
      userId: profile.userId,
      planWeek: newWeek,
      generatedAt: new Date().toISOString(),
      macroTargets: macros,
      days: mealData.days ?? [],
      shoppingList: mealData.shoppingList ?? [],
      batchPrepNotes: mealData.batchPrepNotes ?? "",
      rawResponse: mealRaw,
    };
    saveMealPlan(newMeal);
    incrementWeek();

    return NextResponse.json({
      success: true,
      newWeek,
      classificationLabel: parsed.classificationLabel ?? classification,
      coachingMessage: parsed.coachingMessage ?? "",
    });
  } catch (err: any) {
    console.error("adaptive-loop error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
