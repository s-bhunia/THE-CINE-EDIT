export function SceneTitle({ title, note }: { title: string; note: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink via-ink/70 to-transparent px-6 pb-24 pt-28 md:px-10 md:pb-16">
      <h2 className="gilt max-w-[14ch] text-4xl leading-[1.05] tracking-tight md:text-6xl">
        {title}
      </h2>
      <p className="metadata mt-2 text-xs text-bone-dim md:text-sm">{note}</p>
    </div>
  );
}
