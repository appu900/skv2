// Roles as issued by the backend inside the JWT (`role` claim).
export const ROLES = ["Admin", "TrainingPartner", "SNA", "LCRC"] as const;
export type Role = (typeof ROLES)[number];

// URL segment used for each portal, e.g. /tp/batches.
export type PortalSlug = "admin" | "tp" | "sna" | "lcrc";

export interface RoleConfig {
  role: Role;
  slug: PortalSlug;
  label: string;
  description: string;
  /** Backend login endpoint, relative to /api/v1. */
  loginPath: string;
  /** Field name the backend expects for the email. */
  emailField: string;
  /** SNA login also needs the scheme it belongs to. */
  needsScheme?: boolean;
  /** Public self registration page, when the role can sign up. */
  registerPath?: string;
  /** Portal has a "forgot password" flow (/forgot-password?portal=<slug>). */
  forgotPassword?: boolean;
  /** Not offered on the portal chooser. */
  hidden?: boolean;
}

export const ROLE_CONFIG: Record<PortalSlug, RoleConfig> = {
  admin: {
    role: "Admin",
    slug: "admin",
    label: "Admin",
    description: "Approvals, payments, exams and certificates",
    loginPath: "/admin/login",
    emailField: "email",
  },
  tp: {
    role: "TrainingPartner",
    slug: "tp",
    label: "Training Partner",
    description: "Centres, batches, candidates and payments",
    loginPath: "/tp/login",
    emailField: "registeredOfficeEmail",
    registerPath: "/register/training-partner",
  },
  sna: {
    role: "SNA",
    slug: "sna",
    label: "State Nodal Agency",
    description: "Centre and batch approvals for your state and scheme",
    loginPath: "/sna/login",
    emailField: "email",
    needsScheme: true,
  },
  lcrc: {
    role: "LCRC",
    slug: "lcrc",
    label: "LC/RC",
    description: "Corporate centre, batch and result approvals",
    loginPath: "/lcrc/login",
    emailField: "email",
  },
};

export const slugForRole = (role: Role): PortalSlug =>
  (Object.values(ROLE_CONFIG).find((config) => config.role === role) as RoleConfig).slug;

export const isPortalSlug = (value: string): value is PortalSlug => value in ROLE_CONFIG;
