import { inSnapshot } from "./client";

// All figures and their release label use the same read-only repeatable-read transaction.
export function withReaderSnapshot<T>(work: () => Promise<T>): Promise<T> {
  return inSnapshot(work);
}
