import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

type ProcessedVideo = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  viewsPerDay: number;
  engagementRate: number;
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("query")?.trim();

    if (!query) {
      return NextResponse.json({ error: "Missing query" }, { status: 400 });
    }

    const result = await axios.get(
      "https://www.googleapis.com/youtube/v3/search",
      {
        params: {
          part: "snippet",
          q: query,
          type: "video",
          maxResults: 20,
          key: process.env.YOUTUBE_API_KEY,
        },
      }
    );

    const videoIds = (result.data.items ?? [])
      .map((item: { id?: { videoId?: string } }) => item?.id?.videoId)
      .filter(Boolean)
      .join(",");

    if (!videoIds) {
      return NextResponse.json([]);
    }

    const videoResult = await axios.get(
      "https://www.googleapis.com/youtube/v3/videos",
      {
        params: {
          part: "statistics,snippet",
          id: videoIds,
          key: process.env.YOUTUBE_API_KEY,
        },
      }
    );

    const today = new Date();
    const videos: ProcessedVideo[] = (videoResult.data.items ?? []).map(
      (item: any) => {
        const viewCount = parseInt(item.statistics.viewCount || "0", 10);
        const likeCount = parseInt(item.statistics.likeCount || "0", 10);
        const commentCount = parseInt(item.statistics.commentCount || "0", 10);

        const publishDate = new Date(item.snippet.publishedAt);
        const daysSincePublished = Math.max(
          (today.getTime() - publishDate.getTime()) / (1000 * 60 * 60 * 24),
          1
        );

        const viewsPerDay = viewCount / daysSincePublished;
        const engagementRate =
          viewCount > 0 ? ((likeCount + commentCount) / viewCount) * 100 : 0;

        return {
          id: item.id,
          title: item.snippet.title,
          description: item.snippet.description,
          thumbnail: item.snippet.thumbnails.high.url,
          channelTitle: item.snippet.channelTitle,
          publishedAt: item.snippet.publishedAt,
          viewCount,
          likeCount,
          commentCount,
          viewsPerDay,
          engagementRate,
        };
      }
    );

    if (videos.length === 0) {
      return NextResponse.json([]);
    }

    const viewCounts = videos.map((v) => v.viewCount);
    const { iqr, lowerBound, upperBound } = calculateIQR(viewCounts);

    const avgViews =
      viewCounts.reduce((a, b) => a + b, 0) / viewCounts.length || 1;
    const maxViewsPerDay = Math.max(...videos.map((v) => v.viewsPerDay)) || 1;
    const maxEngagementRate =
      Math.max(...videos.map((v) => v.engagementRate)) || 1;

    const finalResult = videos.map((v) => {
      const isOutlier = v.viewCount < lowerBound || v.viewCount > upperBound;
      let outlierScore = 0;

      if (isOutlier && iqr > 0) {
        if (v.viewCount > upperBound) {
          outlierScore = (v.viewCount - upperBound) / iqr;
        } else if (v.viewCount < lowerBound) {
          outlierScore = (lowerBound - v.viewCount) / iqr;
        }
      }

      const smartScore =
        (v.viewCount / avgViews) * 0.5 +
        (v.viewsPerDay / maxViewsPerDay) * 0.3 +
        (v.engagementRate / maxEngagementRate) * 0.2;

      return {
        ...v,
        engagementRate: Number(v.engagementRate.toFixed(2)),
        viewsPerDay: Math.round(v.viewsPerDay),
        smartScore: Number(smartScore.toFixed(3)),
        isOutlier,
        outlierScore: Number(outlierScore.toFixed(2)),
      };
    });

    return NextResponse.json(finalResult);
  } catch (error) {
    console.error("Outlier search error:", error);
    return NextResponse.json(
      { error: "Failed to analyze outlier videos" },
      { status: 500 }
    );
  }
}

function calculateIQR(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length / 4)] ?? 0;
  const q3 = sorted[Math.floor((sorted.length * 3) / 4)] ?? 0;
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  return { q1, q3, iqr, lowerBound, upperBound };
}
