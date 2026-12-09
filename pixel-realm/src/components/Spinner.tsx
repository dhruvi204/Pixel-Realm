export default function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 p-6 text-white/70">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-brand" /> {label}
    </div>
  );
}
