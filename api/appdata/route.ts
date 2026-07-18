import { NextResponse } from "next/server";
import { getAppData } from "@/lib/storage";

export async function GET() {
  const data = getAppData();
  return NextResponse.json(data);
}
