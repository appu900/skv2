"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import type { TrainingPartner } from "@/lib/api/models";
import { useList } from "@/lib/api/use-list";
import { useSession } from "@/lib/auth/use-session";
import { PageHeader } from "@/components/portal/page-header";
import { DetailList } from "@/components/shared/detail-list";
import { ListCard } from "@/components/shared/list-card";
import { LoadingRows } from "@/components/shared/loading-rows";
import { SearchInput, matches } from "@/components/shared/search-input";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type SnaTrainingPartner = TrainingPartner & { centres: { _id: string; name: string; centerId?: string; approved: boolean; rejected: boolean }[] };

const joined = (...parts: (string | undefined | null)[]) => parts.filter(Boolean).join(", ");

function PartnerSheet({ tp }: { tp: SnaTrainingPartner }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm">
          View
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{tp.organizationName}</SheetTitle>
          <SheetDescription>
            {tp.tpCode} · {tp.scheme}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-6 py-6">
          <DetailList
            items={[
              ["Category", tp.organizationCategory],
              ["Registered office", joined(tp.registeredOfficeAddress, tp.registeredOfficeCity, tp.registeredOfficeDist, tp.registeredOfficeState, tp.registeredOfficePin)],
              ["Email", tp.registeredOfficeEmail],
              ["Mobile", tp.registeredOfficeMobile],
              ["Head of organisation", joined(tp.headOwnerName, tp.headOwnerMobile)],
              ["Project contact", joined(tp.projectContactPersonName, tp.projectContactPersonMobile, tp.projectContactPersonEmail)],
              ["Sectors", (tp.sector ?? []).join(", ")],
              ["Courses", (tp.courses ?? []).join(", ")],
            ]}
          />
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Centres under your scheme</h3>
            {tp.centres.map((centre) => (
              <div key={centre._id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span>
                  {centre.name}
                  {centre.centerId ? <span className="text-muted-foreground"> · {centre.centerId}</span> : null}
                </span>
                <Badge variant={centre.approved ? "success" : centre.rejected ? "destructive" : "warning"}>{centre.approved ? "Approved" : centre.rejected ? "Rejected" : "Pending"}</Badge>
              </div>
            ))}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Training partners that run (or applied for) a centre under the SNA's scheme in its state (client, 2026-12-24).
export function SnaTrainingPartnersPage() {
  const { data: session } = useSession();
  const [search, setSearch] = useState("");
  const { data = [], isLoading } = useList<SnaTrainingPartner>("/sna/training-partners");
  const rows = data.filter((tp) => matches(search, tp.organizationName, tp.tpCode, tp.registeredOfficeCity, tp.registeredOfficeEmail));

  return (
    <>
      <PageHeader title="Training partners" description={`Training partners with centres under ${session?.scheme ?? "your scheme"} in ${session?.state ?? "your state"}.`} />
      <ListCard toolbar={<SearchInput value={search} onChange={setSearch} placeholder="Search name, code, city…" />}>
        {isLoading ? (
          <LoadingRows />
        ) : rows.length === 0 ? (
          <EmptyState icon={Building2} title="No training partners yet" description="They appear here once they add a centre under your scheme." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Training partner</TableHead>
                <TableHead className="hidden md:table-cell">Contact</TableHead>
                <TableHead className="hidden sm:table-cell">Centres</TableHead>
                <TableHead className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((tp) => {
                const approved = tp.centres.filter((centre) => centre.approved).length;
                return (
                  <TableRow key={tp._id}>
                    <TableCell>
                      <p className="font-medium">{tp.organizationName}</p>
                      <p className="text-xs text-muted-foreground">
                        {tp.tpCode} · {joined(tp.registeredOfficeCity, tp.registeredOfficeDist)}
                      </p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <p>{tp.registeredOfficeEmail}</p>
                      <p className="text-xs text-muted-foreground">{tp.registeredOfficeMobile}</p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {approved} approved{tp.centres.length > approved ? ` · ${tp.centres.length - approved} pending` : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      <PartnerSheet tp={tp} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </ListCard>
    </>
  );
}
