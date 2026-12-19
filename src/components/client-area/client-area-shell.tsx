"use client";

import {
  Calendar,
  Crown,
  Home,
  Info,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

type ShopOption = { slug: string; name: string };

type BusinessHourRow = {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
};

const DAY_LABELS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

type Props = {
  barbershopName: string;
  barbershopSlug: string;
  logoUrl: string | null;
  pageTitle: string;
  shops: ShopOption[];
  phone?: string | null;
  address?: string | null;
  businessHours?: BusinessHourRow[];
  children: React.ReactNode;
};

function shopQuery(slug: string) {
  return `?loja=${encodeURIComponent(slug)}`;
}

export function ClientAreaShell({
  barbershopName,
  barbershopSlug,
  logoUrl,
  pageTitle,
  shops,
  phone,
  address,
  businessHours = [],
  children,
}: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const pathname = usePathname();
  const q = shopQuery(barbershopSlug);

  const nav = [
    { href: `/conta${q}`, label: "Início", icon: Home, active: pathname === "/conta" },
    {
      href: `/conta/agendamentos${q}`,
      label: "Agendamentos",
      icon: Calendar,
      active: pathname.startsWith("/conta/agendamentos"),
    },
    {
      href: `/${barbershopSlug}/clube`,
      label: "Assinatura",
      icon: Crown,
      active: false,
    },
    {
      href: `/conta/perfil${q}`,
      label: "Perfil",
      icon: User,
      active: pathname.startsWith("/conta/perfil"),
    },
  ];

  return (
    <div className="relative min-h-screen pb-24">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-[280px] flex-col border-r transition-transform duration-300 md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "linear-gradient(145deg, #141417, #0f0f12)",
          borderColor: "var(--pb-border)",
        }}
      >
        <div
          className="flex items-center gap-3 border-b px-5 py-5"
          style={{ borderColor: "var(--pb-border)" }}
        >
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt=""
              width={40}
              height={40}
              className="rounded-lg object-cover"
            />
          ) : (
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold"
              style={{ background: "var(--pb-card)", color: "var(--pb-gold)" }}
            >
              {barbershopName.charAt(0)}
            </div>
          )}
          <span className="text-sm font-semibold leading-tight">{barbershopName}</span>
          <button
            type="button"
            className="ml-auto md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Fechar"
          >
            <X size={20} style={{ color: "var(--pb-text-secondary)" }} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 py-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 border-l-[3px] px-5 py-3.5 text-sm transition-colors"
                style={{
                  borderColor: item.active ? "var(--pb-gold)" : "transparent",
                  background: item.active ? "rgba(212, 167, 86, 0.12)" : undefined,
                  color: item.active ? "var(--pb-gold)" : "var(--pb-text-secondary)",
                }}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="flex w-full items-center gap-3 border-l-[3px] border-transparent px-5 py-3.5 text-sm transition-colors hover:opacity-90"
            style={{ color: "var(--pb-text-secondary)" }}
          >
            <Info size={18} />
            Informações
          </button>
        </nav>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="mt-auto flex items-center gap-3 border-t px-5 py-4 text-sm"
          style={{ borderColor: "var(--pb-border)", color: "var(--pb-error)" }}
        >
          <LogOut size={18} />
          Sair
        </button>
      </aside>

      <header
        className="sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md md:pl-[296px]"
        style={{
          borderColor: "var(--pb-border)",
          backgroundColor: "rgba(11, 11, 13, 0.85)",
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="md:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu size={22} />
          </button>
          <h1 className="text-base font-semibold">{pageTitle}</h1>
        </div>
        {shops.length > 1 && (
          <select
            className="max-w-[140px] truncate rounded-lg border px-2 py-1 text-xs"
            style={{
              borderColor: "var(--pb-border)",
              background: "var(--pb-card)",
              color: "var(--pb-text-secondary)",
            }}
            value={barbershopSlug}
            onChange={(e) => {
              window.location.href = `${pathname}${shopQuery(e.target.value)}`;
            }}
          >
            {shops.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </header>

      <div className="mx-auto max-w-4xl px-4 py-6 md:pl-[296px]">{children}</div>

      {infoOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6"
            style={{ background: "var(--pb-card)", borderColor: "var(--pb-border)" }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Informações</h2>
              <button type="button" onClick={() => setInfoOpen(false)} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4 text-sm" style={{ color: "var(--pb-text-secondary)" }}>
              {address && (
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-[var(--pb-text-tertiary)]">
                    Endereço
                  </p>
                  <p>{address}</p>
                </div>
              )}
              {phone && (
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-[var(--pb-text-tertiary)]">
                    Telefone
                  </p>
                  <a href={`tel:${phone.replace(/\D/g, "")}`} className="hover:underline">
                    {phone}
                  </a>
                </div>
              )}
              {businessHours.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--pb-text-tertiary)]">
                    Horário de funcionamento
                  </p>
                  <ul className="space-y-1">
                    {businessHours.map((h) => (
                      <li key={h.dayOfWeek} className="flex justify-between gap-4">
                        <span>{DAY_LABELS[h.dayOfWeek] ?? `Dia ${h.dayOfWeek}`}</span>
                        <span style={{ color: "var(--pb-text-primary)" }}>
                          {h.isOpen ? `${h.openTime} – ${h.closeTime}` : "Fechado"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!address && !phone && businessHours.length === 0 && (
                <p>Informações de contato ainda não cadastradas pela barbearia.</p>
              )}
            </div>
            <button
              type="button"
              className="mt-6 w-full rounded-xl py-2.5 text-sm font-medium"
              style={{ background: "var(--pb-red)", color: "#fff" }}
              onClick={() => setInfoOpen(false)}
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}