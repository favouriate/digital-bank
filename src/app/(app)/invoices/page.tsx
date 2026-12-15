import { EmptyState } from "@/components/ui/empty-state";

export default function Page() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Invoices</h1>
      <EmptyState title="Invoices unavailable" description="Invoice creation and tracking are currently unavailable." />
    </section>
  );
}
