"use client";
import { StatusPage } from "../ui/templates/StatusPage";
export default function ErrorView({ reset }: { reset: () => void }) {
  return <StatusPage retry={reset} />;
}
