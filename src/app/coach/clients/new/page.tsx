import { redirect } from "next/navigation";
import { requireCoachArea } from "@/lib/auth/session";
import { canManageClients } from "@/lib/permissions/team";
import { coachCanWrite } from "@/lib/permissions";
import { getClientCapacity } from "@/lib/services/clients";
import { AddClientForm } from "./add-client-form";

export default async function AddClientPage() {
  const ctx = await requireCoachArea(canManageClients);
  // Read-only (expired owner subscription) coaches/team members cannot create
  // clients — enforced here and again server-side in the action.
  if (!coachCanWrite(ctx.status)) {
    redirect("/coach/subscription");
  }
  // At the cap: show the "contact us" notice instead of the form.
  const cap = await getClientCapacity(ctx.coachId);
  return <AddClientForm maxClients={cap.max} initiallyReached={cap.reached} />;
}
