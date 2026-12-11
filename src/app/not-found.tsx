import Image from "next/image";
import Link from "next/link";
export { notFoundMetadata as metadata } from "@/lib/defaultMetadata";

export default function NotFound() {
  return (
    <section className="wrap content-page not-found-page" aria-labelledby="not-found-title">
      <div className="not-found-card">
        <div className="not-found-copy">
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
        <Image
          className="not-found-illustration"
          src="/brand/chickzen-strategy-notebook.svg"
          alt="An open strategy notebook, connected idea cards and a pencil, ready to map the next step."
          width={600}
          height={460}
          unoptimized
        />
      </div>
    </section>
  );
}
