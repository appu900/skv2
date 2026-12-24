"use client";

import { useState } from "react";
import { Layers, Undo2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { useApiMutation } from "@/lib/api/use-api-mutation";
import type { Batch } from "@/lib/api/models";
import { useList } from "@/lib/api/use-list";
import { batchStage, formatDate } from "@/lib/domain/stages";
import { PageHeader } from "@/components/portal/page-header";
import { ListCard } from "@/components/shared/list-card";
import { LoadingRows } from "@/components/shared/loading-rows";
import { SearchInput, matches } from "@/components/shared/search-input";
import { StageBadge } from "@/components/dashboard/stage-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BatchSheet } from "@/components/shared/batch-sheet";
import { TextareaField } from "@/components/shared/field";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { Abn, useUrlSearch } from "@/components/shared/abn";

const STAGES = ["Awaiting approval", "Payment due", "Payment under review", "Awaiting assessment", "In assessment", "Completed"];

// A batch reaches the admin once its TP confirms it (client, 2026-12-11); drafts stay with the TP.
const confirmed = (batch: Batch) => Boolean(batch.batchActivePermission || batch.paymentStatus || batch.isAssigned || batch.certificateIssued);

// The admin can hand a confirmed, unpaid government batch back to its TP (corporate batches are the LC/RC's).
function SendBackDialog({ batch }: { batch: Batch }) {
  const sendBack = useApiMutation((reason: string) => api.put(`/sna/batch/reject/${batch._id}`, { reason }), `${batch.ABN_Number || "Batch"} sent back to the training partner`);
  return (
    <FormDialog
      trigger={
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
          <Undo2 />
          Send back
        </Button>
      }
      title="Send this batch back?"
      description="The training partner sees your reason, can fix the batch and confirm it again. Its invoice is cancelled until then."
      submitLabel="Send back"
      onSubmit={(form) => sendBack.mutateAsync(String(form.get("reason") ?? ""))}
    >
      <TextareaField label="Reason" name="reason" required />
    </FormDialog>
  );
}

export function BatchesPage() {
  const [search, setSearch] = useUrlSearch();
  const [stage, setStage] = useState("all");
  const { data: all = [], isLoading } = useList<Batch>("/batch");
  const data = all.filter(confirmed);

  const rows = data
    .filter((batch) => stage === "all" || batchStage(batch).label === stage)
    .filter((batch) =>
      matches(search, batch.ABN_Number, batch.courseName, batch.trainingOrganization, batch.centerName, batch.state, batch.scheme)
    );

  return (
    <>
      <PageHeader title="Batches" description={`${data.length} batches confirmed by training partners. Drafts appear here once the training partner confirms them.`} />
      <ListCard
        toolbar={
          <>
            <SearchInput value={search} onChange={setSearch} placeholder="Search ABN, course, partner, state…" />
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stages</SelectItem>
                {STAGES.map((label) => (
                  <SelectItem key={label} value={label}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      >
        {isLoading ? (
          <LoadingRows />
        ) : rows.length === 0 ? (
          <EmptyState icon={Layers} title="No confirmed batches" description="Batches appear here when a training partner confirms them." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch</TableHead>
                <TableHead className="hidden md:table-cell">Training partner</TableHead>
                <TableHead className="hidden lg:table-cell">Scheme</TableHead>
                <TableHead className="hidden sm:table-cell">Candidates</TableHead>
                <TableHead className="hidden xl:table-cell">Starts</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((batch) => (
                <TableRow key={batch._id}>
                  <TableCell>
                    <Abn value={batch.ABN_Number} />
                    <p className="text-xs text-muted-foreground">{batch.courseName}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <p>{batch.trainingOrganization}</p>
                    <p className="text-xs text-muted-foreground">{batch.centerName}</p>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <p>{batch.scheme}</p>
                    <p className="text-xs text-muted-foreground">{batch.state}</p>
                  </TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">{batch.students.length}</TableCell>
                  <TableCell className="hidden text-muted-foreground xl:table-cell">{formatDate(batch.startDate)}</TableCell>
                  <TableCell>
                    <StageBadge stage={batchStage(batch)} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <BatchSheet batch={batch} />
                    {batch.batchActivePermission && !batch.paymentStatus && batch.schemeType !== "Corporate" && <SendBackDialog batch={batch} />}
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
