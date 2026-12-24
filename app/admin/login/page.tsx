import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/login-form';
import { LandingPad } from '@/components/landing-pad';
import { getAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: '관리자 로그인' };

export default async function LoginPage() {
  const admin = await getAdmin();
  if (admin && !admin.preview) redirect('/admin');
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="hidden items-center justify-center overflow-hidden bg-pad lg:flex">
        <LandingPad ahead={4} className="w-[130%] max-w-none shrink-0" />
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-extrabold">관리자 로그인</h1>
          <p className="mt-2 text-muted">운영진이 함께 쓰는 이름과 비밀번호를 입력해 주세요.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
