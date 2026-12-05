import { LANGS, setLang, useLang } from '@/i18n';
import type { Lang } from '@/i18n';

/** The language switch (EN / RU / 中文): a dropdown in the top bar and in the welcome window, so the first screen can already be read in the right language. */
export function LangToggle() {
  const lang = useLang();
  return (
    <select className="lang" aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
      {LANGS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
