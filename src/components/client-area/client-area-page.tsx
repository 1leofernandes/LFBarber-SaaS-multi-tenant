import { ClientAreaShell } from "@/components/client-area/client-area-shell";
import type { ClientAreaContext } from "@/lib/client-area";

function formatAddress(barbershop: ClientAreaContext["barbershop"]) {
  return [barbershop.street, barbershop.neighborhood, barbershop.city, barbershop.state]
    .filter(Boolean)
    .join(", ");
}

type Props = {
  pageTitle: string;
  shops: { slug: string; name: string }[];
  ctx: ClientAreaContext;
  children: React.ReactNode;
};

export function ClientAreaPage({ pageTitle, shops, ctx, children }: Props) {
  const { barbershop, businessHours } = ctx;
  return (
    <ClientAreaShell
      barbershopName={barbershop.name}
      barbershopSlug={barbershop.slug}
      logoUrl={barbershop.logoUrl}
      pageTitle={pageTitle}
      shops={shops}
      phone={barbershop.phone}
      address={formatAddress(barbershop) || null}
      businessHours={businessHours}
    >
      {children}
    </ClientAreaShell>
  );
}