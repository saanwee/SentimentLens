import type { Metadata } from "next";
import { UploadScreen } from "@/components/upload/UploadScreen";

export const metadata: Metadata = {
  title: "Analyse a conversation — SentimentLens",
};

export default function UploadPage() {
  return <UploadScreen />;
}
