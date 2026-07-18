import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getAppData, saveWorkoutPlan } from "@/lib/storage";
import { buildInjuryPrompt, TRAINER_SYSTEM_PROMPT } from "@/lib/prompts";
import type { WorkoutPlan } from "@/lib/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { bodyPart, severity, notes } = await req.json();
    const data = getAppData();

    if (!data.profile || !data.currentWorkoutPlan) {
      return NextResponse.json({ error: "No profile or plan found" }, { status: 400 });
    }

    const { profile, currentWorkoutPlan } = data;

    const msg = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 3000,
      messages: [
        { role: "system", content: TRAINER_SYSTEM_PROMPT },
        { role: "user", content: buildInjuryPrompt(profile, currentWorkoutPlan, bodyPart, severity, notes) },
      ],
    });

    const raw = msg.choices[0].message.content ?? "{}";
    let parsed: any = {};
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(match ? match[0] : raw);
    } catch {
      parsed = { sessions: currentWorkoutPlan.sessions, recoveryGuidance: raw };
    }

    const modifiedPlan: WorkoutPlan = {
      ...currentWorkoutPlan,
      sessions: parsed.sessions ?? currentWorkoutPlan.sessions,
      rawResponse: raw,
    };
    saveWorkoutPlan(modifiedPlan);

    return NextResponse.json({
      success: true,
      affectedSessions: parsed.affectedSessions ?? [],
      substitutions: parsed.substitutions ?? [],
      removedExercises: parsed.removedExercises ?? [],
      recoveryGuidance: parsed.recoveryGuidance ?? "",
      physioNote: parsed.physioNote ?? "",
      reEntryPlan: parsed.reEntryPlan ?? "",
    });
  } catch (err: any) {
    console.error("injury-modify error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
