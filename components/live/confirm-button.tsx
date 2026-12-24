'use client';

import { useState } from 'react';

type Props = { label: string; ariaLabel?: string; question: string; yes: string; no?: string; className: string; disabled?: boolean; onConfirm: () => void };

export function ConfirmButton({ label, ariaLabel, question, yes, no = '그대로 두기', className, disabled, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" aria-label={ariaLabel} disabled={disabled} onClick={() => setAsking(true)} className={className}>{label}</button>
    );
  }
  return (
    <div role="group" aria-label={question} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl bg-white px-4 py-3 text-left text-ink">
      <p className="mr-auto">{question}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
          className="rounded-full bg-stop px-4 py-2 font-bold text-white hover:bg-ink"
        >
          {yes}
        </button>
        <button type="button" autoFocus onClick={() => setAsking(false)} className="rounded-full px-4 py-2 font-semibold ring-1 ring-edge ring-inset hover:bg-haze">{no}</button>
      </div>
    </div>
  );
}
