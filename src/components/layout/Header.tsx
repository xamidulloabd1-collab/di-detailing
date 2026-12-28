"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  const reduce = useReducedMotion();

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
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${
        scrolled || open || path !== "/" ? "border-line bg-black/95 backdrop-blur-md" : "border-transparent"
      }`}
    >
      <div className="wrap flex h-20 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-90" aria-label={name}>
          <Image src="/logo/di-detailing-logo.png" alt="" width={56} height={56} priority className="rounded-full" />
          <span className="hidden text-sm font-extrabold [font-stretch:122%] sm:block">{name}</span>
        </Link>
        <nav aria-label={uz.nav.main} className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path.startsWith(l.href) ? "page" : undefined}
              className="relative py-2 text-sm font-semibold text-silver transition-colors duration-200 hover:text-white aria-[current=page]:text-white"
            >
              {l.label}
              {path.startsWith(l.href) && (
                <motion.span
                  layoutId="nav-indicator"
                  className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-red"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/booking" className="btn btn-red btn-sm">
            {uz.nav.book}
          </Link>
          <button
            type="button"
            className="btn btn-line btn-sm lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? uz.nav.close : uz.nav.menu}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label={uz.nav.main}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="h-[calc(100dvh-5rem)] overflow-y-auto border-t border-line bg-black/98 backdrop-blur-md lg:hidden"
          >
            <ul className="wrap py-4">
              {links.map((l, i) => (
                <motion.li
                  key={l.href}
                  className="border-b border-line"
                  initial={reduce ? false : { opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block py-5 text-2xl font-bold transition-colors hover:text-red-text [font-stretch:122%]"
                  >
                    {l.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
