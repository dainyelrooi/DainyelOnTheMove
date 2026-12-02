const ownerEmail = 'dainyelr@gmail.com';

export async function verifiedAtlasSession({ user, uid, getToken, active }) {
  if (!active() || !user || user.uid !== uid || user.email !== ownerEmail || !user.emailVerified) return false;
  try {
    const token = await getToken(user);
    return active() && token.claims?.firebase?.sign_in_second_factor === 'totp';
  } catch { return false; }
}

const pathCache = new WeakMap();
function ringsFor(country) {
  if (!pathCache.has(country)) {
    const rings = [];
    for (const piece of country.path.split('M').slice(1)) {
      const numbers = piece.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
      if (numbers.length < 6 || numbers.length % 2) continue;
      const ring = [];
      for (let i=0;i<numbers.length;i+=2) ring.push([numbers[i],numbers[i+1]]);
      rings.push({ring,minX:Math.min(...ring.map(p=>p[0])),maxX:Math.max(...ring.map(p=>p[0])),
        minY:Math.min(...ring.map(p=>p[1])),maxY:Math.max(...ring.map(p=>p[1]))});
    }
    pathCache.set(country,rings);
  }
  return pathCache.get(country);
}
function segmentDistanceSquared(x,y,ax,ay,bx,by) {
  const dx=bx-ax,dy=by-ay, sq=dx*dx+dy*dy;
  const t=sq?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/sq)):0;
  return (x-ax-t*dx)**2+(y-ay-t*dy)**2;
}

// Resolve against the site's existing map entirely on the phone. Since these
// outlines are simplified, uncertain borders or tiny islands never auto-add.
export function atlasCountryAt({latitude,longitude,accuracy}, outlines, countryFor) {
  if (![latitude,longitude,accuracy].every(Number.isFinite) || accuracy < 0 || accuracy > 1500 ||
      Math.abs(latitude) > 85 || Math.abs(longitude) > 180) return null;
  const x=(longitude+180)*1000/360, y=(90-latitude)*500/180;
  const edge=0.18 + (accuracy/111000/Math.cos(latitude*Math.PI/180))*1000/360;
  const possible = new Set();
  for (const outline of outlines || []) {
    let inside=false;
    for (const {ring,minX,maxX,minY,maxY} of ringsFor(outline)) {
      if (x<minX-edge || x>maxX+edge || y<minY-edge || y>maxY+edge) continue;
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [ax,ay]=ring[j], [bx,by]=ring[i];
        if (segmentDistanceSquared(x,y,ax,ay,bx,by) <= edge*edge) return null;
        if ((ay>y)!==(by>y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
      }
    }
    if (inside) {
      const code=countryFor(outline.name)?.code;
      if (!code) return null;
      possible.add(code);
    }
  }
  return possible.size===1 ? [...possible][0] : null;
}

export async function lookupAtlasCountry({ geolocation, permissions, active, resolveCountry, throttle }) {
  if (!active() || !geolocation) return null;
  if (permissions?.query) {
    try { if ((await permissions.query({name:'geolocation'})).state === 'denied') return null; }
    catch { /* Some browsers do not support querying this permission. */ }
  }
  if (!active() || !throttle()) return null;
  const position = await new Promise(resolve => geolocation.getCurrentPosition(resolve, () => resolve(null), {
    enableHighAccuracy: false, timeout: 12000, maximumAge: 300000
  }));
  if (!active() || !position?.coords) return null;
  const code = await resolveCountry(position.coords, active);
  return active() ? code : null;
}
