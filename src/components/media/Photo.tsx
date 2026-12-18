'use client';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';
export function Photo({ url, alt }: { url: string; alt: string }) {
  const [erreur, setErreur] = useState('');
  if (!url || url === erreur)
    return (
      <span className="photoVide">
        <ImageOff size={20} />
        Photo indisponible
      </span>
    );
  return (
    // Les photos viennent de /api/media, déjà réduites dans le navigateur.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="photoFiche"
      src={url.startsWith('https://') || url.startsWith('/') ? url : '/' + url}
      alt={alt}
      onError={() => setErreur(url)}
    />
  );
}
