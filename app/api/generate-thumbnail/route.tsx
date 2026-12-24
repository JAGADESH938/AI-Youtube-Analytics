import { db } from "@/configs/db";
import { AiThumbnailTable } from "@/configs/schema";
import { inngest } from "@/inngest/client";
import { currentUser } from "@clerk/nextjs/server";
import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

const getFileBufferData = async (file: File) => {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  return {
    name: file.name,
    type: file.type,
    size: file.size,
    buffer: buffer.toString("base64"),
  };
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const refImage = formData.get("refImage") as File | null;
    const faceImage = formData.get("faceImage") as File | null;
    const userInput = formData.get("userInput");
    const user = await currentUser();

    if (!userInput || typeof userInput !== "string") {
      return NextResponse.json(
        { error: "Missing user input" },
        { status: 400 }
      );
    }

    const inputData = {
      userInput,
      refImage: refImage ? await getFileBufferData(refImage) : null,
      faceImage: faceImage ? await getFileBufferData(faceImage) : null,
      userEmail: user?.primaryEmailAddress?.emailAddress ?? null,
    };

    const result = await inngest.send({
      name: "ai/generate-thumbnail",
      data: inputData,
    });

    return NextResponse.json({ runId: result.ids[0] });
  } catch (error) {
    console.error("Error triggering thumbnail generation:", error);
    return NextResponse.json(
      { error: "Failed to trigger thumbnail generation" },
      { status: 500 }
    );
  }
}

export async function GET(_req: NextRequest) {
  try {
    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;

    if (!email) {
      return NextResponse.json([], { status: 200 });
    }

    const result = await db
      .select()
      .from(AiThumbnailTable)
      .where(eq(AiThumbnailTable.userEmail, email))
      .orderBy(desc(AiThumbnailTable.id));

    const thumbnails = result.map((t) => ({
      id: t.id,
      thumbnailUrl: t.thumbnailUrl,
      refImage: t.refImage,
      userInput: t.userInput,
    }));

    return NextResponse.json(thumbnails, { status: 200 });
  } catch (error) {
    console.error("Error fetching thumbnails:", error);
    return NextResponse.json(
      { error: "Failed to fetch thumbnails" },
      { status: 500 }
    );
  }
}
