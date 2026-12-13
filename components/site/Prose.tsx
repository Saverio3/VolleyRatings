export function PageHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <header className="mx-auto mb-10 max-w-3xl text-center">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      {lead && <p className="mt-4 text-lg text-muted">{lead}</p>}
    </header>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="prose-vr mx-auto max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted [&_a]:text-volt [&_a]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-fg [&_strong]:text-fg">
      {children}
    </div>
  );
}
