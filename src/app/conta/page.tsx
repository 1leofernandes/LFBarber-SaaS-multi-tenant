import { ClientAreaPage } from "@/components/client-area/client-area-page";
import { ClientHomeCards } from "@/components/client-area/client-home-cards";
import { loadClientAreaPage } from "@/lib/client-area-page";

export default async function ContaClientePage({
  searchParams,
}: {
  searchParams: Promise<{ loja?: string }>;
}) {
  const { userDisplayName, shops, ctx } = await loadClientAreaPage(searchParams);

  return (
    <ClientAreaPage pageTitle="Início" shops={shops} ctx={ctx}>
      <ClientHomeCards data={ctx} userDisplayName={userDisplayName} />
    </ClientAreaPage>
  );
}