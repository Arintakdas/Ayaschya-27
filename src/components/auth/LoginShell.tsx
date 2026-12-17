import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { GameIcon } from '@/components/artwork/GameIcon';
import { Card } from '@/components/ui/Card';

export interface DoomsdayGameItem {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  iconKey: string;
}

interface LoginShellProps {
  games?: DoomsdayGameItem[];
  showGames?: boolean;
  portalLabel: string;
  vaultStyled?: boolean;
  children: React.ReactNode;
}

export function LoginShell({
  games = [],
  showGames = false,
  portalLabel,
  vaultStyled = false,
  children,
}: LoginShellProps) {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
      <div className={showGames ? 'mb-6' : 'mx-auto mb-6 max-w-lg'}>
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#22F08C] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Home
        </Link>
      </div>
      <div className={showGames ? 'grid items-start gap-8 lg:grid-cols-12' : 'mx-auto max-w-lg'}>
        {/* Left Panel: Doomsday Games (Glass View) */}
        {showGames && (
          <section aria-label="Doomsday Games" className="lg:col-span-6">
            <Card
              brackets
              className="bg-[#050A08]/60 p-6 backdrop-blur-xl sm:p-7"
            >
              <div className="mb-5 flex items-center justify-between border-b border-[rgba(34,240,140,0.16)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#22F08C]">
                    {'//'} ACTIVE ROSTER
                  </p>
                  <h2 className="mt-1 font-sans text-2xl font-bold tracking-tight text-[#F2F7F4]">
                    Doomsday Games
                  </h2>
                </div>
                <span className="rounded-full border border-[rgba(34,240,140,0.28)] bg-[#050A08]/70 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#22F08C]">
                  {games.length} ARENAS
                </span>
              </div>

              <ul className="grid max-h-[540px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {games.map((g) => (
                  <li
                    key={g.id}
                    className="flex items-start gap-3 rounded-xl border border-[rgba(34,240,140,0.14)] bg-[#050A08]/55 p-3 backdrop-blur-md transition-colors duration-150 hover:border-[rgba(34,240,140,0.38)]"
                  >
                    <div className="shrink-0 rounded-lg border border-[rgba(34,240,140,0.24)] bg-[#050A08]/80 p-2 text-[#22F08C]">
                      <GameIcon iconKey={g.iconKey} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-sans text-sm font-semibold text-[#F2F7F4]">
                        {g.name}
                      </p>
                      <p className="line-clamp-2 text-[11px] leading-snug text-[#98ABA2]">
                        {g.tagline}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        )}

        {/* Right Panel: Glass Portal Login Card */}
        <section className={showGames ? 'lg:col-span-6' : 'w-full'}>
          <Card
            brackets
            className={`p-6 backdrop-blur-xl sm:p-8 ${
              vaultStyled
                ? 'border-[rgba(34,240,140,0.42)] bg-[#050A08]/72 shadow-[0_0_36px_rgba(34,240,140,0.12)]'
                : 'bg-[#050A08]/64'
            }`}
          >
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#22F08C]">
              {'//'} {portalLabel}
            </p>
            {children}
          </Card>
        </section>
      </div>
    </div>
  );
}
