'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Trophy, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { GameIcon } from '@/components/artwork/GameIcon';
import type { EventCategory } from '@/data/events';

export interface HomepageEventItem {
  slug: string;
  name: string;
  category: EventCategory;
  teamSize: string;
  prize: string;
  summary: string;
  image: string | null;
  iconKey: string;
  date: string;
  venue: string;
  registrationsCount: number;
}

const TABS: Array<'All' | EventCategory> = ['All', 'Technical', 'Gaming', 'Creative'];

export function EventsFilterGrid({ events }: { events: HomepageEventItem[] }) {
  const [activeTab, setActiveTab] = useState<'All' | EventCategory>('All');

  const filtered =
    activeTab === 'All' ? events : events.filter((e) => e.category === activeTab);

  return (
    <div>
      {/* Filter Tabs */}
      <div
        className="mb-8 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter events by category"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab;
          const count =
            tab === 'All'
              ? events.length
              : events.filter((e) => e.category === tab).length;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-all duration-150 ease-out ${
                active
                  ? 'border-[#22F08C] bg-[#22F08C] font-bold text-[#050A08]'
                  : 'border-[rgba(34,240,140,0.2)] bg-[#050A08]/60 text-[#C2D4CA] hover:border-[#22F08C] hover:text-[#22F08C]'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {/* 3-Column Event Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ev) => (
          <Card key={ev.slug} brackets className="group flex flex-col overflow-hidden">
            <div className="relative aspect-[3/2] w-full overflow-hidden bg-[#050A08]">
              {ev.image ? (
                <img
                  src={ev.image}
                  alt={ev.name}
                  width={600}
                  height={400}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#22F08C]">
                  <GameIcon iconKey={ev.iconKey} className="h-14 w-14" />
                </div>
              )}
              <span className="absolute left-3 top-3 rounded border border-[rgba(34,240,140,0.28)] bg-[#050A08]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#22F08C] backdrop-blur-sm">
                {ev.category}
              </span>
              <span className="absolute right-3 top-3 rounded bg-[#050A08]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C2D4CA] backdrop-blur-sm">
                {ev.date}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h3 className="font-sans text-xl font-bold text-[#F2F7F4] transition-colors duration-150 group-hover:text-[#22F08C]">
                  <Link href={`/events/${ev.slug}`} target="_blank" rel="noopener noreferrer">
                    {ev.name}
                  </Link>
                </h3>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#98ABA2]">
                  {ev.summary}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[rgba(34,240,140,0.12)] pt-4 font-mono text-[11px]">
                  <div className="flex items-center gap-1.5 text-[#C2D4CA]">
                    <Users className="h-3.5 w-3.5 text-[#22F08C]" aria-hidden="true" />
                    <span>{ev.teamSize}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#C2D4CA]">
                    <Trophy className="h-3.5 w-3.5 text-[#22F08C]" aria-hidden="true" />
                    <span>Prize: {ev.prize}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <Link
                  href={`/student?register=${ev.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#22F08C] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#050A08] transition-colors duration-150 hover:bg-[#38f59a]"
                >
                  Register <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`/events/${ev.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#98ABA2] transition-colors hover:text-[#22F08C]"
                >
                  Rules &amp; Details
                </Link>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
