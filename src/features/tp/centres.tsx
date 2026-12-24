"use client";

import { useState } from "react";
import { Eye, Pencil, Plus, School } from "lucide-react";
import { api } from "@/lib/api/client";
import type { Centre, Scheme } from "@/lib/api/models";
import { useApiMutation } from "@/lib/api/use-api-mutation";
import { useList } from "@/lib/api/use-list";
import { STATES } from "@/lib/domain/states";
import { PageHeader } from "@/components/portal/page-header";
import { DetailList } from "@/components/shared/detail-list";
import { Field, SelectField } from "@/components/shared/field";
import { FileLink } from "@/components/shared/file-link";
import { FormDialog } from "@/components/shared/form-dialog";
import { ListCard } from "@/components/shared/list-card";
import { LoadingRows } from "@/components/shared/loading-rows";
import { SearchInput, matches } from "@/components/shared/search-input";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTrainingPartner } from "./use-training-partner";

// Government schemes are approved by the SNA, corporate schemes by the LC/RC.
function SchemeBadges({ centre, schemes }: { centre: Centre; schemes: Scheme[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {centre.schemes.map((entry) => {
        const corporate = schemes.find((scheme) => scheme.name === entry.schemeName)?.schemeType === "Corporate";
        if (entry.rejectStatus) {
          return (
            <Badge key={entry.schemeName} variant="destructive" title={entry.rejectReason}>
              {entry.schemeName}
              <span className="font-normal opacity-80">· rejected</span>
            </Badge>
          );
        }
        return (
          <Badge key={entry.schemeName} variant={entry.approveStatus ? "success" : "warning"}>
            {entry.schemeName}
            <span className="font-normal opacity-80">· {entry.approveStatus ? "approved" : corporate ? "awaiting LC/RC" : "awaiting SNA"}</span>
          </Badge>
        );
      })}
    </div>
  );
}

// Every centre runs the scheme the TP chose at signup; the backend sets it.
// No project ID or sector selection on a centre (client, 2026-12-11); the TP adds sectors and courses on its profile.
function CreateCentreDialog({ scheme, disabled }: { scheme?: string; disabled?: boolean }) {
  const create = useApiMutation((form: FormData) => api.post("/center", form), "Centre created and sent for approval");

  return (
    <FormDialog
      wide
      trigger={
        <Button disabled={disabled}>
          <Plus />
          New centre
        </Button>
      }
      title="Add a training centre"
      description={scheme ? `The centre runs ${scheme} and is sent for approval.` : "The centre is sent for approval."}
      submitLabel="Create centre"
      onSubmit={async (form) => {
        const body = new FormData();
        for (const key of ["name", "centerId", "state", "centreHeadName", "centreHeadMobile", "centreHeadEmail"]) body.append(key, String(form.get(key) ?? "").trim());
        body.append("letter", form.get("letter") as File);
        await create.mutateAsync(body);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Centre name" name="name" required />
        <Field label="Centre code" name="centerId" required hint="Printed on certificates" />
        <SelectField label="State" name="state" required options={STATES} />
        <Field label="Sanction order letter" name="letter" type="file" accept=".pdf,image/*" required />
      </div>
      <p className="text-sm font-semibold">Centre head</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Centre head name" name="centreHeadName" required className="sm:col-span-2" />
        <Field label="Mobile" name="centreHeadMobile" type="tel" required pattern="[6-9][0-9]{9}" title="10 digit mobile number" />
        <Field label="Email" name="centreHeadEmail" type="email" />
      </div>
    </FormDialog>
  );
}

function EditCentreDialog({ centre }: { centre: Centre }) {
  const update = useApiMutation((body: Record<string, unknown>) => api.put(`/center/update/${centre._id}`, body), "Centre updated");

  return (
    <FormDialog
      trigger={
        <Button variant="ghost" size="sm">
          <Pencil />
          Edit
        </Button>
      }
      title={`Edit ${centre.name}`}
      description="State and scheme are fixed once the centre is created."
      onSubmit={(form) =>
        update.mutateAsync({
          name: form.get("name"),
          centerId: form.get("centerId"),
          centreHeadName: String(form.get("centreHeadName") ?? "").trim(),
          centreHeadMobile: String(form.get("centreHeadMobile") ?? "").trim(),
          centreHeadEmail: String(form.get("centreHeadEmail") ?? "").trim(),
        })
      }
    >
      <Field label="Centre name" name="name" required defaultValue={centre.name} />
      <Field label="Centre code" name="centerId" required defaultValue={centre.centerId} />
      <Field label="Centre head name" name="centreHeadName" required defaultValue={centre.centreHeadName} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Centre head mobile" name="centreHeadMobile" type="tel" required pattern="[6-9][0-9]{9}" title="10 digit mobile number" defaultValue={centre.centreHeadMobile} />
        <Field label="Centre head email" name="centreHeadEmail" type="email" defaultValue={centre.centreHeadEmail} />
      </div>
    </FormDialog>
  );
}

function CentreSheet({ centre, schemes }: { centre: Centre; schemes: Scheme[] }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm">
          <Eye />
          View
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{centre.name}</SheetTitle>
          <SheetDescription>
            {centre.centerId} · {centre.state}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-6 py-6">
          <DetailList
            items={[
              ["Centre code", centre.centerId],
              ...(centre.projectId ? [["Project ID", centre.projectId] as [string, React.ReactNode]] : []),
              ...(centre.PRN_NO ? [["PRN number", centre.PRN_NO] as [string, React.ReactNode]] : []),
              ["State", centre.state],
              ["Centre head", [centre.centreHeadName, centre.centreHeadMobile, centre.centreHeadEmail].filter(Boolean).join(" · ") || undefined],
            ]}
          />
          <FileLink href={centre.sanction_order_letter} label="Sanction order letter" />
          <Separator />
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">Scheme approvals</h3>
            <SchemeBadges centre={centre} schemes={schemes} />
            {centre.schemes
              .filter((entry) => entry.rejectStatus)
              .map((entry) => (
                <p key={entry.schemeName} className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm">
                  <span className="font-medium">{entry.schemeName} rejected:</span> {entry.rejectReason}
                </p>
              ))}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function CentresPage() {
  const { tpId, approved, profile } = useTrainingPartner();
  const [search, setSearch] = useState("");
  const centres = useList<Centre>(tpId ? `/center/tp/${tpId}` : null);
  const schemes = useList<Scheme>("/scheme");

  const rows = (centres.data ?? []).filter((centre) => matches(search, centre.name, centre.centerId, centre.state));

  return (
    <>
      <PageHeader
        title="Centres"
        description="Your training centres and their approval (SNA for government, LC/RC for corporate). Add as many as you need; batches need an approved centre."
        actions={<CreateCentreDialog scheme={profile.data?.scheme} disabled={!approved} />}
      />
      <ListCard toolbar={<SearchInput value={search} onChange={setSearch} placeholder="Search centres…" />}>
        {!tpId || centres.isLoading ? (
          <LoadingRows />
        ) : rows.length === 0 ? (
          <EmptyState icon={School} title="No centres yet" description="Add a centre to start creating batches." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Centre</TableHead>
                <TableHead className="hidden md:table-cell">State</TableHead>
                <TableHead className="hidden sm:table-cell">Schemes</TableHead>
                <TableHead className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((centre) => (
                <TableRow key={centre._id}>
                  <TableCell>
                    <p className="font-medium">{centre.name}</p>
                    <p className="text-xs text-muted-foreground">{centre.centerId}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{centre.state}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <SchemeBadges centre={centre} schemes={schemes.data ?? []} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <CentreSheet centre={centre} schemes={schemes.data ?? []} />
                    <EditCentreDialog centre={centre} />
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
