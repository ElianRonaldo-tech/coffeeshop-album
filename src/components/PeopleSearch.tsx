"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { UserPic } from "./UserPic";
import { supabase } from "@/lib/supabase";
import type { Person } from "@/lib/social";

/** Chercher des amis par pseudo. */
export function PeopleSearch() {
  const { t, profile } = useApp();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Person[]>([]);
  useEffect(() => {
    const term = q.trim();
    if (!supabase || term.length < 2) { setRes([]); return; } // eslint-disable-line react-hooks/set-state-in-effect
    const h = setTimeout(() => { supabase!.rpc("search_people", { p_q: term }).then((r) => setRes((r.data as Person[]) ?? [])); }, 250);
    return () => clearTimeout(h);
  }, [q]);
  return (
    <div className="flex flex-col gap-2 px-4 pb-4">
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPeople} aria-label={t.searchPeople}
        className="min-h-12 rounded-full border border-line-2 bg-panel px-4 text-ink placeholder:text-dim focus:border-leaf focus:outline-none" />
      <ul className="overflow-y-auto">
        {res.filter((p) => p.pseudo !== profile?.pseudo).map((p) => (
          <li key={p.pseudo}>
            <Link href={`/u?p=${encodeURIComponent(p.pseudo)}`} className="flex items-center gap-3 border-b border-line py-2.5">
              <UserPic photo={p.photo} avatar={p.avatar} size={44} name={p.pseudo} />
              <span className="flex-1 font-semibold">{p.pseudo}</span>
              {p.is_private && <span className="text-xs text-mute">🔒</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
