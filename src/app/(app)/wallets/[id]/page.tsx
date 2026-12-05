import { notFound } from "next/navigation";
import { z } from "zod";
import { WalletDetail } from "@/features/wallets/components/wallet-detail";

export default async function WalletPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  return <WalletDetail id={id.data} />;
}
