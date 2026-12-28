import { Briefcase, Building2, MapPinned, ShieldCheck, type LucideIcon } from "lucide-react";
import type { PortalSlug } from "@/lib/auth/roles";

// Presentation of each portal on the login screens (kept out of lib/auth/roles, which the proxy imports).
export const PORTAL_INFO: Record<PortalSlug, { icon: LucideIcon; features: string[] }> = {
  admin: {
    icon: ShieldCheck,
    features: ["Approve training partners", "Confirm batch payments", "Assign assessors and enter marks", "Publish certificates"],
  },
  tp: {
    icon: Building2,
    features: ["Manage training centres", "Create batches and enrol candidates", "Upload payment proof", "Follow results and certificates"],
  },
  sna: {
    icon: MapPinned,
    features: ["Approve training centres", "View training partners", "View certificates and transcripts"],
  },
  lcrc: {
    icon: Briefcase,
    features: ["Approve corporate centres", "Approve corporate batches", "Review and approve results", "Publish certificates"],
  },
};
