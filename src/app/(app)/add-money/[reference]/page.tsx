import { notFound } from "next/navigation";
import { z } from "zod";
import { FundingStatusView } from "@/features/add-money/live/funding-view";

export default async function FundingPage({ params }: { params: Promise<{ reference: string }> }) {
  const reference = z.uuid().safeParse((await params).reference);
  if (!reference.success) notFound();
  return <FundingStatusView reference={reference.data} />;
}
