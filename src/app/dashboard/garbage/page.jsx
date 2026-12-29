// src/app/dashboard/garbage/page.jsx
"use client";

import FormPage from "@/components/FormPage";
import GarbageForm from "@/components/forms/GarbageForm";

export default function GarbagePage() {
  return <FormPage title="Mark asset as garbage" description="Retire an asset that can no longer be used." back={{ href: "/dashboard/assets", label: "Asset inventory" }} form={GarbageForm} />;
}
