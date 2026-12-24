"use client";

import { Button } from "@/components/ui/button";
import axios from "axios";
import { Loader2, Search } from "lucide-react";
import React, { useState } from "react";
import KeywordsList from "./_components/KeywordsList";
import { RunStatus } from "@/services/GlobalApi";
import { toast } from "sonner";

type KeyWords = {
  keyword: string;
  score: number;
  related_queries: string[];
};

export type SEOKeywordData = {
  main_keyword: string;
  keywords: KeyWords[];
};

export type KeywordList = {
  keywordsData: SEOKeywordData;
};

function TrendingKeywords() {
  const [userInput, setUserInput] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [keywordsList, setKeywordsList] = useState<KeywordList>();

  const onFind = async () => {
    try {
      setLoading(true);
      const result = await axios.get(
        `/api/trending-keywords?query=${encodeURIComponent(userInput)}`
      );

      while (true) {
        const runStatus = await RunStatus(result.data.runId);
        const status = runStatus?.[0]?.status;

        if (status === "Completed") {
          const output = runStatus[0]?.output;
          setKeywordsList(Array.isArray(output) ? output[0] : output);
          break;
        }
        if (
          status === "Cancelled" ||
          status === "Cancel" ||
          status === "Failed"
        ) {
          toast.error("Keyword search failed or was cancelled.");
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to fetch trending keywords.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="px-10 md:px-20 lg:px-40">
        <div className="flex flex-col items-center justify-center mt-5 gap-2">
          <h2 className="font-bold text-4xl">
            YouTube Trending Keywords 🔥🎥📈
          </h2>
          <p className="text-gray-400 text-center mt-6">
            Discover the latest YouTube trending keywords updated in real-time
            to boost your content strategy. Stay ahead with the most searched
            topics across categories and regions.
          </p>
        </div>
        <div className="px-2 border rounded-xl flex gap-2 items-center bg-secondary mt-5">
          <input
            type="text"
            placeholder="Enter keywords which you want to find"
            className="w-full p-2 outline-none bg-transparent"
            value={userInput}
            onChange={(event) => setUserInput(event.target.value)}
          />
          <Button onClick={onFind} disabled={loading || !userInput.trim()}>
            {loading ? <Loader2 className="animate-spin" /> : <Search />}
            Search
          </Button>
        </div>
      </div>
      <KeywordsList loading={loading} keywordsList={keywordsList} />
      <div className="p-6" />
    </div>
  );
}

export default TrendingKeywords;
