import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/login-form';
import { Drone } from '@/components/scene/cutouts';
import { getAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: '관리자 로그인' };

export default async function LoginPage() {
  const admin = await getAdmin();
  if (admin && !admin.preview) redirect('/admin');
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block" aria-hidden="true">
        <img src="/art/day.webp" alt="" className="absolute inset-0 size-full object-cover object-bottom" />
        <Drone className="hover-drone absolute top-[18%] left-[34%] w-64" />
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-5xl">관리자 로그인</h1>
          <p className="mt-2 text-muted">운영진이 함께 쓰는 이름과 비밀번호를 입력해 주세요.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
