"use client";

export default function ErrorBoundary({ retry }: { retry: () => void }) {
  return <main className="wrap inner" id="main" tabIndex={-1}>
    <h1>Something went wrong<span>.</span></h1>
    <button className="button primary" onClick={retry}>Try again</button>
  </main>;
}
