"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  ["dashboard", "Umumiy"], ["orders", "Buyurtmalar"], ["services", "Xizmatlar"], ["portfolio", "Portfolio"],
  ["customers", "Mijozlar"], ["reviews", "Sharhlar"], ["settings", "Sozlamalar"],
];

export function Sidebar({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <aside className="border-b border-line bg-dark lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
      <Link href="/" className="hidden items-center gap-3 p-4 lg:flex">
        <Image src="/logo/di-detailing-logo.png" alt="" width={48} height={48} className="rounded-full" />
        <span className="text-sm font-extrabold">Boshqaruv</span>
      </Link>
      <nav aria-label="Boshqaruv menyusi" className="flex overflow-x-auto lg:flex-col">
        {items.map(([slug, label]) => (
          <Link key={slug} href={`/admin/${slug}`} aria-current={path.startsWith(`/admin/${slug}`) ? "page" : undefined}
            className="shrink-0 border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-silver transition-colors duration-200 hover:text-white aria-[current=page]:border-red aria-[current=page]:text-white lg:border-b-0 lg:border-l-2">
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-4 py-3 lg:mt-auto">{children}</div>
    </aside>
  );
}
