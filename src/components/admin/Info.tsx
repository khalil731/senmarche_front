import { CircleHelp } from 'lucide-react';
export function Info({ texte }: { texte: string }) {
  return (
    <details className="conseil">
      <summary>
        <CircleHelp size={17} aria-hidden /> Comment ça marche ?
      </summary>
      <p>{texte}</p>
    </details>
  );
}
