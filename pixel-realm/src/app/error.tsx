'use client';
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <div className="p-8"><p>Something went wrong: {error.message}</p><button className="btn mt-3" onClick={reset}>Retry</button></div>;
}
