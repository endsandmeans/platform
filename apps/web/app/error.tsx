"use client";
import { PublishedDataFrame } from "../ui/templates/PublishedDataFrame";
import { StatusPage } from "../ui/templates/StatusPage";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <PublishedDataFrame version={null} credits={[]}>
      <StatusPage retry={reset} />
    </PublishedDataFrame>
  );
}
