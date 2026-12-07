import {watchDestinations,getDestinationArchive} from './visited-data.js?v=visits1';
let initialized = false;
export function initHomeExperience() {
  if (initialized) return;
  initialized = true;
  const revision = new URL(import.meta.url).search;
  const mini = document.querySelector('[data-mini-atlas]');
  async function buildMiniAtlas() {
    if (!mini || mini.dataset.ready) return;
    mini.dataset.ready = 'loading';
    try {
      await Promise.all(['world-country-paths.js', 'travel-data.js'].map(file => import(new URL(file + revision, import.meta.url).href)));
      let visits = await getDestinationArchive();
      const ns = 'http://www.w3.org/2000/svg';
      const svg = mini.querySelector('svg');
      const layer = mini.querySelector('[data-mini-countries]');
      const select = mini.querySelector('select');
      const name = mini.querySelector('[data-mini-name]');
      const detail = mini.querySelector('[data-mini-detail]');
      const story = mini.querySelector('[data-mini-story]');
      const paths = [];
      let rendered='';
      function choose(place) {
        select.value = place.name;
        name.textContent = place.name;
        detail.textContent = (place.memory ? place.memory + ' ' : '') + (place.tripDetails || place.year);
        story.hidden = !place.storyHref;
        if (place.storyHref) { story.href = place.storyHref; story.textContent = place.storyLink || 'Explore this story →'; }
        paths.forEach(({node, visit}) => { if (visit) node.setAttribute('aria-pressed', String(visit.name === place.name)); });
      }
      function activate(node, place) {
        node.classList.add('mini-visited');
        node.setAttribute('tabindex', '0'); node.setAttribute('role', 'button');
        node.setAttribute('aria-label', place.name + ', previously visited'); node.setAttribute('aria-pressed', 'false');
        node.addEventListener('click', () => choose(place));
        node.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(place); } });
        paths.push({node, visit:place});
      }
      function renderDestinations(next){
      const signature=JSON.stringify(next);if(signature===rendered)return;rendered=signature;visits=next;
      const chosen=select.value;
      const byCountry=new Map(visits.filter(place=>place.mapName).map(place=>[place.mapName,place]));
      paths.length=0;layer.replaceChildren();
      while(select.options.length>1)select.remove(1);
      for (const country of window.worldCountryPaths) {
        const path = document.createElementNS(ns, 'path'); path.setAttribute('d', country.path); path.setAttribute('fill-rule', 'evenodd');
        path.classList.add('mini-country');
        const visit = byCountry.get(country.name);
        if (visit) activate(path, visit); else path.setAttribute('aria-hidden', 'true');
        layer.append(path);
      }
      for (const place of visits) {
        const option = document.createElement('option'); option.value = place.name; option.textContent = place.name; select.append(option);
        if (place.coordinates) {
          const [lon, lat] = place.coordinates;
          const dot = document.createElementNS(ns, 'circle');
          dot.setAttribute('cx', String((lon + 180) / 360 * 1000 + (place.name === 'Aruba' ? -5 : place.name === 'Curaçao' ? 5 : 0)));
          dot.setAttribute('cy', String((90 - lat) / 180 * 500)); dot.setAttribute('r', '6');
          activate(dot, place); layer.append(dot);
        }
      }
      const selected=visits.find(place=>place.name===chosen);if(selected)choose(selected);
      }
      renderDestinations(visits);watchDestinations(renderDestinations);
      select.addEventListener('change', () => { const place = visits.find(item => item.name === select.value); if (place) choose(place); });
      mini.querySelector('[data-mini-fallback]').hidden = true;
      mini.querySelector('[data-mini-interface]').hidden = false;
      svg.hidden = false;
      mini.dataset.ready = 'true';
    } catch (_) { mini.dataset.ready = ''; }
  }
  if (mini && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); buildMiniAtlas(); } }, {rootMargin:'200px'});
    observer.observe(mini);
  } else buildMiniAtlas();
}
