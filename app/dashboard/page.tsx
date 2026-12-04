import { redirect } from "next/navigation";
import DashboardWorkspace from "@/app/dashboard/dashboard-workspace";
import { getSessionUser } from "@/lib/session";
import { getWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const workspace = await getWorkspace(user);

  return (
    <DashboardWorkspace
      user={workspace.user}
      initialInvoices={workspace.invoices}
      initialClients={workspace.clients}
      initialSettings={workspace.settings}
      initialBilling={workspace.billing}
    />
  );
}
