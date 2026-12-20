import { AppointmentStatus, ClientSubscriptionStatus } from "@prisma/client";
import { db } from "@/lib/db";

export type ClientAreaBarbershop = {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  street: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  logoUrl: string | null;
  clubEnabled: boolean;
};

export type ClientAreaAppointment = {
  id: string;
  date: Date;
  endTime: Date | null;
  status: AppointmentStatus;
  professionalName: string;
  serviceLabel: string;
  finalAmountInCents: number;
};

export type ClientAreaService = {
  id: string;
  name: string;
  description: string | null;
  priceInCents: number;
};

export type ClientAreaContext = {
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  barbershop: ClientAreaBarbershop;
  upcomingAppointments: ClientAreaAppointment[];
  subscription: {
    planName: string;
    status: ClientSubscriptionStatus;
  } | null;
  popularServices: ClientAreaService[];
  businessHours: { dayOfWeek: number; openTime: string; closeTime: string; isOpen: boolean }[];
};

const UPCOMING_STATUSES: AppointmentStatus[] = [
  AppointmentStatus.pending,
  AppointmentStatus.confirmed,
];

const barbershopSelect = {
  id: true,
  name: true,
  slug: true,
  phone: true,
  street: true,
  neighborhood: true,
  city: true,
  state: true,
  logoUrl: true,
  clubEnabled: true,
} as const;

export async function listClientBarbershopSlugs(
  userId: string,
): Promise<{ slug: string; name: string }[]> {
  const clients = await db.client.findMany({
    where: { userId },
    select: { barbershop: { select: { slug: true, name: true } } },
    orderBy: { updatedAt: "desc" },
  });
  const seen = new Set<string>();
  return clients
    .map((c) => c.barbershop)
    .filter((b) => {
      if (seen.has(b.slug)) return false;
      seen.add(b.slug);
      return true;
    });
}

export async function getClientAreaContext(
  userId: string,
  slugParam?: string,
): Promise<ClientAreaContext | null> {
  const clients = await db.client.findMany({
    where: { userId },
    include: { barbershop: { select: barbershopSelect } },
    orderBy: { updatedAt: "desc" },
  });

  if (clients.length === 0) return null;

  const client =
  (slugParam ? clients.find((c) => c.barbershop.slug === slugParam) : undefined) ?? clients[0];

  const now = new Date();

  const [appointments, subscription, popularServices, businessHours] = await Promise.all([
    db.appointment.findMany({
      where: {
        clientId: client.id,
        barbershopId: client.barbershopId,
        status: { in: UPCOMING_STATUSES },
        date: { gte: now },
      },
      include: {
        professional: { select: { name: true } },
        service: { select: { name: true } },
        services: { select: { serviceName: true }, take: 3 },
      },
      orderBy: { date: "asc" },
      take: 5,
    }),
    db.clientSubscription.findFirst({
      where: { clientId: client.id, status: { in: ["active", "pending", "suspended"] } },
      orderBy: { updatedAt: "desc" },
      include: { plan: { select: { name: true } } },
    }),
    db.service.findMany({
      where: { barbershopId: client.barbershopId, isActive: true },
      orderBy: [{ priceInCents: "desc" }],
      take: 3,
      select: { id: true, name: true, description: true, priceInCents: true },
    }),
    db.businessHour.findMany({
      where: { barbershopId: client.barbershopId },
      orderBy: { dayOfWeek: "asc" },
    }),
  ]);

  return {
    clientId: client.id,
    clientName: client.name,
    clientPhone: client.phone,
    clientEmail: client.email,
    barbershop: client.barbershop,
    upcomingAppointments: appointments.map((a) => ({
      id: a.id,
      date: a.date,
      endTime: a.endTime,
      status: a.status,
      professionalName: a.professional.name,
      serviceLabel:
        a.services.length > 0
          ? a.services.map((s) => s.serviceName).join(", ")
          : a.service.name,
      finalAmountInCents: a.finalAmountInCents || 0,
    })),
    subscription: subscription
      ? { planName: subscription.plan.name, status: subscription.status }
      : null,
    popularServices: popularServices,
    businessHours,
  };
}

export async function listClientAppointments(userId: string, slug: string) {
  const ctx = await getClientAreaContext(userId, slug);
  if (!ctx) return null;

  const appointments = await db.appointment.findMany({
    where: {
      clientId: ctx.clientId,
      barbershopId: ctx.barbershop.id,
    },
    include: {
      professional: { select: { name: true } },
      service: { select: { name: true } },
      services: { select: { serviceName: true } },
    },
    orderBy: { date: "desc" },
    take: 30,
  });

  return { ctx, appointments };
}