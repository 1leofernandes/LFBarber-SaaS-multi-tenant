import { ClientAreaPage } from "@/components/client-area/client-area-page";
import { loadClientAreaPage } from "@/lib/client-area-page";
import { Mail, Phone, User } from "lucide-react";

export default async function ContaPerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ loja?: string }>;
}) {
  const { shops, ctx } = await loadClientAreaPage(searchParams);

  const rows = [
    { icon: User, label: "Nome", value: ctx.clientName },
    { icon: Mail, label: "E-mail", value: ctx.clientEmail ?? "—" },
    { icon: Phone, label: "Telefone", value: ctx.clientPhone },
  ];

  return (
    <ClientAreaPage pageTitle="Perfil" shops={shops} ctx={ctx}>
      <p className="mb-6 text-sm" style={{ color: "var(--pb-text-secondary)" }}>
        Seus dados na barbearia {ctx.barbershop.name}. Para alterar, fale com a recepção.
      </p>
      <ul className="space-y-3">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li
              key={row.label}
              className="flex items-start gap-4 rounded-2xl border p-4"
              style={{ background: "var(--pb-card)", borderColor: "var(--pb-border)" }}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: "rgba(212, 167, 86, 0.12)", color: "var(--pb-gold)" }}
              >
                <Icon size={18} />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--pb-text-tertiary)]">
                  {row.label}
                </p>
                <p className="mt-1 font-medium">{row.value}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </ClientAreaPage>
  );
}