// Les lignes commençant par « - » deviennent une liste à puces.
export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks: Array<{ kind: "p"; text: string } | { kind: "ul"; items: string[] }> = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("-")) {
      const item = line.replace(/^-\s*/, "");
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "ul") last.items.push(item);
      else blocks.push({ kind: "ul", items: [item] });
    } else blocks.push({ kind: "p", text: line });
  }
  return (
    <div className={className}>
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i} className="max-w-[70ch]">
            {b.text}
          </p>
        ) : (
          <ul key={i} className="max-w-[70ch] list-disc space-y-1 pl-5 marker:text-highlight">
            {b.items.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
