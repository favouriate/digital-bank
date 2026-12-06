import Link from "next/link";
import { AddMoneyView } from "@/features/add-money/components/add-money-view";

export default function DemoFundingPage() {
  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        This flow uses demo data. <Link href="/add-money" className="text-primary underline">Open API funding</Link>
      </p>
      <AddMoneyView />
    </>
  );
}
