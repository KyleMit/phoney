export function MatchText({ text, query }: { text: string; query: string }) {
  const needle = query.trim().toLowerCase();
  if (!needle) return text;
  const match = text.toLowerCase().indexOf(needle);
  if (match < 0) return text;
  const end = match + needle.length;
  return (
    <>
      {text.slice(0, match)}
      <strong>{text.slice(match, end)}</strong>
      {text.slice(end)}
    </>
  );
}
