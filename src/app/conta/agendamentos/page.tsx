import { ClientAppointmentsList } from "@/components/client-area/client-appointments-list";
import { ClientAreaPage } from "@/components/client-area/client-area-page";
import { loadClientAreaPage } from "@/lib/client-area-page";
import { listClientAppointments } from "@/lib/client-area";
import Link from "next/link";

export default async function ContaAgendamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ loja?: string }>;
}) {
  const { userId, shops, ctx } = await loadClientAreaPage(searchParams);
  const result = await listClientAppointments(userId, ctx.barbershop.slug);
  const appointments = result?.appointments ?? [];
  const bookHref = `/${ctx.barbershop.slug}/book`;

  return (
    <ClientAreaPage pageTitle="Agendamentos" shops={shops} ctx={ctx}>
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="text-sm" style={{ color: "var(--pb-text-secondary)" }}>
          Histórico e próximos horários em {ctx.barbershop.name}.
        </p>
        <Link
          href={bookHref}
          className="shrink-0 rounded-xl px-4 py-2 text-sm font-medium"
          style={{ background: "var(--pb-red)", color: "#fff" }}
        >
          Agendar
        </Link>
      </div>
      <ClientAppointmentsList appointments={appointments} bookHref={bookHref} />
    </ClientAreaPage>
  );
}