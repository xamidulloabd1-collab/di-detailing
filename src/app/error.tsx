"use client";
import { uz } from "@/lib/i18n/uz";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap grid min-h-screen place-content-center gap-6 text-center">
      <h1 className="h2">{uz.errors.server}</h1>
      <a className="text-2xl font-bold" href="tel:+998914712000">+998 91 471 20 00</a>
      <button type="button" className="btn btn-red" onClick={reset}>{uz.errors.retry}</button>
    </main>
  );
}
