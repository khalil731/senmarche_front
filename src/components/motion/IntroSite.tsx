import { getTranslations } from 'next-intl/server';

import { LogoSenMarche } from '@/components/layout/LogoSenMarche';
import { site } from '@/config/site';

/**
 * Script lu avant le premier affichage : décide si l'intro joue.
 *
 * Elle ne joue qu'une fois par session d'onglet, jamais si l'appareil demande
 * moins de mouvement ou économise ses données. Un clic (ou une touche) la
 * coupe. Après 3,4 s, `data-intro="fini"` la retire pour de bon. Écrit en ES5
 * et sans dépendance : il s'exécute pendant l'analyse du HTML, avant React.
 */
const SCRIPT = `(function(){try{var r=document.documentElement,k='sm-intro',c=navigator.connection;if(matchMedia('(prefers-reduced-motion: reduce)').matches||(c&&c.saveData)||sessionStorage.getItem(k)){r.dataset.intro='vu';return}sessionStorage.setItem(k,'1');r.dataset.intro='joue';var o=document.getElementById('intro-site');var t=setTimeout(f,3400);function f(){clearTimeout(t);r.dataset.intro='fini';removeEventListener('keydown',f)}if(o)o.addEventListener('click',f);addEventListener('keydown',f)}catch(e){}})();`;

/**
 * Intro du site (19 déc. 2026) : le logo apparaît, « Sen Marché » s'écrit
 * lettre par lettre, la promesse monte, puis le rideau se lève sur la page.
 *
 * Tout est en CSS (`styles/revelation.css`), rien ne dépend de l'hydratation :
 * l'intro joue même sur un téléphone lent, et le contenu de la page est déjà
 * là, derrière, lisible par les lecteurs d'écran (le rideau est `aria-hidden`).
 */
export async function IntroSite() {
  const t = await getTranslations('metadata');
  const lettres = [...site.nom];

  return (
    <>
      <div id="intro-site" className="intro-site" aria-hidden="true">
        <span className="intro-halo" />
        <div className="intro-contenu">
          <span className="intro-logo">
            <LogoSenMarche className="size-[62%]" />
          </span>
          <p className="intro-nom">
            {lettres.map((lettre, rang) => (
              <span
                key={`${rang}-${lettre}`}
                className="intro-lettre"
                style={{ '--rang': rang } as React.CSSProperties}
              >
                {lettre}
              </span>
            ))}
          </p>
          <p className="intro-promesse">{t('promesse')}</p>
          <span className="intro-ligne" />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  );
}
