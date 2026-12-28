import { Sidebar } from "@/components/admin/Sidebar";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/server/admin/actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar>
        <form action={logout} className="flex items-center justify-between gap-3 lg:block">
          <p className="truncate text-xs text-silver lg:mb-2">{admin.email}</p>
          <button type="submit" className="btn btn-line btn-sm">Chiqish</button>
        </form>
      </Sidebar>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
