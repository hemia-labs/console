import { LoadingState } from "@/components/loading-state";

export default function Loading() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <LoadingState label="Preparando tu espacio…" />
    </main>
  );
}
