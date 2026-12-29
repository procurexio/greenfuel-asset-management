"use client";

import { Card, ErrorState } from "@/components/ui";

export default function DashboardError({ reset }) {
  return <Card><ErrorState error={{ message: "This page ran into a problem. Your saved data is not affected." }} onRetry={reset} /></Card>;
}
