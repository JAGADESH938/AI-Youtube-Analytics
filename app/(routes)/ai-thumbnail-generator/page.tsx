"use client";

import { RunStatus } from "@/services/GlobalApi";
import axios from "axios";
import { ArrowUp, ImagePlusIcon, Loader2, User, X } from "lucide-react";
import Image from "next/image";
import React, { useState } from "react";
import ThumbnailList from "./_components/ThumbnailList";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";

function AiThumbnailGenerator() {
  const [userInput, setUserInput] = useState<string>("");
  const [referenceImage, setReferenceImage] = useState<File>();
  const [faceImage, setFaceImage] = useState<File>();
  const [referenceImagePreview, setReferenceImagePreview] = useState<string>();
  const [faceImagePreview, setFaceImagePreview] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [outputThumbnailImage, setOutputThumbnailImage] = useState("");
  const { has } = useAuth();

  const onHandleFileChange = (
    field: "referenceImage" | "faceImage",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (field === "referenceImage") {
      setReferenceImage(selectedFile);
      setReferenceImagePreview(URL.createObjectURL(selectedFile));
    } else {
      setFaceImage(selectedFile);
      setFaceImagePreview(URL.createObjectURL(selectedFile));
    }
  };

  const onSubmit = async () => {
    if (!userInput.trim()) {
      toast.error("Please enter a video title or description");
      return;
    }

    setLoading(true);
    const hasPremiumAccess = has?.({ plan: "premium" }) ?? false;

    if (!hasPremiumAccess) {
      toast.error("Please Subscribe to Pro Plan");
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("userInput", userInput);
    if (referenceImage) formData.append("refImage", referenceImage);
    if (faceImage) formData.append("faceImage", faceImage);

    try {
      const result = await axios.post("/api/generate-thumbnail", formData);

      while (true) {
        const runStatus = await RunStatus(result.data.runId);
        const status = runStatus?.[0]?.status;

        if (status === "Completed") {
          setOutputThumbnailImage(runStatus[0].output);
          break;
        }
        if (
          status === "Cancelled" ||
          status === "Cancel" ||
          status === "Failed"
        ) {
          toast.error("Thumbnail generation failed or was cancelled.");
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate thumbnail.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="px-10 md:px-20 lg:px-40">
        <div className="flex flex-col items-center justify-center mt-5 gap-2">
          <h2 className="font-bold text-4xl">AI Thumbnail Generator</h2>
          <p className="text-gray-400 text-center mt-6">
            Turn your videos into click magnets with AI-generated thumbnails.
            Just enter your video title and upload a reference or face image.
          </p>
        </div>
        <div>
          {loading ? (
            <div className="w-full bg-secondary border rounded-2xl p-10 h-[250px] mt-6 flex items-center justify-center gap-2">
              <Loader2 className="animate-spin" />
              <h2>Please Wait.... Thumbnail is generating</h2>
            </div>
          ) : (
            <div>
              {outputThumbnailImage && (
                <Image
                  src={outputThumbnailImage}
                  alt="Thumbnail"
                  width={500}
                  height={400}
                  className="aspect-video w-full rounded-xl mt-6"
                />
              )}
            </div>
          )}
        </div>
        <div className="flex gap-5 items-center p-3 border rounded-xl mt-10 bg-secondary">
          <textarea
            placeholder="Enter your YouTube video title or description"
            className="w-full outline-0 bg-transparent"
            value={userInput}
            onChange={(event) => setUserInput(event.target.value)}
          />
          <button
            type="button"
            disabled={loading}
            className="p-3 bg-gradient-to-t from-red-500 to-orange-800 rounded-full flex items-center justify-center w-10 h-10 cursor-pointer disabled:opacity-50"
            onClick={onSubmit}
          >
            <ArrowUp className="w-5 h-5 text-white" />
          </button>
        </div>
        <div className="mt-3 flex gap-3">
          <label
            htmlFor="referenceImageUpload"
            className="w-full cursor-pointer"
          >
            {!referenceImagePreview ? (
              <div className="p-4 w-full border rounded-xl bg-secondary flex gap-2 items-center justify-center hover:scale-105 transition-all">
                <ImagePlusIcon />
                <h2>Reference Image</h2>
              </div>
            ) : (
              <div className="relative inline-block">
                <button
                  type="button"
                  className="absolute -top-2 -right-2 bg-white rounded-full p-0.5 shadow"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setReferenceImage(undefined);
                    setReferenceImagePreview(undefined);
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
                <Image
                  src={referenceImagePreview}
                  alt="Reference Image"
                  width={100}
                  height={100}
                  className="w-[70px] h-[70px] object-cover rounded-sm"
                />
              </div>
            )}
          </label>
          <input
            type="file"
            id="referenceImageUpload"
            className="hidden"
            onChange={(e) => onHandleFileChange("referenceImage", e)}
          />
          <label htmlFor="includeFace" className="w-full cursor-pointer">
            {!faceImagePreview ? (
              <div className="p-4 w-full border rounded-xl bg-secondary flex gap-2 items-center justify-center hover:scale-105 transition-all">
                <User />
                <h2>Include Face Image</h2>
              </div>
            ) : (
              <div className="relative inline-block">
                <button
                  type="button"
                  className="absolute -top-2 -right-2 bg-white rounded-full p-0.5 shadow"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setFaceImage(undefined);
                    setFaceImagePreview(undefined);
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
                <Image
                  src={faceImagePreview}
                  alt="Face Image"
                  width={100}
                  height={100}
                  className="w-[70px] h-[70px] object-cover rounded-sm"
                />
              </div>
            )}
          </label>
          <input
            type="file"
            id="includeFace"
            className="hidden"
            onChange={(e) => onHandleFileChange("faceImage", e)}
          />
        </div>
      </div>
      <ThumbnailList />
    </div>
  );
}

export default AiThumbnailGenerator;
