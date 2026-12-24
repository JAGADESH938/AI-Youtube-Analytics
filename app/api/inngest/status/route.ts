import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const runId = searchParams.get("runId");

    if (!runId) {
      return NextResponse.json({ error: "Missing runId" }, { status: 400 });
    }

    const baseUrl =
      process.env.INNGEST_SERVER_URL ||
      process.env.NEXT_PUBLIC_INNGEST_SERVER_URL ||
      "http://127.0.0.1:8288/v1/events";

    const normalizedBase = baseUrl.replace(/\/+$/, "");
    const headers: HeadersInit = {};

    if (process.env.INNGEST_SIGNING_KEY) {
      headers.Authorization = `Bearer ${process.env.INNGEST_SIGNING_KEY}`;
    }

    const response = await fetch(
      `${normalizedBase}/${encodeURIComponent(runId)}/runs`,
      {
        headers,
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to fetch Inngest run status" },
        { status: response.status }
      );
    }

    const json = await response.json();
    return NextResponse.json(json.data ?? []);
  } catch (error) {
    console.error("Error fetching Inngest status:", error);
    return NextResponse.json(
      { error: "Failed to fetch run status" },
      { status: 500 }
    );
  }
}
