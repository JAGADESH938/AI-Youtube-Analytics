import OpenAI from "openai";
import { inngest } from "./client";
import ImageKit from "imagekit";
import Replicate from "replicate";
import {
  AiContentTable,
  AiThumbnailTable,
  TrendingKeywordsTable,
} from "@/configs/schema";
import { db } from "@/configs/db";
import moment from "moment";
import axios from "axios";

export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "test/hello.world" },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "1s");
    return { message: `Hello ${event.data.email}!` };
  }
);

function getImageKit() {
  return new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY || "",
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY || "",
    urlEndpoint:
      process.env.IMAGEKIT_URLENDPOINT ||
      process.env.IMAGEKIT_URL_ENDPOINT ||
      "",
  });
}

function getOpenRouterClient() {
  return new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  });
}

function getReplicateClient() {
  return new Replicate({
    auth: process.env.REPLICATE_API_KEY,
  });
}

function extractReplicateUrl(output: unknown): string {
  if (typeof output === "string") return output;
  if (Array.isArray(output) && output.length > 0) {
    return extractReplicateUrl(output[0]);
  }
  if (output && typeof output === "object" && "url" in output) {
    const urlVal = (output as { url: unknown }).url;
    if (typeof urlVal === "function") return String(urlVal());
    return String(urlVal);
  }
  throw new Error("Unexpected image generation output format");
}

function cleanJsonResponse(raw: string): string {
  return raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
}

export const GenerateAiThumbnail = inngest.createFunction(
  { id: "ai/generate-thumbnail" },
  { event: "ai/generate-thumbnail" },
  async ({ event, step }) => {
    const { userEmail, refImage, userInput } = await event.data;
    const imageKit = getImageKit();
    const openai = getOpenRouterClient();
    const replicate = getReplicateClient();

    const uploadedImageUrl = await step.run("UploadImage", async () => {
      if (refImage?.buffer) {
        const buffer = Buffer.from(refImage.buffer, "base64");
        const refImageResult = await imageKit.upload({
          file: buffer,
          fileName: refImage.name || `${Date.now()}.png`,
          isPublished: true,
          useUniqueFileName: true,
        });
        return refImageResult.url;
      }
      return null;
    });

    const generateThumbnailPrompt = await step.run(
      "generateThumbnailPrompt",
      async () => {
        const textPrompt = uploadedImageUrl
          ? `Referring to this thumbnail URL, write a text prompt to generate a YouTube thumbnail similar to the attached reference image with the following user input: ${userInput}. Only give me a text prompt, no other comment text.`
          : `Based on the user input, write a high quality professional YouTube thumbnail image prompt and add relevant icons, illustrations, or imagery as per title. UserInput: ${userInput}. Only give me a text prompt, no other comment text.`;

        const content: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
          { type: "text", text: textPrompt },
          ...(uploadedImageUrl
            ? [
                {
                  type: "image_url" as const,
                  image_url: { url: uploadedImageUrl },
                },
              ]
            : []),
        ];

        const completion = await openai.chat.completions.create({
          model: "mistralai/mixtral-8x7b-instruct",
          messages: [{ role: "user", content }],
        });

        return completion.choices[0]?.message?.content || String(userInput);
      }
    );

    const generateThumbnailImage = await step.run(
      "Generate Image",
      async () => {
        const output = await replicate.run("google/imagen-4-fast", {
          input: {
            prompt: generateThumbnailPrompt,
            aspect_ratio: "16:9",
            output_format: "png",
            safety_filter_level: "block_only_high",
          },
        });
        return extractReplicateUrl(output);
      }
    );

    const uploadThumbnail = await step.run("upload Thumbnail", async () => {
      const response = await axios.get(generateThumbnailImage, {
        responseType: "arraybuffer",
      });
      const imageBuffer = Buffer.from(response.data, "binary");
      const imageRef = await imageKit.upload({
        file: imageBuffer,
        fileName: `${Date.now()}.png`,
        isPublished: true,
        useUniqueFileName: true,
      });
      return imageRef.url;
    });

    await step.run("SaveToDb", async () => {
      return db
        .insert(AiThumbnailTable)
        .values({
          userInput,
          thumbnailUrl: uploadThumbnail,
          createdOn: moment().format("YYYY-MM-DD"),
          refImage: uploadedImageUrl,
          userEmail: userEmail || null,
        })
        .returning();
    });

    return uploadThumbnail;
  }
);

const AIContentGeneratorSystemPrompt = `
You are an expert YouTube SEO strategist and AI creative assistant. Based on the user input below, generate a JSON response only (no explanation):

- Generate **three YouTube video titles** optimized for SEO.
- Include an **SEO Score (1 to 100)** for each title.
- Write a **compelling YouTube video description** based on the topic.
- Generate **10 YouTube tags** relevant to the topic.
- Provide **two different high-quality image prompts** to generate professional YouTube thumbnails. Use different visual styles or concepts based on the input topic.

User Input: "{{user_input}}"

Return only JSON in the following format:

{
  "titles": [
    {
      "title": "Title 1",
      "seo_score": 87
    },
    {
      "title": "Title 2",
      "seo_score": 82
    },
    {
      "title": "Title 3",
      "seo_score": 78
    }
  ],
  "description": "Write a professional and engaging YouTube video description here based on the input.",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8", "tag9", "tag10"],
  "image_prompts": [
    "Professional thumbnail style prompt 1 based on the input title and topic.",
    "Professional thumbnail style prompt 2 with different visual concept based on the same topic."
  ]
}
Ensure the response includes real content based on the provided input and follows this JSON structure exactly. Do not include any explanation.`;

export const GenerateAIContent = inngest.createFunction(
  { id: "ai/generateContent" },
  { event: "ai/generateContent" },
  async ({ event, step }) => {
    const { userInput, userEmail } = await event.data;
    const imageKit = getImageKit();
    const openai = getOpenRouterClient();
    const replicate = getReplicateClient();

    const generateAiContent = await step.run("GenerateAiContent", async () => {
      const completion = await openai.chat.completions.create({
        model: "mistralai/mixtral-8x7b-instruct",
        messages: [
          {
            role: "user",
            content: AIContentGeneratorSystemPrompt.replace(
              "{{user_input}}",
              userInput
            ),
          },
        ],
      });

      const raw = cleanJsonResponse(
        completion.choices[0]?.message?.content || ""
      );

      try {
        return JSON.parse(raw);
      } catch {
        throw new Error("Failed to parse AI response: " + raw);
      }
    });

    const generateThumbnailImage = await step.run(
      "Generate Image",
      async () => {
        const prompt = generateAiContent?.image_prompts?.[0] || userInput;
        const output = await replicate.run("google/imagen-4-fast", {
          input: {
            prompt,
            aspect_ratio: "16:9",
            output_format: "png",
            safety_filter_level: "block_only_high",
          },
        });
        return extractReplicateUrl(output);
      }
    );

    const uploadThumbnail = await step.run("upload Thumbnail", async () => {
      const response = await axios.get(generateThumbnailImage, {
        responseType: "arraybuffer",
      });
      const imageBuffer = Buffer.from(response.data, "binary");

      const imageRef = await imageKit.upload({
        file: imageBuffer,
        fileName: `${Date.now()}.png`,
        isPublished: true,
        useUniqueFileName: true,
      });

      return imageRef.url;
    });

    const savedRows = await step.run("SaveToDb", async () => {
      return db
        .insert(AiContentTable)
        .values({
          content: generateAiContent,
          createdOn: moment().format("YYYY-MM-DD"),
          thumbnailUrl: uploadThumbnail,
          userEmail: userEmail || null,
          userInput,
        })
        .returning();
    });

    return {
      id: savedRows[0]?.id,
      userInput,
      createdOn: savedRows[0]?.createdOn,
      thumbnailUrl: uploadThumbnail,
      content: generateAiContent,
    };
  }
);

export const GetTrendingKeywords = inngest.createFunction(
  { id: "ai/trending-keywords" },
  { event: "ai/trending-keywords" },
  async ({ event, step }) => {
    const { userInput, userEmail } = event.data;

    const googleSearchResult = await step.run("GoogleSearchResult", async () => {
      const prompt = `
      Suggest popular YouTube video titles about: "${userInput}".
      Return a JSON array of only the video titles.
      Example: ["title 1", "title 2", "title 3"].
      `;

      const resp = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "mistralai/mixtral-8x7b-instruct",
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      const content = cleanJsonResponse(
        resp.data.choices?.[0]?.message?.content || "[]"
      );
      try {
        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    });

    const youtubeResult = await step.run("Youtube Result", async () => {
      const result = await axios.get(
        "https://www.googleapis.com/youtube/v3/search",
        {
          params: {
            part: "snippet",
            q: userInput,
            type: "video",
            key: process.env.YOUTUBE_API_KEY,
            maxResults: 5,
          },
        }
      );
      return (result.data.items ?? []).map(
        (item: { snippet?: { title?: string } }) => item?.snippet?.title
      );
    });

    const keywordsList = await step.run("generateKeywords", async () => {
      const prompt = `Given the user input "${userInput}" and video titles:
${JSON.stringify([...googleSearchResult, ...youtubeResult])}
Generate SEO keyword suggestions with score and related queries. Return ONLY valid JSON in this format:

{
  "main_keyword": "Example",
  "keywords": [
    {
      "keyword": "some keyword",
      "score": 85,
      "related_queries": ["related one", "related two"]
    }
  ]
}`;

      const resp = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "mistralai/mixtral-8x7b-instruct",
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      const rawJson = resp.data.choices?.[0]?.message?.content ?? "{}";
      const cleaned = cleanJsonResponse(rawJson);

      try {
        return JSON.parse(cleaned);
      } catch {
        throw new Error("Failed to parse trending keywords JSON: " + cleaned);
      }
    });

    await step.run("SaveToDb", async () => {
      await db.insert(TrendingKeywordsTable).values({
        keywordsData: keywordsList,
        userEmail: userEmail || null,
        createdOn: moment().format("YYYY-MM-DD"),
        userInput,
      });
    });

    return { keywordsData: keywordsList };
  }
);
