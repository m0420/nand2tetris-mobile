import { type ReactNode, Suspense } from "react";

export function Schlecht({ kinder }: { kinder: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>{kinder}</Suspense> {/* FUND */}
      <Suspense fallback="Loading">{kinder}</Suspense> {/* FUND */}
    </>
  );
}
