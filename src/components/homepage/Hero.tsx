"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { uz } from "@/lib/i18n/uz";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ brand, video, image }: { brand: string; video: string | null; image: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().catch(() => {});
  }, []);

  return (
    <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden lg:items-center">
      <motion.div
        className="absolute inset-0 -z-10 lg:left-auto lg:w-[44%] xl:w-[40%]"
        initial={reduce ? false : { scale: 1.06, opacity: 0.7 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease }}
      >
        {image && <Image src={image} alt="" fill priority sizes="(min-width:1024px) 44vw, 100vw" className="object-cover" />}
        {video && (
          <video
            ref={ref}
            className="absolute inset-0 h-full w-full object-cover"
            muted
            loop
            playsInline
            preload="metadata"
            poster={image ?? undefined}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            aria-hidden="true"
          >
            <source src={video} />
          </video>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black from-20% via-black/70 to-black/30 lg:bg-gradient-to-r lg:from-black lg:from-0% lg:via-transparent lg:via-35% lg:to-transparent" />
      </motion.div>

      <div className="wrap pb-14 pt-32 lg:pb-0 lg:pt-20">
        <div className="lg:max-w-[56%] xl:max-w-[60%]">
          <motion.p
            className="mb-5 text-lg font-extrabold [font-stretch:122%]"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease }}
          >
            {brand}
          </motion.p>
          <motion.h1
            className="text-[clamp(1.25rem,6.6vw,3.25rem)] font-extrabold uppercase leading-[1.05] [overflow-wrap:normal] lg:text-[clamp(2.25rem,3.9vw,3.5rem)]"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22, ease }}
          >
            {uz.hero.title}
          </motion.h1>
          <motion.hr
            className="tube tube-on my-7 max-w-xl"
            initial={reduce ? false : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4, ease }}
            style={{ transformOrigin: "left" }}
          />
          <motion.p
            className="lead !text-white/85"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.48, ease }}
          >
            {uz.hero.text}
          </motion.p>
          <motion.div
            className="mt-8 flex flex-col gap-3 sm:flex-row"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.6, ease }}
          >
            <Link href="/booking" className="btn btn-red group relative overflow-hidden sm:order-2">
              <span className="relative z-10">{uz.hero.book}</span>
            </Link>
            <Link href="/services" className="btn btn-line">
              {uz.hero.services}
            </Link>
          </motion.div>
        </div>
      </div>
      {video && (
        <button
          type="button"
          className="absolute right-4 top-24 rounded-sm bg-black/70 px-3 py-2 text-xs font-semibold transition-colors hover:bg-black lg:bottom-6 lg:top-auto"
          onClick={() => (playing ? ref.current?.pause() : ref.current?.play())}
        >
          {playing ? uz.hero.pause : uz.hero.play}
        </button>
      )}
    </section>
  );
}
