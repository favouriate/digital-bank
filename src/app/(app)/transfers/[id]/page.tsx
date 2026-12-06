import { notFound } from "next/navigation";
import { z } from "zod";
import { LiveTransferDetail } from "@/features/transfers/live/live-transfer-view";

export default async function TransferPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  return <LiveTransferDetail id={id.data} />;
}
