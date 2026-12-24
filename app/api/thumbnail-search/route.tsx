import axios from "axios";
import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

function getOpenRouterClient() {
  return new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  });
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let query = searchParams.get("query");
    const thumbnailUrl = searchParams.get("thumbnailUrl");

    if (thumbnailUrl) {
      const openai = getOpenRouterClient();
      const completion = await openai.chat.completions.create({
        model: "google/gemini-2.0-flash-exp:free",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Describe this thumbnail in short keywords suitable for searching similar YouTube videos. Give me tags with comma separated. Do not give any comment text, Maximum 5 tags.",
              },
              {
                type: "image_url",
                image_url: {
                  url: thumbnailUrl,
                },
              },
            ],
          },
        ],
      });

      const resultContent = completion.choices[0]?.message?.content;
      if (typeof resultContent === "string") {
        query = resultContent;
      }
    }

    if (!query || !query.trim()) {
      return NextResponse.json(
        { error: "Missing search query or thumbnailUrl" },
        { status: 400 }
      );
    }

    const searchResp = await axios.get(
      "https://www.googleapis.com/youtube/v3/search",
      {
        params: {
          part: "snippet",
          q: query.trim(),
          type: "video",
          maxResults: 20,
          key: process.env.YOUTUBE_API_KEY,
        },
      }
    );

    const videoIds = (searchResp.data.items ?? [])
      .map((item: { id?: { videoId?: string } }) => item?.id?.videoId)
      .filter(Boolean)
      .join(",");

    if (!videoIds) {
      return NextResponse.json([]);
    }

    const videoResp = await axios.get(
      "https://www.googleapis.com/youtube/v3/videos",
      {
        params: {
          part: "statistics,snippet",
          id: videoIds,
          key: process.env.YOUTUBE_API_KEY,
        },
      }
    );

    const finalResult = (videoResp.data.items ?? []).map((item: any) => ({
      id: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.high.url,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      viewCount: item.statistics.viewCount ?? "0",
      likeCount: item.statistics.likeCount ?? "0",
      commentCount: item.statistics.commentCount ?? "0",
    }));

    return NextResponse.json(finalResult);
  } catch (error) {
    console.error("Thumbnail search error:", error);
    return NextResponse.json(
      { error: "Failed to search thumbnails" },
      { status: 500 }
    );
  }
}
