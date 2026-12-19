import { auth } from "@/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function ContaClientePage({
  searchParams,
}: {
  searchParams: Promise<{ loja?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { loja } = await searchParams;
  const slug = loja ?? "demo";

  const barbershop = await db.barbershop.findUnique({
    where: { slug },
    select: { name: true, slug: true },
  });

  const client =
    barbershop &&
    (await db.client.findFirst({
      where: { userId: session.user.id, barbershopId: barbershop.id },
      include: { barbershop: { select: { slug: true, name: true } } },
    }));

  return (
    <main className="mx-auto max-w-lg px-6 py-16 text-white">
      <h1 className="text-2xl font-bold mb-2">Área do cliente</h1>
      <p className="text-zinc-400 text-sm mb-8">
        Olá, {session.user.name ?? session.user.email}
      </p>
      {client ? (
        <p className="mb-6 text-sm">
          Barbearia: <strong>{client.barbershop.name}</strong>
        </p>
      ) : (
        <p className="mb-6 text-sm text-zinc-500">Nenhum vínculo de cliente encontrado.</p>
      )}
      <div className="flex flex-col gap-3">
        <Link
          href={`/${slug}/book`}
          className="rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-medium hover:bg-white/15"
        >
          Agendar horário
        </Link>
        <Link
          href={`/${slug}/clube`}
          className="rounded-xl border border-white/10 px-4 py-3 text-center text-sm hover:bg-white/5"
        >
          Clube de assinatura
        </Link>
      </div>
    </main>
  );
}