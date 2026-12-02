// This preference gates device access. It is not an authentication credential.
export const pairingKey = 'dotm-owner-home-atlas-v1';
export function pairedOwner() {
  try { return localStorage.getItem(pairingKey) || ''; } catch { return ''; }
}
export function pairOwner(uid) {
  if (!uid) return false;
  try { localStorage.setItem(pairingKey, uid); return pairedOwner() === uid; }
  catch { return false; }
}
export function unpairOwner() {
  try { localStorage.removeItem(pairingKey); return !pairedOwner(); }
  catch { return false; }
}
