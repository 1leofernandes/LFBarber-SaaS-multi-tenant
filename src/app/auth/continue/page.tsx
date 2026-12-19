import { auth } from "@/auth";
import { resolvePostLoginPath } from "@/lib/auth-redirect";
import { redirect } from "next/navigation";

export default async function AuthContinuePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { path } = await resolvePostLoginPath(session.user.id);
  redirect(path);
}