import Link from "next/link";
export { notFoundMetadata as metadata } from "@/lib/defaultMetadata";

export default function NotFound() {
  return (
    <section className="wrap content-page not-found-page" aria-labelledby="not-found-title">
      <div className="not-found-card">
        <header className="page-heading">
          <p className="eyebrow">404 · Page not found</p>
          <h1 id="not-found-title">This page couldn’t be found.</h1>
          <p className="editorial-prose">
            Return home, explore ways to work with Jen, or browse the journal.
          </p>
        </header>
        <nav className="not-found-recovery" aria-label="Page recovery">
          <Link href="/" className="button">
            Return home <span className="arrow" aria-hidden="true">↗</span>
          </Link>
          <Link href="/services" className="text-link">Explore services</Link>
          <Link href="/blog" className="text-link">Read the journal</Link>
        </nav>
      </div>
    </section>
  );
}
