import Image from "next/image";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { Field } from "@/components/admin/ui";
import { getAdmin } from "@/lib/auth";
import { login } from "@/server/admin/actions";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin/dashboard");
  return (
    <main className="grid min-h-screen place-items-center p-5">
      <div className="w-full max-w-sm bg-dark p-8">
        <Image src="/logo/di-detailing-logo.png" alt="DI DETAILING 200" width={75} height={75} className="mx-auto rounded-full" />
        <h1 className="my-6 text-center text-2xl">Boshqaruv paneli</h1>
        <ActionForm action={login} submit="Kirish" submitClass="btn btn-red w-full" className="space-y-4">
          <Field label="Email" name="email" type="email" autoComplete="username" required />
          <Field label="Parol" name="password" type="password" autoComplete="current-password" required />
        </ActionForm>
      </div>
    </main>
  );
}
