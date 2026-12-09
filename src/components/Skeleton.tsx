/** Blocs gris animés pendant le chargement (comme les apps natives), à la place de « … ». */
export function PostSkeleton() {
  return (
    <div className="animate-pulse border-b border-line pb-3" aria-hidden="true">
      <div className="flex items-center gap-2.5 px-4 py-2.5"><span className="h-9 w-9 rounded-full bg-ink/10" /><span className="flex flex-col gap-1.5"><span className="h-3 w-28 rounded bg-ink/10" /><span className="h-2.5 w-20 rounded bg-ink/10" /></span></div>
      <div className="aspect-square w-full bg-ink/10" />
      <div className="flex flex-col gap-2 px-4 pt-3"><span className="h-3 w-24 rounded bg-ink/10" /><span className="h-3 w-48 rounded bg-ink/10" /></div>
    </div>
  );
}
export function RowSkeleton({ n = 6 }: { n?: number }) {
  return (
    <ul className="animate-pulse" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-2.5"><span className="h-12 w-12 rounded-full bg-ink/10" /><span className="flex flex-1 flex-col gap-1.5"><span className="h-3 w-32 rounded bg-ink/10" /><span className="h-2.5 w-48 rounded bg-ink/10" /></span></li>
      ))}
    </ul>
  );
}
