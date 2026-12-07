import { ChurchShareConfig } from '../types/christmas';

export function buildChurchShareUrl(originAndPath: string, config: ChurchShareConfig): string {
  const cleanBase = originAndPath.split('?')[0].split('#')[0];
  const params = new URLSearchParams();
  params.set('church', config.churchName.trim() || 'Christmas Sanctuary');
  if (config.greeting.trim()) {
    params.set('greeting', config.greeting.trim());
  }
  params.set('lang', config.language);
  if (config.christmasEveVigil) {
    params.set('eve', '1');
  }
  if (config.preDecorated) {
    params.set('demo', '1');
  }
  return `${cleanBase}?${params.toString()}`;
}

export function parseChurchShareFromSearch(search: string): ChurchShareConfig | null {
  const params = new URLSearchParams(search);
  const churchName = params.get('church')?.trim();
  if (!churchName) return null;

  const rawLang = params.get('lang');
  const language: ChurchShareConfig['language'] =
    rawLang === 'te' || rawLang === 'en' || rawLang === 'bilingual' ? rawLang : 'bilingual';

  return {
    churchName: churchName.slice(0, 64),
    greeting: (params.get('greeting')?.trim() || 'Unto us a Child is born · Luke 2:11').slice(0, 110),
    language,
    christmasEveVigil: params.get('eve') !== '0',
    preDecorated: params.get('demo') !== '0',
  };
}

export function parseChurchSlugFromSearch(search: string): string | null {
  const slug = new URLSearchParams(search).get('c')?.trim() ?? '';
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return null;
  return slug.toLowerCase();
}
