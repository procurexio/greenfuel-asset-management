// src/app/dashboard/software/new/page.jsx
"use client";

import FormPage from "@/components/FormPage";
import SoftwareForm from "@/components/forms/SoftwareForm";

export default function NewSoftwarePage() {
  return <FormPage title="Register software" description="Add a software license to the inventory." back={{ href: "/dashboard/software", label: "Software inventory" }} form={SoftwareForm} />;
}
