import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { STRINGS } from '@/lib/i18n';
import type { Lang, Trans } from '@/lib/i18n';

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Trans;
}

const Ctx = createContext<LangCtx>({ lang: 'en', setLang: () => {}, t: STRINGS.en });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');
  return <Ctx.Provider value={{ lang, setLang, t: STRINGS[lang] }}>{children}</Ctx.Provider>;
}

// The context hook is intentionally exported alongside its provider.
// eslint-disable-next-line react-refresh/only-export-components
export function useLang() {
  return useContext(Ctx);
}
