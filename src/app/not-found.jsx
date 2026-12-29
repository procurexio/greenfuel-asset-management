import { Button, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <EmptyState title="Page not found">
        <p>The link may be out of date.</p>
        <Button className="mt-4" size="sm" href="/dashboard">Go to dashboard</Button>
      </EmptyState>
    </main>
  );
}
