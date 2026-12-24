"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

// A batch's ABN, shown the same way everywhere: bold monospace, click to copy.
export function Abn({ value, className, size = "sm" }: { value?: string | null; className?: string; size?: "sm" | "lg" }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className={cn("text-sm text-muted-foreground", className)}>ABN not generated</span>;
  return (
    <button
      type="button"
      title="Copy ABN"
      onClick={async (event) => {
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-md font-mono font-semibold tracking-tight text-foreground hover:text-primary",
        size === "lg" ? "text-base" : "text-sm",
        className
      )}
    >
      <span className="text-[0.7em] font-sans font-medium text-muted-foreground">ABN</span>
      {value}
      {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 opacity-0 transition-opacity group-hover:opacity-60" />}
    </button>
  );
}

// The list's search box, started from ?q= so the header's ABN search can land on a filtered list.
export function useUrlSearch(): [string, (value: string) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = params.get("q") ?? "";
  const [search, setSearch] = useState(q);
  // a new ?q= (another ABN searched from the header) replaces what is typed
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    setLastQ(q);
    setSearch(q);
  }
  return [
    search,
    (value: string) => {
      setSearch(value);
      if (q) router.replace(pathname, { scroll: false });
    },
  ];
}
