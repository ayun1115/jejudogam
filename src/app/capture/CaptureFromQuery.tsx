"use client";

import { useSearchParams } from "next/navigation";
import { CameraCapture } from "@/components/capture/CameraCapture";

export function CaptureFromQuery() {
  const id = useSearchParams().get("id");
  return <CameraCapture key={id ?? "map"} dolharubangId={id} />;
}
