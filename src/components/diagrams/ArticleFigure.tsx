export default function ArticleFigure({
  kicker,
  caption,
  markup,
}: {
  kicker: string;
  caption: string;
  markup: string;
}) {
  return (
    <figure className="article-diagram not-prose my-10 rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/60">
      <div className="mb-4 border-b border-neutral-200 pb-3 dark:border-neutral-800">
        <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-neutral-500 uppercase dark:text-neutral-400">
          {kicker}
        </span>
      </div>
      <div className="mx-auto w-full max-w-md" dangerouslySetInnerHTML={{ __html: markup }} />
      <figcaption className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
        {caption}
      </figcaption>
    </figure>
  );
}
