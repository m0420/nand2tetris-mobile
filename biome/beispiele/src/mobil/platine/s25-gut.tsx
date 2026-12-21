import { type ReactNode, Suspense } from "react";

declare function Papierschirm(): ReactNode;

export function Gut({ kinder }: { kinder: ReactNode }) {
  return <Suspense fallback={<Papierschirm />}>{kinder}</Suspense>;
}
