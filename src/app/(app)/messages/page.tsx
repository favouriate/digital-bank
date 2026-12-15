import { EmptyState } from "@/components/ui/empty-state";

export default function Page() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Messages</h1>
      <EmptyState title="Messages unavailable" description="In-app messaging is currently unavailable." />
    </section>
  );
}
