'use client';

import { useId, useState, type ReactNode } from 'react';
import { numberRules, type NumberRule } from '@/lib/queue/rules';

export function Group({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4 rounded-xl bg-white px-5 pt-4 pb-2">
      <h2 className="font-display text-3xl">{title}</h2>
      <div className="mt-1 divide-y divide-line">{children}</div>
    </section>
  );
}

const row = 'grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[1fr_auto]';

type NumberProps = { rule: NumberRule; value: number; unit: string; hint?: string; label?: string; onChange: (value: number) => void };

export function NumberField({ rule, value, unit, hint, label, onChange }: NumberProps) {
  const { label: name, min, max, unit: size } = numberRules[rule];
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div className={row}>
      <div>
        <label htmlFor={id} className="font-semibold">{label ?? name}</label>
        {hint && <p id={`${id}hint`} className="text-[0.95rem] text-muted">{hint}</p>}
      </div>
      <p className="flex items-center gap-2">
        <input
          id={id} type="number" inputMode="numeric" min={min} max={max} step={1} required aria-describedby={hint && `${id}hint`}
          value={typed ?? value / size}
          onChange={({ target }) => {
            setTyped(target.value);
            onChange(target.value === '' ? NaN : Number(target.value) * size);
          }}
          onBlur={() => Number.isFinite(value) && setTyped(null)}
          className="w-24 rounded-t-md border-b-2 border-ink bg-haze px-3 py-2 text-right text-lg font-semibold tabular-nums focus:border-pad"
        />
        <span className="w-8">{unit}</span>
      </p>
    </div>
  );
}

type ChoiceProps<T extends string> = { label: string; hint?: string; value: T; options: Record<T, string>; onChange: (value: T) => void; disabled?: boolean };

export function Choice<T extends string>({ label, hint, value, options, onChange, disabled }: ChoiceProps<T>) {
  const id = useId();
  return (
    <fieldset className="py-4" disabled={disabled} aria-describedby={hint && id}>
      <legend className="contents font-semibold">{label}</legend>
      <div className="grid items-center gap-x-6 gap-y-2 sm:grid-cols-[1fr_auto]">
        <p id={id} className="text-[0.95rem] text-muted">{hint}</p>
        <div className="flex flex-wrap gap-1.5">
          {(Object.entries(options) as [T, string][]).map(([key, text]) => (
            <label key={key} className="cursor-pointer rounded-lg border border-edge px-3.5 py-2 font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-pad">
              <input type="radio" name={id} value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
