"use client";

import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="shared-wrap">
      <section className="panel panel-pad">
        <h1 style={{ fontSize: 21 }}>We couldn&apos;t load your workspace</h1>
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
          The dashboard could not reach the database. Check that <code>DATABASE_URL</code> is configured and that
          <code>npm run db:push</code> has created the application tables, then try again.
        </p>
        <button className="button primary" style={{ display: "inline-flex", marginTop: 8 }} onClick={() => reset()}>
          Try again
        </button>
      </section>
    </main>
  );
}
