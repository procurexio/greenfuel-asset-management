// src/app/dashboard/issues/new/page.jsx
"use client";

import FormPage from "@/components/FormPage";
import IssueForm from "@/components/forms/IssueForm";

export default function NewIssuePage() {
  return <FormPage title="Issue asset" description="IT asset issue and undertaking form." back={{ href: "/dashboard/issues", label: "Issued assets" }} form={IssueForm} />;
}
