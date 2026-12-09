import { makeT } from './i18n.js';

export function formatDuration(minutes, lang = 'tr') {
  if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) return '';
  const t = makeT(lang);
  const min = t('dur.min');
  const hour = t('dur.hour');
  const total = Math.max(0, Math.round(Number(minutes)));
  if (total < 60) return `${total}${min}`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h}${hour} ${m}${min}` : `${h}${hour}`;
}

export default formatDuration;
