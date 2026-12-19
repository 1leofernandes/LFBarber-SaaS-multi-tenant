import {
  AppointmentStatus,
  LoginPermission,
  MemberRole,
  Plan,
  PlanStatus,
  PrismaClient,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const PASSWORD = "123456";

const USERS = {
  superadmin: "superadmin@gmail.com",
  admin: "admin@gmail.com",
  adminBarbeiro: "adminbarbeiro@gmail.com",
  barbeiro: "barbeiro@gmail.com",
  cliente: "cliente@gmail.com",
} as const;

const DEMO_SHOP_SLUG = "demo";

/** Remove dados demo anteriores (barbearia primeiro — FK ownerId RESTRICT em users). */
async function resetDemoSeed() {
  const emails = [...Object.values(USERS)];
  const demoShop = await db.barbershop.findUnique({
    where: { slug: DEMO_SHOP_SLUG },
    select: { id: true },
  });
  if (demoShop) {
    await db.barbershop.delete({ where: { id: demoShop.id } });
  }
  await db.user.deleteMany({ where: { email: { in: emails } } });
}

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  await resetDemoSeed();

  await db.$transaction(
    async (tx) => {
    const superadmin = await tx.user.create({
      data: {
        email: USERS.superadmin,
        name: "Super Admin",
        password: passwordHash,
        isSuperadmin: true,
        emailVerified: new Date(),
      },
    });

    const adminUser = await tx.user.create({
      data: {
        email: USERS.admin,
        name: "Admin Dono",
        password: passwordHash,
        emailVerified: new Date(),
      },
    });

    const adminBarbeiroUser = await tx.user.create({
      data: {
        email: USERS.adminBarbeiro,
        name: "Admin Barbeiro",
        password: passwordHash,
        emailVerified: new Date(),
      },
    });

    const barbeiroUser = await tx.user.create({
      data: {
        email: USERS.barbeiro,
        name: "Barbeiro Demo",
        password: passwordHash,
        emailVerified: new Date(),
      },
    });

    const clienteUser = await tx.user.create({
      data: {
        email: USERS.cliente,
        name: "Cliente Demo",
        password: passwordHash,
        emailVerified: new Date(),
      },
    });

    const barbershop = await tx.barbershop.create({
      data: {
        name: "Barbearia Demo",
        slug: DEMO_SHOP_SLUG,
        city: "Ribeirão Preto",
        state: "SP",
        phone: "16999990000",
        plan: Plan.start,
        planStatus: PlanStatus.trial,
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        ownerId: adminUser.id,
        businessHours: {
          create: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            dayOfWeek,
            openTime: "09:00",
            closeTime: "19:00",
            isOpen: dayOfWeek !== 6,
          })),
        },
      },
    });

    const service = await tx.service.create({
      data: {
        barbershopId: barbershop.id,
        name: "Corte masculino",
        durationMin: 30,
        priceInCents: 4500,
      },
    });

    const profBarbeiro = await tx.professional.create({
      data: {
        barbershopId: barbershop.id,
        name: "Barbeiro Demo",
        isActive: true,
      },
    });

    const profAdminBarbeiro = await tx.professional.create({
      data: {
        barbershopId: barbershop.id,
        name: "Admin Barbeiro",
        isActive: true,
      },
    });

    await tx.membership.createMany({
      data: [
        {
          userId: adminUser.id,
          barbershopId: barbershop.id,
          role: MemberRole.admin,
          loginProfile: LoginPermission.cliente,
        },
        {
          userId: adminBarbeiroUser.id,
          barbershopId: barbershop.id,
          role: MemberRole.admin,
          loginProfile: LoginPermission.barbeiro,
          professionalId: profAdminBarbeiro.id,
        },
        {
          userId: barbeiroUser.id,
          barbershopId: barbershop.id,
          role: MemberRole.barber,
          loginProfile: LoginPermission.barbeiro,
          professionalId: profBarbeiro.id,
        },
        {
          userId: clienteUser.id,
          barbershopId: barbershop.id,
          role: MemberRole.client,
          loginProfile: LoginPermission.cliente,
        },
      ],
    });

    await tx.client.create({
      data: {
        barbershopId: barbershop.id,
        userId: clienteUser.id,
        name: "Cliente Demo",
        phone: "16988887777",
        email: USERS.cliente,
      },
    });

    // referência para smoke test de agendamento
    await tx.appointment.create({
      data: {
        barbershopId: barbershop.id,
        professionalId: profBarbeiro.id,
        serviceId: service.id,
        clientName: "Cliente Demo",
        clientPhone: "16988887777",
        clientId: (
          await tx.client.findFirstOrThrow({
            where: { barbershopId: barbershop.id, userId: clienteUser.id },
          })
        ).id,
        date: new Date(),
        endTime: new Date(Date.now() + 30 * 60 * 1000),
        subtotalInCents: 4500,
        discountInCents: 0,
        finalAmountInCents: 4500,
        status: AppointmentStatus.confirmed,
        services: {
          create: {
            serviceId: service.id,
            serviceName: service.name,
            servicePriceInCents: 4500,
            serviceDurationMin: 30,
          },
        },
      },
    });

    console.log("Seed OK — senha de todos:", PASSWORD);
    console.log({
      barbershopSlug: barbershop.slug,
      superadmin: superadmin.email,
      admin: USERS.admin,
      adminBarbeiro: USERS.adminBarbeiro,
      barbeiro: USERS.barbeiro,
      cliente: USERS.cliente,
    });
  },
    { timeout: 60_000 },
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());