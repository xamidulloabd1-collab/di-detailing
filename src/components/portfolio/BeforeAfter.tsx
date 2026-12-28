"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { uz } from "@/lib/i18n/uz";

export function BeforeAfter({ before, after, title, sizes = "(min-width:768px) 40rem, 100vw", className = "aspect-[4/5]" }:
  { before: string; after: string; title: string; sizes?: string; className?: string }) {
  const [pos, setPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const move = (x: number) => {
    const r = box.current!.getBoundingClientRect();
    setPos(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)));
  };
  return (
    <div ref={box} className={`relative w-full cursor-ew-resize select-none overflow-hidden bg-card ${className}`}
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => { setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX); }}
      onPointerMove={(e) => dragging && move(e.clientX)}
      onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}>
      <Image src={after} alt={`${title} — ${uz.portfolio.after}`} fill sizes={sizes} className="pointer-events-none object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)`, transition: dragging ? "none" : "clip-path .25s" }}>
        <Image src={before} alt={`${title} — ${uz.portfolio.before}`} fill sizes={sizes} className="pointer-events-none object-cover" />
      </div>
      <span className="absolute left-3 top-3 bg-black/75 px-3 py-1 text-sm font-bold">{uz.portfolio.before}</span>
      <span className="absolute right-3 top-3 bg-red px-3 py-1 text-sm font-bold">{uz.portfolio.after}</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: `${pos}%`, transition: dragging ? "none" : "left .25s" }}>
        <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-lg font-bold text-black">↔</span>
      </div>
      {/* Keyboard and screen-reader control */}
      <input type="range" min={0} max={100} value={Math.round(pos)} onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`${title}: ${uz.portfolio.slider}`} className="peer sr-only" />
      <div className="pointer-events-none absolute inset-0 peer-focus-visible:ring-4 peer-focus-visible:ring-inset peer-focus-visible:ring-white" />
    </div>
  );
}
