import { formatCentsToBRL } from "@/lib/masks";
import { AppointmentStatus } from "@prisma/client";
import { Calendar } from "lucide-react";
import Link from "next/link";

const STATUS_PT: Record<AppointmentStatus, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Não compareceu",
};

function formatWhen(date: Date, endTime: Date | null) {
  const d = new Date(date);
  const time = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const end =
    endTime &&
    new Date(endTime).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const day = d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return end ? `${day} · ${time} – ${end}` : `${day} · ${time}`;
}

type Row = {
  id: string;
  date: Date;
  endTime: Date | null;
  status: AppointmentStatus;
  professional: { name: string };
  service: { name: string };
  services: { serviceName: string }[];
  finalAmountInCents: number;
};

type Props = {
  appointments: Row[];
  bookHref: string;
};

export function ClientAppointmentsList({ appointments, bookHref }: Props) {
  if (appointments.length === 0) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ background: "var(--pb-card)", borderColor: "var(--pb-border)" }}
      >
        <Calendar size={40} className="mx-auto mb-4 opacity-40" />
        <p className="text-sm" style={{ color: "var(--pb-text-secondary)" }}>
          Você ainda não tem agendamentos nesta barbearia.
        </p>
        <Link
          href={bookHref}
          className="mt-6 inline-flex rounded-xl px-5 py-2.5 text-sm font-medium"
          style={{ background: "var(--pb-red)", color: "#fff" }}
        >
          Novo agendamento
        </Link>
      </div>
    );
  }

  const now = new Date();

  return (
    <ul className="space-y-3">
      {appointments.map((a) => {
        const label =
          a.services.length > 0
            ? a.services.map((s) => s.serviceName).join(", ")
            : a.service.name;
        const isPast = new Date(a.date) < now;
        return (
          <li
            key={a.id}
            className="rounded-2xl border p-4"
            style={{
              background: "var(--pb-card)",
              borderColor: "var(--pb-border)",
              opacity: isPast && a.status !== "confirmed" && a.status !== "pending" ? 0.85 : 1,
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-medium">{label}</p>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={{
                  background: "rgba(111, 111, 120, 0.2)",
                  color: "var(--pb-text-secondary)",
                }}
              >
                {STATUS_PT[a.status]}
              </span>
            </div>
            <p className="mt-2 text-sm" style={{ color: "var(--pb-text-secondary)" }}>
              {formatWhen(a.date, a.endTime)}
            </p>
            <p className="mt-1 text-sm" style={{ color: "var(--pb-text-tertiary)" }}>
              {a.professional.name}
              {a.finalAmountInCents > 0 && ` · R$ ${formatCentsToBRL(a.finalAmountInCents)}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}