export const RunStatus = async (runId: string) => {
  const response = await fetch(
    `/api/inngest/status?runId=${encodeURIComponent(runId)}`,
    { cache: "no-store" }
  );
  if (!response.ok) {
    throw new Error("Failed to fetch run status");
  }
  return response.json();
};
