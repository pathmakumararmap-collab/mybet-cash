import { useCallback } from 'react';

import { ApiError } from '@/api';
import { useSettings } from '@/store/settings';

import { StringKey, strings } from './strings';

export type T = (key: StringKey, vars?: Record<string, string | number>) => string;

export function translate(lang: 'en' | 'si', key: StringKey, vars?: Record<string, string | number>) {
  let s = strings[lang][key] ?? strings.en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function useT(): T {
  const lang = useSettings((s) => s.language);
  return useCallback((key, vars) => translate(lang, key, vars), [lang]);
}

/** Turns an API error into a message the agent can act on. */
export function errorMessage(t: T, e: unknown) {
  if (!(e instanceof ApiError)) return t('err_unknown');
  switch (e.code) {
    case 'INVALID_CREDENTIALS':
      return t('err_credentials');
    case 'UNAUTHENTICATED':
      return t('err_session');
    case 'PLAYER_NOT_FOUND':
      return t('err_player_not_found');
    case 'PLAYER_BLOCKED':
      return t('err_player_blocked');
    case 'INSUFFICIENT_BALANCE':
      return t('err_balance');
    case 'DAILY_LIMIT':
      return t('err_limit');
    case 'PLAYER_PLAYED':
      return t('err_player_played');
    case 'CANCEL_EXPIRED':
      return t('err_cancel_expired');
    case 'NOT_CANCELLABLE':
      return t('err_not_cancellable');
    case 'WRONG_PIN':
      return t('wrong_pin');
    case 'CODE_INVALID':
      return t('err_code');
    case 'NOT_MASTER':
      return t('err_not_master');
    case 'NETWORK':
      return t('err_network');
    default:
      return e.message && e.message !== e.code ? e.message : t('err_unknown');
  }
}
