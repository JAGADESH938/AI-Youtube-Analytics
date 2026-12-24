import { inngest } from "@/inngest/client";
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userInput = searchParams.get("query")?.trim();
    const user = await currentUser();

    if (!userInput) {
      return NextResponse.json({ error: "Missing query" }, { status: 400 });
    }

    const result = await inngest.send({
      name: "ai/trending-keywords",
      data: {
        userInput,
        userEmail: user?.primaryEmailAddress?.emailAddress ?? null,
      },
    });

    return NextResponse.json({ runId: result.ids[0] });
  } catch (error) {
    console.error("Error triggering trending keywords:", error);
    return NextResponse.json(
      { error: "Failed to trigger trending keywords" },
      { status: 500 }
    );
  }
}
