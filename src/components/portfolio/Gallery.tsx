"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BeforeAfter } from "./BeforeAfter";
import { uz } from "@/lib/i18n/uz";
import { Stagger, StaggerItem } from "@/components/ui/AnimateIn";
import { springs } from "@/components/ui/springs";

export type GalleryItem = {
  id: string;
  type: "IMAGE" | "VIDEO" | "BEFORE_AFTER";
  title: string;
  description: string | null;
  mediaUrl: string | null;
  posterUrl: string | null;
  beforeUrl: string | null;
  afterUrl: string | null;
  category: { name: string } | null;
};

const cover = (i: GalleryItem) => (i.type === "IMAGE" ? i.mediaUrl : i.type === "VIDEO" ? i.posterUrl : i.afterUrl);

export function Gallery({ items }: { items: GalleryItem[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = index !== null ? items[index] : null;
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);
  const reduce = useReducedMotion();

  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <Stagger as="ul" className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-3" stagger={0.06}>
        {items.map((item, i) => (
          <StaggerItem key={item.id} as="li">
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group block w-full text-left"
              aria-label={`${uz.portfolio.open}: ${item.title}`}
            >
              <span className="relative block aspect-[4/5] overflow-hidden bg-card">
                {cover(item) ? (
                  <Image
                    src={cover(item)!}
                    alt=""
                    fill
                    sizes="(min-width:1024px) 26rem, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                ) : item.type === "VIDEO" && item.mediaUrl ? (
                  <video src={`${item.mediaUrl}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                ) : null}
                <span className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/25" />
                {item.type !== "IMAGE" && (
                  <span className="absolute bottom-2 left-2 bg-black/80 px-2 py-1 text-xs font-bold">
                    {item.type === "VIDEO" ? "▶ Video" : uz.portfolio.types.BEFORE_AFTER}
                  </span>
                )}
              </span>
              <span className="mt-3 block text-sm font-bold transition-colors duration-200 group-hover:text-red-text md:text-base">
                {item.title}
              </span>
              {item.category && <span className="block text-xs text-silver md:text-sm">{item.category.name}</span>}
            </button>
          </StaggerItem>
        ))}
      </Stagger>
      <dialog
        ref={dialog}
        onClose={() => setIndex(null)}
        aria-label={open?.title}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).tagName === "INPUT" || (e.target as HTMLElement).tagName === "VIDEO") return;
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
        className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-black p-0 text-white"
      >
        <AnimatePresence mode="wait">
          {open && (
            <motion.div
              key={open.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={springs.pop}
              className="flex h-full flex-col"
            >
              <div className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="font-bold">{open.title}</p>
                  {open.description && <p className="max-w-2xl text-sm text-silver">{open.description}</p>}
                </div>
                <button type="button" autoFocus className="btn btn-line btn-sm" onClick={() => setIndex(null)}>
                  {uz.nav.close}
                </button>
              </div>
              <div className="relative min-h-0 flex-1">
                {open.type === "IMAGE" && open.mediaUrl && (
                  <Image src={open.mediaUrl} alt={open.title} fill sizes="100vw" className="object-contain" />
                )}
                {open.type === "VIDEO" && open.mediaUrl && (
                  <video
                    src={open.mediaUrl}
                    poster={open.posterUrl ?? undefined}
                    controls
                    autoPlay
                    playsInline
                    className="absolute inset-0 h-full w-full object-contain"
                  />
                )}
                {open.type === "BEFORE_AFTER" && open.beforeUrl && open.afterUrl && (
                  <div className="mx-auto flex h-full max-w-[min(100%,34rem)] items-center px-2">
                    <BeforeAfter before={open.beforeUrl} after={open.afterUrl} title={open.title} className="aspect-[9/16] max-h-full" />
                  </div>
                )}
              </div>
              {items.length > 1 && (
                <div className="flex justify-center gap-3 p-4">
                  <button type="button" className="btn btn-line btn-sm" onClick={() => step(-1)}>
                    {uz.portfolio.prev}
                  </button>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => step(1)}>
                    {uz.portfolio.next}
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </>
  );
}
