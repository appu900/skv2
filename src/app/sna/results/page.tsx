import { Suspense } from "react";
import { SnaResultsPage } from "@/features/sna/batches";
import { LoadingRows } from "@/components/shared/loading-rows";

// the list reads ?q= (ABN search from the header), so it renders inside Suspense
export default function Page() {
  return (
    <Suspense fallback={<LoadingRows />}>
      <SnaResultsPage />
    </Suspense>
  );
}
