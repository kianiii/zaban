import { NextResponse } from "next/server";
import { readProgress, updateTask } from "@/lib/db";
import { schedule } from "@/lib/schedule";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const tasks = new Map(schedule.flatMap(day => day.tasks.map(task => [task.id, task] as const)));
const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return NextResponse.json(await readProgress(), { headers: noStore });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Progress unavailable" }, { status: 503, headers: noStore });
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const task = tasks.get(body?.taskId);
  if (!task || typeof body?.done !== "boolean") {
    return NextResponse.json({ error: "Invalid task" }, { status: 400 });
  }
  try {
    return NextResponse.json(await updateTask(task, body.done), { headers: noStore });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Progress unavailable" }, { status: 503, headers: noStore });
  }
}