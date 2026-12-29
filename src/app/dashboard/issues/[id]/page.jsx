// src/app/dashboard/issues/[id]/page.jsx
"use client";

import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FileText, Pencil } from "lucide-react";
import FormFields from "@/components/FormFields";
import { useSession } from "@/components/SessionProvider";
import { AssetTag, Button, Card, Detail, DetailGrid, ErrorState, Field, FormSection, FormShell, Loading, PageHeader } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useSubmit } from "@/hooks/useSubmit";
import { api, formatDateTime } from "@/lib/client";
import { CHECKLIST_FIELDS, EMPLOYEE_FIELDS, SYSTEM_FIELDS } from "@/lib/issue-fields";

const SECTIONS = [["Employee", EMPLOYEE_FIELDS], ["System details", SYSTEM_FIELDS], ["Setup checklist", CHECKLIST_FIELDS]];
const FIELD_NAMES = [...SECTIONS.flatMap(([, fields]) => fields.map((f) => f.name)), "remarks"];

function EditIssue({ issue, onDone }) {
  const [form, setForm] = useState(() => Object.fromEntries(FIELD_NAMES.map((name) => [name, issue[name] ?? ""])));
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const { submit, busy, error } = useSubmit(() => api(`/api/issues/${issue.id}`, { method: "PUT", body: form }), { success: "Issue updated", onDone });
  return (
    <Card flush>
      <FormShell onSubmit={submit} onCancel={onDone} error={error} busy={busy} submitLabel="Save changes">
        {SECTIONS.map(([title, fields]) => (
          <FormSection key={title} title={title}><FormFields fields={fields} values={form} onChange={set} /></FormSection>
        ))}
        <FormSection plain><Field as="textarea" rows={3} label="Remarks" value={form.remarks} onChange={(e) => set("remarks", e.target.value)} /></FormSection>
      </FormShell>
    </Card>
  );
}

export default function IssueDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const { can } = useSession();
  const editing = useSearchParams().get("mode") === "edit";
  const { data: issue, error, reload } = useApi(`/api/issues/${id}`);

  if (error) return <Card><ErrorState error={error} onRetry={reload} /></Card>;
  if (!issue) return <Loading />;

  return (
    <>
      <PageHeader back={{ href: "/dashboard/issues", label: "Issued assets" }} title={issue.employee_name || "Issue"} description={<AssetTag>{issue.asset_code}</AssetTag>}>
        <Button icon={FileText} href={`/api/issues/${id}/form`} target="_blank" prefetch={false}>Open PDF</Button>
        {!editing && can("manage_issues") && <Button variant="primary" icon={Pencil} href={`/dashboard/issues/${id}?mode=edit`}>Edit</Button>}
      </PageHeader>
      {editing ? <EditIssue key={issue.id} issue={issue} onDone={() => router.replace(`/dashboard/issues/${id}`)} /> : (
        <>
          <Card title="Asset">
            <DetailGrid>
              <Detail label="Make and model">{issue.make_model}</Detail>
              <Detail label="Serial number" mono>{issue.serial_no}</Detail>
              <Detail label="Issued on">{formatDateTime(issue.created_at)}</Detail>
              <Detail label="Remarks">{issue.remarks}</Detail>
            </DetailGrid>
          </Card>
          {SECTIONS.map(([title, fields]) => (
            <Card key={title} title={title}>
              <DetailGrid>
                {fields.map((f) => <Detail key={f.name} label={f.label} mono={["emp_code", "ip_address", "hostname"].includes(f.name)}>{{ YES: "Yes", NO: "No" }[issue[f.name]] ?? issue[f.name]}</Detail>)}
              </DetailGrid>
            </Card>
          ))}
        </>
      )}
    </>
  );
}
