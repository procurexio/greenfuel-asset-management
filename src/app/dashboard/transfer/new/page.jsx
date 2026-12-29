// src/app/dashboard/transfer/new/page.jsx
"use client";

import FormPage from "@/components/FormPage";
import TransferForm from "@/components/forms/TransferForm";

export default function NewTransferPage() {
  return <FormPage title="Transfer asset" description="Move an issued asset from one employee to another." back={{ href: "/dashboard/issues", label: "Issued assets" }} form={TransferForm} />;
}
