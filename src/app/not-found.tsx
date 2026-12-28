import Link from "next/link";
import { uz } from "@/lib/i18n/uz";

export default function NotFound() {
  return (
    <main className="wrap grid min-h-screen place-content-center gap-6 text-center">
      <h1 className="h2">{uz.errors.notFound}</h1>
      <Link href="/" className="btn btn-red">{uz.errors.home}</Link>
    </main>
  );
}
