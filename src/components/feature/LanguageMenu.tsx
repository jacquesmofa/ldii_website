import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LANG, LANG_INFO, LANGUAGES, hrefIn } from '@/lib/lang';
import ui from '@/content/layout/ui.json';

/**
 * Language menu: the 22 languages in src/content/languages.json, each name written in its own
 * language. A choice opens the same page in that language (/fr/about, /ar/about…).
 * variant "bar": the navy bar above the header (desktop). variant "compact": next to the phone menu button.
 */
export default function LanguageMenu({ variant }: { variant: 'bar' | 'compact' }) {
  const [open, setOpen] = useState(false);
  const { pathname, search, hash } = useLocation();
  const wrap = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const compact = variant === 'compact';

  return (
    <div ref={wrap} className={compact ? '' : 'relative'}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${ui.language.choose} (${LANG_INFO.name})`}
        onClick={() => setOpen(!open)}
        className={
          compact
            ? 'h-12 px-2.5 flex items-center gap-1 rounded-lg text-ldii-navy hover:bg-gray-100 font-semibold text-sm uppercase'
            : 'inline-flex items-center gap-1.5 hover:text-white'
        }
      >
        <i className={`ri-global-line ${compact ? 'text-xl' : 'text-tech-teal-300'}`} aria-hidden="true" />
        <span>{compact ? LANG : LANG_INFO.name}</span>
        {!compact && <i className={`ri-arrow-down-s-line transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />}
      </button>

      <div
        id={panelId}
        hidden={!open}
        className={
          compact
            ? 'absolute inset-x-0 top-full z-50 max-h-[calc(100vh-72px)] overflow-y-auto bg-white border-t-[3px] border-t-tech-teal-600 shadow-xl'
            : 'absolute end-0 top-full mt-2 z-[60] w-[min(92vw,560px)] bg-white text-gray-800 border border-gray-100 border-t-[3px] border-t-tech-teal-600 shadow-xl'
        }
      >
        <p className="px-5 pt-4 pb-2 text-xs font-semibold uppercase tracking-widest text-tech-teal-800">{ui.language.choose}</p>
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-px px-3 pb-3">
          {LANGUAGES.map((l) => {
            const current = l.code === LANG;
            return (
              <li key={l.code}>
                <a
                  href={hrefIn(l.code, pathname, search, hash)}
                  hrefLang={l.htmlLang}
                  lang={l.htmlLang}
                  dir={l.dir}
                  aria-current={current ? 'true' : undefined}
                  className={`flex items-start justify-between gap-2 rounded-[3px] px-3 py-2.5 ${current ? 'bg-ldii-mist' : 'hover:bg-ldii-mist'}`}
                >
                  <span className="min-w-0">
                    <span className={`block text-[15px] leading-tight ${current ? 'font-semibold text-tech-teal-800' : 'font-medium text-ldii-navy'}`}>{l.name}</span>
                    <span className="block text-xs text-gray-600 mt-0.5" lang="en" dir="ltr">{l.english}</span>
                  </span>
                  {current && <i className="ri-check-line text-tech-teal-800 mt-0.5" aria-hidden="true" />}
                </a>
              </li>
            );
          })}
        </ul>
        {LANG !== 'en' && <p className="px-5 pb-4 text-xs text-gray-600 leading-relaxed">{ui.language.note}</p>}
      </div>
    </div>
  );
}
