// src/app/dashboard/assets/return/page.jsx
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { AssetTag, Card, Detail, DetailGrid, EmptyState, ErrorState, FormSection, FormShell, Loading, PageHeader } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api } from "@/lib/client";

export default function ReturnPage() {
  const router = useRouter();
  const issueId = useSearchParams().get("issue");
  const { data: issue, error: loadError } = useApi(issueId ? `/api/issues/${encodeURIComponent(issueId)}` : null);
  const leave = () => router.push("/dashboard/assets");
  const { submit, busy, error } = useSubmit(
    () => api(`/api/issues/${issue.id}/return`, { method: "POST" }),
    { success: `${issue?.asset_code} is back in stock`, onDone: leave }
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Return asset" description="Put an issued asset back in stock." back={{ href: "/dashboard/assets", label: "Asset inventory" }} />
      <Card flush>
        {!issueId ? <EmptyState title="No asset chosen">Start a return from the asset inventory.</EmptyState>
          : loadError ? <ErrorState error={loadError} /> : !issue ? <Loading /> : (
            <FormShell onSubmit={submit} onCancel={leave} error={error} busy={busy} submitLabel="Return to stock" busyLabel="Returning…" icon={RotateCcw}>
              <FormSection plain>
                <DetailGrid>
                  <Detail label="Asset"><AssetTag>{issue.asset_code}</AssetTag></Detail>
                  <Detail label="Model">{issue.make_model}</Detail>
                  <Detail label="Current holder">{issue.employee_name}</Detail>
                  <Detail label="Employee code" mono>{issue.emp_code}</Detail>
                </DetailGrid>
              </FormSection>
            </FormShell>
          )}
      </Card>
    </div>
  );
}
