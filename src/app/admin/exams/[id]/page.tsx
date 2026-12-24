import { Suspense } from "react";
import { ExamDetailPage } from "@/features/admin/assessment/exam-detail";
import { LoadingRows } from "@/components/shared/loading-rows";

// CUTM conducts every assessment: assessor, date, attendance, marks and sheets
async function ExamDetail({ params }: { params: PageProps<"/admin/exams/[id]">["params"] }) {
  const { id } = await params;
  return <ExamDetailPage id={id} />;
}

export default function Page({ params }: PageProps<"/admin/exams/[id]">) {
  return (
    <Suspense fallback={<LoadingRows rows={8} />}>
      <ExamDetail params={params} />
    </Suspense>
  );
}
