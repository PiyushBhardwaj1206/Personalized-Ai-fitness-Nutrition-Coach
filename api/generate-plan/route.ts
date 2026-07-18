import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { saveProfile, saveWorkoutPlan, saveMealPlan } from "@/lib/storage";
import { calculateMacros } from "@/lib/utils";
import { buildWorkoutPrompt, buildMealPrompt, TRAINER_SYSTEM_PROMPT, DIETITIAN_SYSTEM_PROMPT } from "@/lib/prompts";
import type { UserProfile, WorkoutPlan, MealPlan } from "@/lib/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { profile }: { profile: UserProfile } = await req.json();
    saveProfile(profile);
    const macros = calculateMacros(profile);

    // ── GPT-4o: Workout plan ──────────────────────────────────────────────────
    const workoutMsg = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      messages: [
        { role: "system", content: TRAINER_SYSTEM_PROMPT },
        { role: "user", content: buildWorkoutPrompt(profile, 1) },
      ],
    });

    const workoutRaw = workoutMsg.choices[0].message.content ?? "{}";
    let workoutData: any = {};
    try {
      const match = workoutRaw.match(/\{[\s\S]*\}/);
      workoutData = JSON.parse(match ? match[0] : workoutRaw);
    } catch {
      workoutData = { trainingSplit: "AI Generated", sessions: [], coachingNotes: workoutRaw };
    }

    const workoutPlan: WorkoutPlan = {
      userId: profile.userId,
      planWeek: 1,
      generatedAt: new Date().toISOString(),
      trainingSplit: workoutData.trainingSplit ?? "Custom",
      calorieTargetKcal: macros.calories,
      sessions: workoutData.sessions ?? [],
      rawResponse: workoutRaw,
    };
    saveWorkoutPlan(workoutPlan);

    // ── GPT-4o: Meal plan ─────────────────────────────────────────────────────
    const mealMsg = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      messages: [
        { role: "system", content: DIETITIAN_SYSTEM_PROMPT },
        { role: "user", content: buildMealPrompt(profile, macros, 1) },
      ],
    });

    const mealRaw = mealMsg.choices[0].message.content ?? "{}";
    let mealData: any = {};
    try {
      const match = mealRaw.match(/\{[\s\S]*\}/);
      mealData = JSON.parse(match ? match[0] : mealRaw);
    } catch {
      mealData = { days: [], shoppingList: [], batchPrepNotes: mealRaw };
    }

    const mealPlan: MealPlan = {
      userId: profile.userId,
      planWeek: 1,
      generatedAt: new Date().toISOString(),
      macroTargets: macros,
      days: mealData.days ?? [],
      shoppingList: mealData.shoppingList ?? [],
      batchPrepNotes: mealData.batchPrepNotes ?? "",
      rawResponse: mealRaw,
    };
    saveMealPlan(mealPlan);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("generate-plan error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
