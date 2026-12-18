type Filtres = Record<string, string | string[] | undefined>;
export const simple = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');
export function dateValide(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '2000-01-01' || v > '2100-12-31') return;
  const d = new Date(v + 'T00:00:00Z');
  if (Number.isFinite(+d) && d.toISOString().slice(0, 10) === v) return d;
}
export function periode(f: Filtres, maintenant = new Date()) {
  const mode = simple(f.periode) || 'jour';
  const debut = dateValide(simple(f.debut)) ?? new Date(maintenant.toISOString().slice(0, 10));
  let fin = new Date(debut);
  if (mode === 'mois') {
    debut.setUTCDate(1);
    fin = new Date(debut);
    fin.setUTCMonth(fin.getUTCMonth() + 1);
  } else if (mode === 'an') {
    debut.setUTCMonth(0, 1);
    fin = new Date(debut);
    fin.setUTCFullYear(fin.getUTCFullYear() + 1);
  } else if (mode === 'tout') {
    debut.setTime(0);
    fin = new Date(+maintenant + 1);
  } else {
    if (mode === 'periode')
      fin = dateValide(simple(f.fin)) ?? new Date(maintenant.toISOString().slice(0, 10));
    if (fin < debut) throw Error('periode');
    fin.setUTCDate(fin.getUTCDate() + 1);
  }
  return { gte: debut, lt: fin };
}
