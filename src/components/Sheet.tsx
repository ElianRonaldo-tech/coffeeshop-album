"use client";
/** Panneau qui monte du bas de l'écran (commentaires, recherche d'amis…). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="sheet-up mx-auto flex max-h-[85dvh] w-full max-w-xl flex-col rounded-t-3xl bg-night pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <span className="mx-auto h-1 w-10 rounded-full bg-line-2" aria-hidden="true" />
        </div>
        <div className="flex items-center justify-between px-4 pb-2">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="✕" className="grid h-10 w-10 place-items-center rounded-full text-mute">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
