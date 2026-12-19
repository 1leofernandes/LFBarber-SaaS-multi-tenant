"use client";

import type { ClientAreaContext } from "@/lib/client-area";
import { formatCentsToBRL } from "@/lib/masks";
import { CalendarCheck, Crown, Scissors } from "lucide-react";
import Link from "next/link";

const STATUS_PT: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Não compareceu",
};

function formatAppointmentWhen(date: Date, endTime: Date | null) {
  const d = new Date(date);
  const time = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const end =
    endTime &&
    new Date(endTime).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const day = d.toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return end ? `${day} · ${time} – ${end}` : `${day} · ${time}`;
}

type Props = {
  data: ClientAreaContext;
  userDisplayName: string;
};

export function ClientHomeCards({ data, userDisplayName }: Props) {
  const { barbershop, upcomingAppointments, subscription, popularServices } = data;
  const bookHref = `/${barbershop.slug}/book`;
  const clubeHref = `/${barbershop.slug}/clube`;

  const subActive = subscription?.status === "active";
  const subLabel = subscription
    ? subscription.status === "active"
      ? subscription.planName
      : subscription.status === "pending"
        ? "Pendente"
        : "Suspenso"
    : "Inativo";

  return (
    <>
      <section className="mb-8">
        <h2 className="text-2xl font-semibold tracking-tight">
          Bem-vindo, {userDisplayName.split(" ")[0]}
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--pb-text-secondary)" }}>
          Gerencie seus agendamentos e aproveite os serviços da {barbershop.name}.
        </p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Plano / clube */}
        <article
          className="rounded-2xl border p-5 md:col-span-2"
          style={{
            background: "linear-gradient(145deg, var(--pb-card), #101013)",
            borderColor: "var(--pb-border)",
          }}
        >
          <div className="mb-3 flex items-start justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-semibold">
              <Crown size={18} style={{ color: "var(--pb-gold)" }} />
              Seu plano
            </h3>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                background: subActive ? "rgba(0, 210, 106, 0.15)" : "rgba(111, 111, 120, 0.2)",
                color: subActive ? "var(--pb-success)" : "var(--pb-text-tertiary)",
              }}
            >
              {subLabel}
            </span>
          </div>
          <p className="mb-4 text-sm" style={{ color: "var(--pb-text-secondary)" }}>
            {subscription
              ? `Você está no plano ${subscription.planName}.`
              : "Aproveite benefícios com uma assinatura recorrente na barbearia."}
          </p>
          {barbershop.clubEnabled ? (
            <Link
              href={clubeHref}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
              style={{ background: "var(--pb-gold)", color: "#0B0B0D" }}
            >
              <Crown size={16} />
              {subscription ? "Gerenciar assinatura" : "Torne-se assinante"}
            </Link>
          ) : (
            <p className="text-xs" style={{ color: "var(--pb-text-tertiary)" }}>
              Clube de assinatura indisponível nesta barbearia no momento.
            </p>
          )}
        </article>

        {/* Próximos agendamentos */}
        <article
          className="rounded-2xl border p-5 md:col-span-2 lg:col-span-1"
          style={{ background: "var(--pb-card)", borderColor: "var(--pb-border)" }}
        >
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <CalendarCheck size={18} style={{ color: "var(--pb-red)" }} />
            Próximos agendamentos
          </h3>
          {upcomingAppointments.length === 0 ? (
            <div className="py-6 text-center">
              <CalendarCheck
                size={32}
                className="mx-auto mb-3 opacity-40"
                style={{ color: "var(--pb-text-tertiary)" }}
              />
              <p className="text-sm" style={{ color: "var(--pb-text-secondary)" }}>
                Você não tem nenhum agendamento marcado
              </p>
              <Link
                href={bookHref}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm"
                style={{ borderColor: "var(--pb-border)" }}
              >
                Agendar agora
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {upcomingAppointments.map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border px-3 py-3 text-sm"
                  style={{ borderColor: "var(--pb-separator)" }}
                >
                  <p className="font-medium">{a.serviceLabel}</p>
                  <p className="mt-1 text-xs" style={{ color: "var(--pb-text-secondary)" }}>
                    {formatAppointmentWhen(a.date, a.endTime)} · {a.professionalName}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: "var(--pb-text-tertiary)" }}>
                    {STATUS_PT[a.status] ?? a.status}
                    {a.finalAmountInCents > 0 &&
                      ` · R$ ${formatCentsToBRL(a.finalAmountInCents)}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={`/conta/agendamentos?loja=${barbershop.slug}`}
            className="mt-4 block text-center text-xs font-medium underline-offset-2 hover:underline"
            style={{ color: "var(--pb-gold)" }}
          >
            Ver todos
          </Link>
        </article>

        {/* Serviços */}
        <article
          className="rounded-2xl border p-5 lg:col-span-1"
          style={{ background: "var(--pb-card)", borderColor: "var(--pb-border)" }}
        >
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <Scissors size={18} style={{ color: "var(--pb-text-secondary)" }} />
            Serviços em destaque
          </h3>
          <ul className="space-y-3">
            {popularServices.map((s) => (
              <li
                key={s.id}
                className="flex items-start justify-between gap-3 border-b pb-3 text-sm last:border-0"
                style={{ borderColor: "var(--pb-separator)" }}
              >
                <div>
                  <p className="font-medium">{s.name}</p>
                  {s.description && (
                    <p className="mt-0.5 text-xs" style={{ color: "var(--pb-text-tertiary)" }}>
                      {s.description}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium" style={{ color: "var(--pb-gold)" }}>
                  R$ {formatCentsToBRL(s.priceInCents)}
                </span>
              </li>
            ))}
          </ul>
          {popularServices.length === 0 && (
            <p className="text-sm" style={{ color: "var(--pb-text-tertiary)" }}>
              Nenhum serviço cadastrado.
            </p>
          )}
        </article>
      </div>

      <Link
        href={bookHref}
        className="fixed bottom-6 right-6 z-20 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold shadow-lg md:right-8"
        style={{
          background: "var(--pb-red)",
          color: "#fff",
          boxShadow: "0 8px 32px var(--pb-red-glow)",
        }}
      >
        + Novo agendamento
      </Link>
    </>
  );
}