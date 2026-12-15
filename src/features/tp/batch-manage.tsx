"use client";

import { useRef, useState } from "react";
import { Camera, CircleCheck, CircleDashed, Download, FileUp, Loader2, Send, Settings2, Undo2, UserPlus, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api/client";
import type { Batch, Student } from "@/lib/api/models";
import { useApiMutation } from "@/lib/api/use-api-mutation";
import { useItem } from "@/lib/api/use-item";
import { batchStage, formatCurrency, formatDate, batchReviewerOf } from "@/lib/domain/stages";
import { STATES } from "@/lib/domain/states";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DetailList } from "@/components/shared/detail-list";
import { Field, SelectField } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { LoadingRows } from "@/components/shared/loading-rows";
import { StageBadge } from "@/components/dashboard/stage-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fileUrl } from "@/lib/api/files";

const GENDERS = ["Male", "Female", "Transgender"];
const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS"];
const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Buddhist", "Jain", "Other"];

const daysBetween = (start?: string, end?: string) =>
  start && end ? Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000) + 1) : 0;

export function PhotoUpload({ student }: { student: Student }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useApiMutation((file: File) => {
    const body = new FormData();
    body.append("image", file);
    return api.put(`/student/profile/${student._id}`, body);
  }, `Photo saved for ${student.name}`);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload.mutate(file);
          event.target.value = "";
        }}
      />
      <Button variant={student.profilepic ? "ghost" : "outline"} size="sm" disabled={upload.isPending} onClick={() => input.current?.click()}>
        {upload.isPending ? <Loader2 className="animate-spin" /> : <Camera />}
        {student.profilepic ? "Change" : "Add photo"}
      </Button>
    </>
  );
}

// The client's candidate columns (sample batch file), in its order; the CSV template uses these headers exactly.
export const CANDIDATE_TEMPLATE_HEADERS = [
  "Candidate MPR ID", "Candidate SNA ID", "Candidate Name", "Father Name", "Mother Name", "Date of Birth", "Gender", "Religion",
  "Category", "Nationality", "General Qualification", "Address", "State", "District", "City", "Pincode", "Mobile No", "Email Id",
  "Sector Name", "Sector Code", "Course Name", "Course Code", "Adhar/Passport No", "Class Room Training Start Date",
  "Class Room Training End Date", "No of Training Hours", "No of OJT Hours", "Total No of Hours", "Total No of Days",
];

const isoDay = (value?: string) => (value ? value.slice(0, 10) : undefined);

export function AddCandidateDialog({ batch }: { batch: Batch }) {
  const add = useApiMutation(async ({ body, photo }: { body: Record<string, unknown>; photo?: File }) => {
    const response = await api.post<{ data: Student }>(`/batch/addstudent/${batch._id}`, body);
    if (photo) {
      const form = new FormData();
      form.append("image", photo);
      await api.put(`/student/profile/${response.data.data._id}`, form);
    }
    return response;
  }, "Candidate added");

  return (
    <FormDialog
      wide
      trigger={
        <Button size="sm">
          <UserPlus />
          Add candidate
        </Button>
      }
      title="Add a candidate"
      description={`${batch.courseName} · ${batch.centerName}. Course and training details start from the batch; change them if this candidate differs.`}
      submitLabel="Add candidate"
      onSubmit={async (form) => {
        const text = (key: string) => String(form.get(key) ?? "").trim();
        const number = (key: string) => (text(key) === "" ? undefined : Number(text(key)));
        const photo = form.get("photo");
        await add.mutateAsync({
          photo: photo instanceof File && photo.size > 0 ? photo : undefined,
          body: {
            MPR_Id: text("MPR_Id"),
            SNA_Id: text("SNA_Id"),
            name: text("name"),
            fathername: text("fathername"),
            mothername: text("mothername"),
            dob: text("dob"),
            gender: text("gender"),
            religion: text("religion"),
            category: text("category"),
            nationality: text("nationality"),
            generalqualification: text("generalqualification"),
            address: text("address"),
            state: text("state"),
            district: text("district"),
            city: text("city"),
            pincode: text("pincode"),
            mobile: text("mobile"),
            email: text("email"),
            sector_name: batch.sectorName,
            sectorCode: text("sectorCode"),
            course: batch.courseName,
            courseCode: text("courseCode"),
            uid: text("uid"),
            traininstartdate: text("traininstartdate"),
            trainingenddate: text("trainingenddate"),
            trainingHours: number("trainingHours"),
            ojtHours: number("ojtHours") ?? 0,
            totalhours: number("totalhours"),
            totaldays: number("totaldays"),
          },
        });
      }}
    >
      <p className="text-sm font-semibold">Candidate</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Candidate MPR ID" name="MPR_Id" required hint="Must be unique across the platform" />
        <Field label="Candidate SNA ID" name="SNA_Id" required />
        <Field label="Candidate name" name="name" required />
        <Field label="Father name" name="fathername" required />
        <Field label="Mother name" name="mothername" required />
        <Field label="Date of birth" name="dob" type="date" required />
        <SelectField label="Gender" name="gender" required options={GENDERS} />
        <SelectField label="Religion" name="religion" required options={RELIGIONS} />
        <SelectField label="Category" name="category" required options={CATEGORIES} />
        <Field label="Nationality" name="nationality" required defaultValue="Indian" />
        <Field label="General qualification" name="generalqualification" required />
        <Field label="Aadhaar / Passport no" name="uid" required />
      </div>
      <Separator />
      <p className="text-sm font-semibold">Contact</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Address" name="address" required className="sm:col-span-2" />
        <SelectField label="State" name="state" required options={STATES} defaultValue={batch.state} />
        <Field label="District" name="district" required />
        <Field label="City" name="city" required />
        <Field label="Pincode" name="pincode" required inputMode="numeric" pattern="[0-9]{6}" title="6 digit PIN code" />
        <Field label="Mobile no" name="mobile" type="tel" required pattern="[6-9][0-9]{9}" title="10 digit mobile number" />
        <Field label="Email id" name="email" type="email" required />
      </div>
      <Separator />
      <p className="text-sm font-semibold">Training</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sector name" name="sector_name" defaultValue={batch.sectorName} disabled hint="From the batch" />
        <Field label="Sector code" name="sectorCode" />
        <Field label="Course name" name="course" defaultValue={batch.courseName} disabled hint="From the batch" />
        <Field label="Course code" name="courseCode" defaultValue={batch.courseCode} />
        <Field label="Class room training start date" name="traininstartdate" type="date" required defaultValue={isoDay(batch.startDate)} />
        <Field label="Class room training end date" name="trainingenddate" type="date" required defaultValue={isoDay(batch.endDate)} />
        <Field label="No of training hours" name="trainingHours" type="number" min={0} required defaultValue={batch.courseDuration} />
        <Field label="No of OJT hours" name="ojtHours" type="number" min={0} defaultValue="0" />
        <Field label="Total no of hours" name="totalhours" type="number" min={0} required defaultValue={batch.courseDuration} />
        <Field label="Total no of days" name="totaldays" type="number" min={1} required defaultValue={String(daysBetween(batch.startDate, batch.endDate) || "")} />
        <Field label="Photo" name="photo" type="file" accept="image/*" hint="Required before the batch can be confirmed" className="sm:col-span-2" />
      </div>
    </FormDialog>
  );
}

interface SheetRowProblem {
  row: number;
  mprId?: string | null;
  errors: string[];
}

function downloadTemplate() {
  const csv = "\uFEFF" + CANDIDATE_TEMPLATE_HEADERS.join(",") + "\r\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "candidate-template.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Many candidates at once from the client's sheet (CSV or Excel). Every row is checked first; one bad row imports nothing.
export function ImportCandidatesDialog({ batch }: { batch: Batch }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<SheetRowProblem[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const upload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get("file");
    if (!(file instanceof File) || file.size === 0) return;
    const body = new FormData();
    body.append("file", file);
    setBusy(true);
    setProblems([]);
    setMessage(null);
    try {
      const { data } = await api.post<{ data: { imported: number } }>(`/batch/importstudents/${batch._id}`, body);
      toast.success(`${data.data.imported} candidate(s) imported. Add each candidate's photo before confirming.`);
      await queryClient.invalidateQueries();
      setOpen(false);
    } catch (error) {
      const response = (error as { response?: { data?: { message?: string; rows?: SheetRowProblem[] } } }).response?.data;
      setMessage(response?.message ?? getErrorMessage(error));
      setProblems(response?.rows ?? []);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setProblems([]);
          setMessage(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <FileUp />
          Upload candidates
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload candidates</DialogTitle>
          <DialogDescription>
            Fill the candidate sheet (one row per candidate) and upload it as .csv or .xlsx. Empty sector, course and training columns are taken
            from this batch. If any row has a problem nothing is imported, so you can fix the sheet and upload it again.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={upload} className="flex flex-col gap-4">
          <Button type="button" variant="link" className="h-auto w-fit p-0" onClick={downloadTemplate}>
            <Download />
            Download the candidate template
          </Button>
          <Field label="Candidate sheet" name="file" type="file" accept=".csv,.xlsx" required />
          {message && (
            <Alert variant="destructive">
              <AlertTitle>{message}</AlertTitle>
              {problems.length > 0 && (
                <AlertDescription>
                  <ul className="mt-2 flex max-h-64 flex-col gap-2 overflow-y-auto">
                    {problems.map((problem) => (
                      <li key={problem.row}>
                        <span className="font-medium">
                          Row {problem.row}
                          {problem.mprId ? ` (${problem.mprId})` : ""}:
                        </span>{" "}
                        {problem.errors.join("; ")}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              )}
            </Alert>
          )}
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <FileUp />}
              {busy ? "Checking…" : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


// Shown on a draft the admin / LC/RC sent back: why, and that it can be confirmed again after fixing.
export function ReturnedNotice({ batch }: { batch: Batch }) {
  if (batch.batchActivePermission || !batch.rejectedByGovernmentBody) return null;
  return (
    <Alert className="border-warning/30 bg-warning/5">
      <Undo2 className="text-warning" />
      <AlertTitle>Returned by the {batchReviewerOf(batch.schemeType)}</AlertTitle>
      <AlertDescription>{batch.governmentRejectionReason || "No reason given."} Fix the batch and confirm it again.</AlertDescription>
    </Alert>
  );
}

// Trainers are not part of AMASY (client, 2026-12-11): a batch needs candidates with photos only.
export function SubmitChecklist({ batch, students }: { batch: Batch; students: Student[] }) {
  const submit = useApiMutation(() => api.put(`/batch/active/${batch._id}`), `Batch confirmed and sent to the ${batchReviewerOf(batch.schemeType)}`);
  const missingPhotos = students.filter((student) => !student.profilepic).length;
  const checks = [
    { done: students.length > 0, label: students.length > 0 ? `${students.length} candidate(s) added` : "Add at least one candidate" },
    { done: students.length > 0 && missingPhotos === 0, label: missingPhotos ? `${missingPhotos} candidate(s) without a photo` : "Every candidate has a photo" },
  ];
  const ready = checks.every((check) => check.done);

  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <p className="text-sm font-semibold">Ready to confirm?</p>
      <ul className="mt-3 flex flex-col gap-2">
        {checks.map((check) => (
          <li key={check.label} className="flex items-center gap-2 text-sm">
            {check.done ? <CircleCheck className="size-4 text-success" /> : <CircleDashed className="size-4 text-muted-foreground" />}
            <span className={check.done ? "" : "text-muted-foreground"}>{check.label}</span>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        trigger={
          <Button className="mt-4 w-full" disabled={!ready}>
            <Send />
            Confirm batch
          </Button>
        }
        title="Confirm this batch?"
        description={`The batch is locked (no more candidates) and goes to the ${batchReviewerOf(batch.schemeType)} for further processing. You get the payment invoice and upload the payment proof under Payments.`}
        confirmLabel="Confirm batch"
        onConfirm={() => submit.mutateAsync(undefined)}
      />
    </div>
  );
}

function ManageContent({ id }: { id: string }) {
  const { data: batch, isLoading } = useItem<Batch>(`/batch/${id}`);
  if (isLoading || !batch) return <LoadingRows rows={8} />;

  const students = batch.students.filter((student): student is Student => typeof student === "object");
  const draft = !batch.batchActivePermission;

  return (
    <Tabs defaultValue={draft ? "candidates" : "overview"}>
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="candidates">
          Candidates <Badge variant="secondary">{students.length}</Badge>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-4 flex flex-col gap-6">
        <ReturnedNotice batch={batch} />
        {draft && <SubmitChecklist batch={batch} students={students} />}
        <DetailList
          items={[
            ["ABN", batch.ABN_Number],
            ["Course", `${batch.courseName}${batch.courseCode ? ` (${batch.courseCode})` : ""}`],
            ["Sector", batch.sectorName],
            ["Duration", batch.courseDuration ? `${batch.courseDuration} hours` : null],
            ["Centre", `${batch.centerName}${batch.CenterCode ? ` (${batch.CenterCode})` : ""}`],
            ["Scheme", `${batch.scheme} · ${batch.schemeType}`],
            ["State", batch.state],
            ["Training period", `${formatDate(batch.startDate)} – ${formatDate(batch.endDate)}`],
            ["Amount payable", batch.amountToPaid ? formatCurrency(batch.amountToPaid) : null],
            ["Assessor", batch.assessorName],
          ]}
        />
      </TabsContent>

      <TabsContent value="candidates" className="mt-4 flex flex-col gap-4">
        {draft && (
          <div className="flex flex-wrap justify-end gap-2">
            <ImportCandidatesDialog batch={batch} />
            <AddCandidateDialog batch={batch} />
          </div>
        )}
        {students.length === 0 ? (
          <EmptyState icon={Users} title="No candidates yet" description="Add candidates one by one, each with a photo." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead className="hidden sm:table-cell">MPR ID</TableHead>
                <TableHead className="text-right">{draft ? "Photo" : "Status"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        {student.profilepic && <AvatarImage src={fileUrl(student.profilepic)} alt="" />}
                        <AvatarFallback className="text-xs">{student.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{student.name}</p>
                        <p className="text-xs text-muted-foreground">{student.redg_No}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{student.MPR_Id}</TableCell>
                  <TableCell className="text-right">
                    {draft ? (
                      <PhotoUpload student={student} />
                    ) : student.absent ? (
                      <Badge variant="warning">Absent</Badge>
                    ) : student.Grade ? (
                      <Badge variant="success">Grade {student.Grade}</Badge>
                    ) : (
                      <Badge variant="outline">Enrolled</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TabsContent>

    </Tabs>
  );
}

// Slide-over where a training partner fills and submits one batch; data loads when it opens.
export function BatchManageSheet({ batch }: { batch: Batch }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant={batch.batchActivePermission ? "ghost" : "outline"} size="sm">
          <Settings2 />
          {batch.batchActivePermission ? "View" : "Manage"}
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{batch.ABN_Number || batch.courseName}</SheetTitle>
          <SheetDescription className="flex items-center gap-2">
            <StageBadge stage={batchStage(batch)} />
            <span>
              {batch.courseName} · {batch.centerName}
            </span>
          </SheetDescription>
        </SheetHeader>
        <div className="px-6 py-6">{open && <ManageContent id={batch._id} />}</div>
      </SheetContent>
    </Sheet>
  );
}

