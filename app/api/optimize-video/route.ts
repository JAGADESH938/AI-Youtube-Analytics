// File: app/api/optimize-video/route.ts

import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY!; // Add to .env.local

function extractVideoId(link: string): string | null {
  const trimmed = link.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "") || null;
    }
    return parsed.searchParams.get("v");
  } catch {
    return trimmed.split("v=")[1]?.split("&")[0] || null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { videoLinks } = await req.json();

    if (!Array.isArray(videoLinks) || videoLinks.length === 0) {
      return NextResponse.json(
        { error: "Please provide at least one YouTube URL" },
        { status: 400 }
      );
    }

    let bestScore = -Infinity;
    let bestVideo = null;

    for (const link of videoLinks) {
      const videoId = extractVideoId(String(link));
      if (!videoId) continue;

      const response = await axios.get(
        "https://www.googleapis.com/youtube/v3/videos",
        {
          params: {
            part: "snippet",
            id: videoId,
            key: YOUTUBE_API_KEY,
          },
        }
      );
      const data = response.data;

      if (!data.items || data.items.length === 0) continue;

      const video = data.items[0].snippet;
      const score = video.description?.length || 0;

      if (score > bestScore) {
        bestScore = score;
        bestVideo = {
          title: video.title,
          description: video.description,
          url: link,
        };
      }
    }

    if (!bestVideo) {
      return NextResponse.json({ error: 'No valid videos found' }, { status: 400 });
    }

    return NextResponse.json(bestVideo);
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
