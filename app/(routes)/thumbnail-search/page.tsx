"use client";

import { Button } from "@/components/ui/button";
import axios from "axios";
import { Loader2, Search } from "lucide-react";
import React, { useState } from "react";
import ThumbnailSearchList from "./_component/ThumbnailSearchList";
import VideoListSkeleton from "@/app/_components/VideoListSkeleton";
import { toast } from "sonner";

export type VideoInfo = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: string;
  likeCount: string;
  commentCount: string;
};

function ThumbnailSearch() {
  const [userInput, setUserInput] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [videoList, setVideoList] = useState<VideoInfo[]>();

  const onSearch = async () => {
    try {
      setLoading(true);
      const result = await axios.get(
        `/api/thumbnail-search?query=${encodeURIComponent(userInput)}`
      );
      setVideoList(result.data);
    } catch (e) {
      console.error(e);
      toast.error("Failed to search thumbnails");
    } finally {
      setLoading(false);
    }
  };

  const SearchSimilarThumbnail = async (url: string) => {
    try {
      setLoading(true);
      const result = await axios.get(
        `/api/thumbnail-search?thumbnailUrl=${encodeURIComponent(url)}`
      );
      setVideoList(result.data);
    } catch (e) {
      console.error(e);
      toast.error("Failed to search similar thumbnails");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="px-10 md:px-20 lg:px-40">
        <div className="flex flex-col items-center justify-center mt-5 gap-2">
          <h2 className="font-bold text-4xl">AI Thumbnail Search 🔍✨</h2>
          <p className="text-gray-400 text-center mt-6">
            Discover thumbnails that match your content using smart AI-powered
            search. Just enter a title or keyword and get visually similar
            YouTube thumbnails in seconds!
          </p>
        </div>
        <div className="px-2 border rounded-xl flex gap-2 items-center bg-secondary mt-5">
          <input
            type="text"
            placeholder="Enter any value to search"
            className="w-full p-2 outline-none bg-transparent"
            value={userInput}
            onChange={(event) => setUserInput(event.target.value)}
          />
          <Button onClick={onSearch} disabled={loading || !userInput.trim()}>
            {loading ? <Loader2 className="animate-spin" /> : <Search />}
            Search
          </Button>
        </div>
      </div>

      <div>
        {loading ? (
          <VideoListSkeleton />
        ) : (
          <ThumbnailSearchList
            videoList={videoList}
            SearchSimilarThumbnail={SearchSimilarThumbnail}
          />
        )}
      </div>
    </div>
  );
}

export default ThumbnailSearch;
