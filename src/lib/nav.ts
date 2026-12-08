import { Href, router } from 'expo-router';

/**
 * A fast double tap used to open the same screen twice. Every screen change goes through
 * these helpers, which ignore a second tap while the first screen is still opening.
 */
const LOCK_MS = 700;
let lockedUntil = 0;

function claim() {
  const now = Date.now();
  if (now < lockedUntil) return false;
  lockedUntil = now + LOCK_MS;
  return true;
}

export function go(href: Href) {
  if (claim()) router.push(href);
}

export function goBack() {
  if (claim()) router.back();
}

export function goHome() {
  if (claim()) router.dismissTo('/home');
}
