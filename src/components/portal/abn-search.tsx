"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { PortalSlug } from "@/lib/auth/roles";
import { Input } from "@/components/ui/input";

// Where each portal lists its batches, so an ABN typed in the header lands on the right page.
const BATCH_LIST: Partial<Record<PortalSlug, string>> = {
  admin: "/admin/batches",
  tp: "/tp/batches",
  sna: "/sna/results",
  lcrc: "/lcrc/batches",
};

export function AbnSearch({ portal }: { portal: PortalSlug }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const target = BATCH_LIST[portal];
  if (!target) return null;
  return (
    <form
      role="search"
      className="relative hidden sm:block"
      onSubmit={(event) => {
        event.preventDefault();
        const abn = value.trim();
        if (abn) router.push(`${target}?q=${encodeURIComponent(abn)}`);
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search ABN…" aria-label="Search a batch by ABN" className="h-8 w-48 pl-8 font-mono text-sm lg:w-60" />
    </form>
  );
}
