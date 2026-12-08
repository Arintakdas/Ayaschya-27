'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Who can participate in Ayaschya 27?',
    a: 'All undergraduate and postgraduate students with a valid college ID card can register through the Student Portal. Both GCETTS students and external college contingents are welcome.',
  },
  {
    q: 'When will exact event venues, dates, and prize pools be announced?',
    a: 'The G.C.E.T.T.S Students\' Activity & Welfare Committee 2K26-27 will publish confirmed room allocations, match timings, and prize pools shortly. Cards automatically update from TBA as soon as the Games Wing confirms each slot.',
  },
  {
    q: 'How do team registrations and QR check-in passes work?',
    a: 'Create your account in the Student Portal, pick an event, and your pass is issued with a cryptographically signed (ML-DSA-65) QR ticket code for fast verification at the GCETTS registration desk.',
  },
  {
    q: 'How are student messages to organisers protected?',
    a: 'Messages sent from the Student Portal are encrypted in your browser using hybrid post-quantum ML-KEM-768 + X25519 + AES-256-GCM before reaching the server, and your data rights follow India\'s DPDP Act 2023.',
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#050A08]/72 backdrop-blur-md transition-colors duration-200 hover:border-[rgba(34,240,140,0.4)]"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-sans text-base font-semibold text-[#F2F7F4] sm:text-lg"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[#22F08C] transition-transform duration-200 ease-out ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="border-t border-[rgba(34,240,140,0.12)] px-6 py-4 text-base leading-relaxed text-[#98ABA2]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
