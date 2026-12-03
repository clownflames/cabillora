"use client";

import { useEffect } from "react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="shared-wrap">
      <section className="panel panel-pad">
        <h1 style={{ fontSize: 21 }}>Something went wrong</h1>
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
          We couldn&apos;t finish that request. If this keeps happening, confirm the database connection and that{" "}
          <code>npm run db:push</code> has been run, then try again.
        </p>
        <button className="button primary" style={{ display: "inline-flex", marginTop: 8 }} onClick={() => reset()}>
          Try again
        </button>
      </section>
    </main>
  );
}
