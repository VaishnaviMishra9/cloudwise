import { NextResponse } from "next/server";
import { HACKATHON_META } from "@/config/cloudConfig";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    roll_no: process.env.STUDENT_ROLL_NO || HACKATHON_META.rollNo,
    problem: HACKATHON_META.problemNumber,
    commit: process.env.GIT_COMMIT_SHA || "dev",
  });
}
