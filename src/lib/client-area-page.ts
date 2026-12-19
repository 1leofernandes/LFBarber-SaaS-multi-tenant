import { auth } from "@/auth";
import {
  getClientAreaContext,
  listClientBarbershopSlugs,
  type ClientAreaContext,
} from "@/lib/client-area";
import { redirect } from "next/navigation";

export type ClientAreaPageData = {
  userId: string;
  userDisplayName: string;
  shops: { slug: string; name: string }[];
  ctx: ClientAreaContext;
};

export async function loadClientAreaPage(
  searchParams: Promise<{ loja?: string }>,
): Promise<ClientAreaPageData> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const shops = await listClientBarbershopSlugs(session.user.id);
  if (shops.length === 0) {
    redirect("/onboarding");
  }

  const { loja } = await searchParams;
  const slug = loja ?? shops[0]!.slug;
  const ctx = await getClientAreaContext(session.user.id, slug);
  if (!ctx) redirect("/onboarding");

  return {
    userId: session.user.id,
    userDisplayName: session.user.name ?? ctx.clientName,
    shops,
    ctx,
  };
}