// src/components/FormPage.jsx
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";

/** A form opened by its own address instead of as a popup. */
export default function FormPage({ title, description, back, form: Form }) {
  const router = useRouter();
  const preset = useSearchParams().get("asset") ?? "";
  const leave = () => router.push(back.href);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={title} description={description} back={back} />
      <Card flush><Form preset={preset} onDone={leave} onCancel={leave} /></Card>
    </div>
  );
}
