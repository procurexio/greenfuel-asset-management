// src/app/dashboard/assets/new/page.jsx
"use client";

import FormPage from "@/components/FormPage";
import AssetForm from "@/components/forms/AssetForm";

export default function NewAssetPage() {
  return <FormPage title="Register asset" description="Add a new asset to the inventory." back={{ href: "/dashboard/assets", label: "Asset inventory" }} form={AssetForm} />;
}
