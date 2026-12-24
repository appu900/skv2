import { Suspense } from "react";
import { LcrcBatchesPage } from "@/features/lcrc/batches";
import { LoadingRows } from "@/components/shared/loading-rows";

// the list reads ?q= (ABN search from the header), so it renders inside Suspense
export default function Page() {
  return (
    <Suspense fallback={<LoadingRows />}>
      <LcrcBatchesPage />
    </Suspense>
  );
}
