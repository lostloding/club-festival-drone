export function ComingSoon({ title, stage, children }: { title: string; stage: number; children: string }) {
  return (
    <>
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-4 max-w-xl">{children}</p>
      <p className="mt-2 font-semibold">{stage}단계에서 만들어요.</p>
    </>
  );
}
