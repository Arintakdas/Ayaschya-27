import React from 'react';
import { GameIcon } from '@/components/artwork/GameIcon';

export interface DoomsdayGameItem {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  iconKey: string;
}

interface LoginShellProps {
  games: DoomsdayGameItem[];
  portalLabel: string;
  vaultStyled?: boolean;
  children: React.ReactNode;
}

export function LoginShell({
  games,
  portalLabel,
  vaultStyled = false,
  children,
}: LoginShellProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Panel: Doomsday Games */}
        <section
          aria-label="Doomsday Games"
          className="rounded-xl border border-border bg-card p-6 lg:col-span-6"
        >
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-glow">
                {'//'} ACTIVE ROSTER
              </p>
              <h2 className="font-sans text-2xl font-bold text-ink">
                Doomsday Games
              </h2>
            </div>
            <span className="rounded border border-glow/40 bg-bg px-2.5 py-1 font-mono text-xs text-glow">
              {games.length} ARENAS
            </span>
          </div>

          <ul className="grid max-h-[540px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {games.map((g) => (
              <li
                key={g.id}
                className="flex items-start gap-3 rounded-lg border border-border bg-bg/70 p-3"
              >
                <div className="shrink-0 rounded border border-glow/30 bg-card p-2 text-glow">
                  <GameIcon iconKey={g.iconKey} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-sans text-sm font-bold text-ink">
                    {g.name}
                  </p>
                  <p className="line-clamp-2 text-[11px] leading-snug text-muted">
                    {g.tagline}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Right Panel: Portal Login Form */}
        <section
          className={`rounded-xl border p-6 sm:p-8 lg:col-span-6 ${
            vaultStyled
              ? 'border-glow bg-[#06140e] shadow-[0_0_40px_rgba(57,255,136,0.18)]'
              : 'border-border bg-card'
          }`}
        >
          <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-glow">
            {'//'} {portalLabel}
          </p>
          {children}
        </section>
      </div>
    </div>
  );
}
