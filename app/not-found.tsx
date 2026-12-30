import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-3xl font-bold">Diese Seite gibt es nicht</h1>
      <p className="mt-3 text-muted">Vielleicht hat sich die Adresse geändert.</p>
      <Link href="/plan" className="btn btn-primary mt-6">
        Zum Semesterplan
      </Link>
    </main>
  );
}
