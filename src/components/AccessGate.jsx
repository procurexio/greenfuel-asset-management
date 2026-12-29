// src/components/AccessGate.jsx
"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { canOpen } from "@/lib/access";
import { useSession } from "@/components/SessionProvider";
import { Button, Card, EmptyState, ErrorState, Loading } from "@/components/ui";

/** Renders a page only once we know the user may open it, so forms never flash up. */
export default function AccessGate({ children }) {
  const pathname = usePathname();
  const editing = useSearchParams().get("mode") === "edit";
  const { user, error, refresh, can } = useSession();
  const changingPassword = pathname === "/dashboard/change-password";

  if (!user) return error ? <Card><ErrorState error={error} onRetry={refresh} /></Card> : <Loading />;
  if (user.must_change_password && !changingPassword) {
    window.location.replace("/dashboard/change-password");
    return <Loading />;
  }
  if (!canOpen(can, pathname, editing)) {
    return (
      <Card>
        <EmptyState icon={LockKeyhole} title="You don't have access to this page">
          <p>Your role is {user.role}. Ask an administrator if you need this for your work.</p>
          {can("view_dashboard") && <Button className="mt-4" size="sm" href="/dashboard">Go to dashboard</Button>}
        </EmptyState>
      </Card>
    );
  }
  return children;
}
