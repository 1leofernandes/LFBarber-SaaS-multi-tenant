import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export default async function SuperadminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { isSuperadmin: true, email: true, name: true },
  });

  if (!user?.isSuperadmin) redirect("/dashboard");

  const shopCount = await db.barbershop.count();

  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-white">
      <h1 className="text-2xl font-bold mb-2">Superadmin</h1>
      <p className="text-zinc-400 text-sm mb-8">{user.email}</p>
      <p className="text-sm">
        Barbearias cadastradas: <strong>{shopCount}</strong>
      </p>
      <p className="mt-8 text-xs text-zinc-500">
        Painel completo da plataforma — placeholder para ferramentas globais.
      </p>
    </main>
  );
}