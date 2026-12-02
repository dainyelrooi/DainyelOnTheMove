import { pairedOwner, unpairOwner } from './paired-atlas-preference.js';
import { space } from './site-environment.js';

// Normal visitors never load this feature's Firebase Auth or GPS code.
const uid = pairedOwner();
if (uid && space !== 'unsupported' && window.top === window.self) {
  const start = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', start);
    import('./paired-atlas-checkin.js').then(module => module.startHomeCheckin({
      uid,
      active: () => pairedOwner() === uid && document.visibilityState === 'visible',
      stop: unpairOwner
    })).catch(() => {});
  };
  if (document.visibilityState === 'visible') start();
  else document.addEventListener('visibilitychange', start);
}
