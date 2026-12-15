import { EmptyState } from "@/components/ui/empty-state";

export default function Page() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Support</h1>
      <EmptyState title="Support unavailable" description="In-app support requests are currently unavailable." />
    </section>
  );
}
