import { redirect } from "next/navigation";

// Trainers are not part of AMASY (client, 2026-12-11).
export default function Page() {
  redirect("/tp/batches");
}
