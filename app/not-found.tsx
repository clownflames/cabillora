import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shared-wrap">
      <section className="panel panel-pad">
        <div className="eyebrow">404</div>
        <h1 style={{ fontSize: 24 }}>We couldn&apos;t find that page</h1>
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
          The link may be broken or the page may have moved.
        </p>
        <Link className="button primary" style={{ display: "inline-flex", marginTop: 8 }} href="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
