"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import type { Batch, Centre, Course, TrainingPartner } from "@/lib/api/models";
import { useApiMutation } from "@/lib/api/use-api-mutation";
import { useList } from "@/lib/api/use-list";
import { batchStage, formatDate } from "@/lib/domain/stages";
import { PageHeader } from "@/components/portal/page-header";
import { Field, SelectField } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { ListCard } from "@/components/shared/list-card";
import { LoadingRows } from "@/components/shared/loading-rows";
import { SearchInput, matches } from "@/components/shared/search-input";
import { StatusTabs } from "@/components/shared/status-tabs";
import { StageBadge } from "@/components/dashboard/stage-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BatchManageSheet } from "./batch-manage";
import { useTrainingPartner } from "./use-training-partner";

type Tab = "all" | "draft" | "running" | "completed";

const tabOf = (batch: Batch): Exclude<Tab, "all"> => {
  const stage = batchStage(batch).label;
  if (stage === "Draft") return "draft";
  if (stage === "Completed") return "completed";
  return "running";
};

// A batch runs the scheme the TP chose at signup, on a centre approved for it (SNA, or LC/RC for corporate).
const approvedFor = (centre: Centre, scheme?: string) =>
  Boolean(scheme) && centre.schemes.some((entry) => entry.schemeName === scheme && entry.approveStatus);

function CreateBatchDialog({ centres, tp, disabled }: { centres: Centre[]; tp?: TrainingPartner; disabled?: boolean }) {
  const scheme = tp?.scheme;
  const courses = useList<Course>("/course/course");
  const [centreId, setCentreId] = useState("");
  const [courseId, setCourseId] = useState("");
  const create = useApiMutation((body: Record<string, unknown>) => api.post("/batch/create", body), (result) => {
    const abn = (result as { data?: { data?: Batch } }).data?.data?.ABN_Number;
    return abn ? `Batch ${abn} created` : "Batch created";
  });

  const readyCentres = centres.filter((item) => approvedFor(item, scheme));
  const waitingCentres = centres.length - readyCentres.length;
  const centre = readyCentres.find((item) => item._id === centreId);
  // only the courses the TP selected on its Courses page (the ABN is built from the course code)
  const courseOptions = (courses.data ?? []).filter((course) => tp?.courses?.includes(course.courseName));

  const reset = () => {
    setCentreId("");
    setCourseId("");
  };

  return (
    <FormDialog
      wide
      trigger={
        <Button disabled={disabled}>
          <Plus />
          New batch
        </Button>
      }
      title="Create a batch"
      description={`${scheme ? `${scheme} batch. ` : ""}Pick the centre and one of your courses. You add candidates next.`}
      submitLabel="Create batch"
      onSubmit={async (form) => {
        const course = courseOptions.find((item) => item._id === courseId);
        const startDate = String(form.get("startDate"));
        const endDate = String(form.get("endDate"));
        if (!centre || !course) {
          toast.error("Choose a centre and a course");
          throw new Error("incomplete");
        }
        if (endDate < startDate) {
          toast.error("The end date is before the start date");
          throw new Error("dates");
        }
        await create.mutateAsync({
          centerId: centre._id,
          centerName: centre.name,
          CenterCode: centre.centerId,
          state: centre.state,
          courseName: course.courseName,
          courseCode: course.courseCode,
          sectorName: course.sectorName,
          courseDuration: course.duration,
          courseLevel: course.ncrfLevel !== undefined ? String(course.ncrfLevel) : undefined,
          courseCredit: course.totalCredit !== undefined ? String(course.totalCredit) : undefined,
          startDate,
          endDate,
        });
        reset();
      }}
    >
      <SelectField
        label="Centre"
        name="centre"
        required
        value={centreId}
        onValueChange={(value) => {
          setCentreId(value);
          setCourseId("");
        }}
        options={readyCentres.map((item) => ({ value: item._id, label: `${item.name} (${item.centerId}) · ${item.state}` }))}
        hint={waitingCentres > 0 ? `${waitingCentres} centre(s) still wait for approval` : undefined}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Course"
          name="course"
          required
          value={courseId}
          onValueChange={setCourseId}
          placeholder={courseOptions.length ? "Select…" : "Select your courses first"}
          options={courseOptions.map((course) => ({ value: course._id, label: `${course.courseName} (${course.courseCode})` }))}
          className="sm:col-span-2"
        />
        <Field label="Training starts" name="startDate" type="date" required />
        <Field label="Training ends" name="endDate" type="date" required />
      </div>
      {courseOptions.length === 0 && (
        <Alert>
          <AlertDescription>
            You have not selected any courses yet.{" "}
            <Link href="/tp/courses" className="font-medium underline">
              Choose your courses
            </Link>{" "}
            to create a batch.
          </AlertDescription>
        </Alert>
      )}
      {readyCentres.length === 0 && (
        <Alert>
          <AlertDescription>None of your centres is approved yet, so no batch can be created.</AlertDescription>
        </Alert>
      )}
    </FormDialog>
  );
}

export function BatchesPage() {
  const { tpId, approved, profile } = useTrainingPartner();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const batches = useList<Batch>(tpId ? `/batch/tp/${tpId}` : null);
  const centres = useList<Centre>(tpId ? `/center/tp/${tpId}` : null);

  const list = batches.data ?? [];
  const count = (value: Exclude<Tab, "all">) => list.filter((batch) => tabOf(batch) === value).length;
  const rows = list
    .filter((batch) => tab === "all" || tabOf(batch) === tab)
    .filter((batch) => matches(search, batch.ABN_Number, batch.courseName, batch.centerName, batch.scheme));

  return (
    <>
      <PageHeader
        title="Batches"
        description="Create a batch, add its candidates (with photos), then confirm it. A confirmed batch goes to the admin."
        actions={<CreateBatchDialog centres={centres.data ?? []} tp={profile.data} disabled={!approved} />}
      />
      <ListCard
        toolbar={
          <>
            <StatusTabs<Tab>
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "all", label: "All", count: list.length },
                { value: "draft", label: "Draft", count: count("draft") },
                { value: "running", label: "In progress", count: count("running") },
                { value: "completed", label: "Completed", count: count("completed") },
              ]}
            />
            <div className="sm:ml-auto">
              <SearchInput value={search} onChange={setSearch} placeholder="Search ABN, course, centre…" />
            </div>
          </>
        }
      >
        {!tpId || batches.isLoading ? (
          <LoadingRows />
        ) : rows.length === 0 ? (
          <EmptyState icon={Layers} title="No batches here" description="Batches you create show up in this list." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch</TableHead>
                <TableHead className="hidden md:table-cell">Centre</TableHead>
                <TableHead className="hidden lg:table-cell">Scheme</TableHead>
                <TableHead className="hidden sm:table-cell">Candidates</TableHead>
                <TableHead className="hidden xl:table-cell">Training</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((batch) => (
                <TableRow key={batch._id}>
                  <TableCell>
                    <Link href={`/tp/batches/${batch._id}`} className="font-medium hover:text-primary hover:underline">
                      {batch.courseName}
                    </Link>
                    <p className="text-xs text-muted-foreground">{batch.ABN_Number || "—"}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{batch.centerName}</TableCell>
                  <TableCell className="hidden lg:table-cell">{batch.scheme}</TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">{batch.students?.length || 0}</TableCell>
                  <TableCell className="hidden text-muted-foreground xl:table-cell">
                    {formatDate(batch.startDate)} – {formatDate(batch.endDate)}
                  </TableCell>
                  <TableCell>
                    <StageBadge stage={batchStage(batch)} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/tp/batches/${batch._id}`}>
                        <Eye />
                        Open
                      </Link>
                    </Button>
                    <BatchManageSheet batch={batch} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ListCard>
    </>
  );
}
