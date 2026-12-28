"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { uz } from "@/lib/i18n/uz";

const links = [
  { href: "/services", label: uz.nav.services },
  { href: "/portfolio", label: uz.nav.portfolio },
  { href: "/about", label: uz.nav.about },
  { href: "/contact", label: uz.nav.contact },
];

export function Header({ name }: { name: string }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${scrolled || open || path !== "/" ? "border-line bg-black/95" : "border-transparent"}`}>
      <div className="wrap flex h-20 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label={name}>
          <Image src="/logo/di-detailing-logo.png" alt="" width={56} height={56} priority className="rounded-full" />
          <span className="hidden text-sm font-extrabold [font-stretch:122%] sm:block">{name}</span>
        </Link>
        <nav aria-label={uz.nav.main} className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}
              className="py-2 text-sm font-semibold text-silver hover:text-white aria-[current=page]:text-white aria-[current=page]:shadow-[0_2px_0_var(--color-red)]">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/booking" className="btn btn-red btn-sm">{uz.nav.book}</Link>
          <button type="button" className="btn btn-line btn-sm lg:hidden" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
            {open ? uz.nav.close : uz.nav.menu}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label={uz.nav.main} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="h-[calc(100dvh-5rem)] overflow-y-auto border-t border-line bg-black lg:hidden">
            <ul className="wrap py-4">
              {links.map((l) => (
                <li key={l.href} className="border-b border-line">
                  <Link href={l.href} onClick={() => setOpen(false)} className="block py-5 text-2xl font-bold [font-stretch:122%]">{l.label}</Link>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
