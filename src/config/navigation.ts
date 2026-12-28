import {
  Award,
  Briefcase,
  Building,
  FileStack,
  IdCard,
  ScrollText,
  BookOpen,
  Building2,
  CalendarCheck,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  Megaphone,
  Receipt,
  School,
  Settings,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { PortalSlug } from "@/lib/auth/roles";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** One line shown on the placeholder page until the feature is built. */
  summary: string;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

// Every page of every portal, grouped as it appears in the sidebar.
export const NAVIGATION: Record<PortalSlug, NavSection[]> = {
  admin: [
    {
      items: [
        { title: "Dashboard", href: "/admin", icon: LayoutDashboard, summary: "Counts of pending approvals, payments and running exams." },
      ],
    },
    {
      title: "Approvals",
      items: [
        { title: "Training partners", href: "/admin/training-partners", icon: Building2, summary: "Review, approve or reject training partner applications and set corporate fees." },
      ],
    },
    {
      title: "Operations",
      items: [
        { title: "Batches", href: "/admin/batches", icon: Layers, summary: "Batches confirmed by training partners: review, send back, follow payment and assessment." },
        { title: "Payments", href: "/admin/payments", icon: Wallet, summary: "Confirm corporate and government batch payments, set corporate amounts." },
        { title: "Assessments", href: "/admin/exams", icon: CalendarCheck, summary: "CUTM assesses paid batches: assessor, attendance, marks and sheets." },
        { title: "Certificates", href: "/admin/certificates", icon: Award, summary: "Publish certificates for completed exams and follow the generation job." },
        { title: "Batch invoices", href: "/admin/batch-invoices", icon: Receipt, summary: "Payment invoices issued to training partners for submitted batches." },
      ],
    },
    {
      title: "Setup",
      items: [
        { title: "Schemes", href: "/admin/schemes", icon: Landmark, summary: "Create schemes with logo, type and price per candidate." },
        { title: "Sectors & courses", href: "/admin/sectors", icon: BookOpen, summary: "Manage sectors and the courses (with NOS) under them." },
        { title: "Certificate formats", href: "/admin/certificate-formats", icon: Award, summary: "Certificate format per training partner and scheme." },
        { title: "SNA accounts", href: "/admin/sna", icon: MapPinned, summary: "Create and list State Nodal Agency accounts." },
        { title: "LC/RC accounts", href: "/admin/lcrc", icon: Briefcase, summary: "Create LC/RC logins for corporate approvals; credentials are emailed." },
        { title: "Notifications", href: "/admin/notifications", icon: Megaphone, summary: "Publish notices shown on the public site." },
        { title: "Admins", href: "/admin/admins", icon: ShieldCheck, summary: "Create additional admin accounts." },
      ],
    },
    {
      title: "Offline partners",
      items: [
        { title: "Offline training partners", href: "/admin/offline", icon: Building, summary: "Partners CUTM serves offline: no login, CUTM enters their batches." },
        { title: "Offline batches", href: "/admin/offline/batches", icon: FileStack, summary: "Candidates, assessment, sheets and certificates of offline partners." },
        { title: "CUTM assessors", href: "/admin/offline/assessors", icon: IdCard, summary: "CUTM's own assessors and their ID cards." },
        { title: "Document formats", href: "/admin/offline/templates", icon: ScrollText, summary: "Certificate, attendance sheet, result sheet and ID card per partner and scheme." },
      ],
    },
  ],
  tp: [
    {
      items: [
        { title: "Dashboard", href: "/tp", icon: LayoutDashboard, summary: "Application status, batches, candidates and pending payments at a glance." },
      ],
    },
    {
      title: "Training",
      items: [
        { title: "Centres", href: "/tp/centres", icon: School, summary: "Create centres, update details and see SNA approval per scheme." },
        { title: "Courses", href: "/tp/courses", icon: BookOpen, summary: "Choose the courses you train in; batches are created for them." },
        { title: "Batches", href: "/tp/batches", icon: Layers, summary: "Create batches, add candidates, confirm for assessment." },
      ],
    },
    {
      title: "Finance & results",
      items: [
        { title: "Payments", href: "/tp/payments", icon: Wallet, summary: "Batch fees, upload payment proof and track approval." },
        { title: "Invoices", href: "/tp/invoices", icon: Receipt, summary: "Payment invoice of every submitted batch, as PDF." },
        { title: "Results & certificates", href: "/tp/results", icon: Award, summary: "Marksheets and certificates of completed batches." },
      ],
    },
    {
      title: "Account",
      items: [{ title: "Profile", href: "/tp/profile", icon: Settings, summary: "Organisation details, sectors, courses and login email." }],
    },
  ],
  sna: [
    {
      items: [
        { title: "Dashboard", href: "/sna", icon: LayoutDashboard, summary: "Pending centre approvals and certificates for your state and scheme." },
      ],
    },
    {
      title: "Approvals",
      items: [
        { title: "Centres", href: "/sna/centres", icon: School, summary: "Approve training centres for your scheme." },
      ],
    },
    {
      title: "Records",
      items: [
        { title: "Training partners", href: "/sna/training-partners", icon: Building2, summary: "Training partners with centres under your scheme in your state." },
        { title: "Certificates & transcripts", href: "/sna/results", icon: Award, summary: "Certificates and mark transcripts of assessed batches in your scheme." },
      ],
    },
  ],
  lcrc: [
    {
      items: [{ title: "Dashboard", href: "/lcrc", icon: LayoutDashboard, summary: "Corporate approvals waiting for you." }],
    },
    {
      title: "Approvals",
      items: [
        { title: "Centres", href: "/lcrc/centres", icon: School, summary: "Approve training centres for corporate schemes." },
        { title: "Batches", href: "/lcrc/batches", icon: ListChecks, summary: "Approve submitted corporate batches." },
        { title: "Results", href: "/lcrc/results", icon: Award, summary: "Review results, approve them and publish certificates." },
      ],
    },
    {
      title: "Account",
      items: [{ title: "Profile", href: "/lcrc/profile", icon: Settings, summary: "Your account and password." }],
    },
  ],
};

export const findNavItem = (portal: PortalSlug, href: string): NavItem | undefined =>
  NAVIGATION[portal].flatMap((section) => section.items).find((item) => item.href === href);
