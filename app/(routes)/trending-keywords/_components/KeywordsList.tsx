import React from "react";
import { KeywordList } from "../page";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  keywordsList: KeywordList | undefined;
  loading: boolean;
};

function KeywordsList({ keywordsList, loading }: Props) {
  return (
    <div className="mt-10">
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Skeleton className="w-full rounded-lg h-10" />
          <Skeleton className="w-full rounded-lg h-10" />
          <Skeleton className="w-full rounded-lg h-10" />
          <Skeleton className="w-full rounded-lg h-10" />
          <Skeleton className="w-full rounded-lg h-10" />
          <Skeleton className="w-full rounded-lg h-10" />
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {keywordsList?.keywordsData?.keywords?.map((item, index) => (
          <div
            key={`${item.keyword}-${index}`}
            className="flex flex-col gap-1 bg-secondary p-3 rounded-md"
          >
            <div className="flex justify-between items-center">
              <span className="font-medium">{item.keyword}</span>
              <span className="bg-yellow-500 text-white rounded-full p-1 px-2 text-sm">
                {item.score}
              </span>
            </div>
            {item.related_queries?.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Related: {item.related_queries.join(", ")}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default KeywordsList;
