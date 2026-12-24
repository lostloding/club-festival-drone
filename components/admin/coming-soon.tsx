import { pageTitle, panel } from '@/components/ui';

export function ComingSoon({ title, stage, children }: { title: string; stage: number; children: string }) {
  return (
    <div className="mx-auto max-w-5xl pt-4">
      <h1 className={pageTitle}>{title}</h1>
      <div className={`mt-4 ${panel}`}>
        <p>{children}</p>
        <p className="mt-1 font-bold">{stage}단계에서 만들어요.</p>
      </div>
    </div>
  );
}
