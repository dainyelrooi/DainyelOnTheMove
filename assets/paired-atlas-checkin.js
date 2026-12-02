import { getIdTokenResult } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { doc, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import { auth } from '../js/firebase-auth.js';
import { db } from '../js/firebase.js';
import { countryFor, nextSharedVisit } from './visited-model.js?v=visits2';
import { space } from './site-environment.js';
import { verifiedAtlasSession, lookupAtlasCountry, atlasCountryAt } from './paired-atlas-host.js';

export async function startHomeCheckin({ uid, active, stop }) {
  if (!active()) return;
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!await verifiedAtlasSession({ user, uid, getToken: getIdTokenResult, active })) return;
  const allowed = () => active() && auth.currentUser === user;
  if (!allowed()) return;
  const button = document.querySelector('[data-unpair-home-atlas]');
  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => { if (stop()) button.hidden = true; });
  }
  const code = await lookupAtlasCountry({
    geolocation: navigator.geolocation,
    permissions: navigator.permissions,
    active: allowed,
    resolveCountry: async (coords, stillAllowed) => {
      await import('./world-country-paths.js');
      return stillAllowed() ? atlasCountryAt(coords, window.worldCountryPaths, countryFor) : null;
    },
    throttle: () => {
      const key = 'dotm-owner-home-atlas-attempt-v1';
      try {
        const now = Date.now();
        if (now - Number(localStorage.getItem(key)) < 10 * 60 * 1000) return false;
        localStorage.setItem(key, String(now));
        return true;
      } catch { return false; }
    }
  });
  if (!code || !allowed()) return;
  const target = doc(db, 'siteStatus', space === 'production' ? 'current' : 'staging');
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(target);
    if (!allowed()) return;
    const visit = nextSharedVisit(snapshot.exists() ? snapshot.data() : null, code, serverTimestamp());
    if (visit) transaction.set(target, visit);
  });
}
