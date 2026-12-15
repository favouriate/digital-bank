import { EmptyState } from "@/components/ui/empty-state";

export default function Page() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Analytics</h1>
      <EmptyState title="Analytics unavailable" description="Balance and spending reports are currently unavailable. You can review individual entries in Transactions." />
    </section>
  );
}
