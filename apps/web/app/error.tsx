"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <section>
      <h1>Research data unavailable</h1>
      <p>The database could not serve this request.</p>
      <button onClick={reset}>Retry</button>
    </section>
  );
}
