'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useReady } from '@/components/live/use-ready';

const field = 'mt-1 block w-full rounded-lg border border-[#7488a5] bg-white px-4 py-3 text-base';

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = useReady();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), password: form.get('password') }),
      });
      if (response.ok) {
        router.replace('/admin');
        router.refresh();
        return;
      }
      const body = await response.json().catch(() => null);
      setError(body?.message ?? '로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    } catch {
      setError('인터넷 연결을 확인하고 다시 시도해 주세요.');
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="block font-semibold">
        이름
        <input name="name" autoComplete="username" required maxLength={50} className={field} />
      </label>
      <label className="block font-semibold">
        비밀번호
        <input name="password" type="password" autoComplete="current-password" required maxLength={200} className={field} />
      </label>
      <p role="alert" className="min-h-7 text-stop">
        {error}
      </p>
      <button disabled={busy || !ready} className="w-full rounded-lg bg-pad px-5 py-3 text-lg font-bold text-white hover:bg-pad-deep disabled:opacity-60">
        {busy ? '로그인하는 중' : '로그인'}
      </button>
    </form>
  );
}
