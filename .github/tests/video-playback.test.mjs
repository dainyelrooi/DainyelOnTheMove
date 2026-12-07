import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const markup = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const pages = readdirSync(new URL('../../', import.meta.url)).filter(file => file.endsWith('.html'));

const videoMarkup = html => html.match(/<video\b[^>]*>[\s\S]*?<\/video>/gi) || [];

test('only the homepage and Philippines masthead opt into background autoplay', () => {
  const heroes = pages.flatMap(page => videoMarkup(markup(page))
    .filter(video => /\bdata-hero-video\b/.test(video))
    .map(video => [page, video.match(/\bdata-src="([^"]+)"/)?.[1]]));
  assert.deepEqual(heroes, [
    ['index.html', 'assets/hero-road-title-free.mp4'],
    ['philippines.html', 'assets/philippines-2025-el-nido-background-1080.mp4'],
  ]);
});

test('every other public HTML video has controls and defers its source', () => {
  for (const page of pages.filter(file => file !== 'admin.html')) {
    for (const video of videoMarkup(markup(page))) {
      const opening = video.slice(0, video.indexOf('>') + 1);
      assert.doesNotMatch(opening, /\sautoplay(?:\s|=|>)/, page);
      assert.doesNotMatch(video, /<video[^>]*\ssrc=|<source[^>]*\ssrc=/, page);
      assert.doesNotMatch(opening, /\bdata-film-preview\b/, page);
      if (!/\bdata-hero-video\b/.test(opening)) {
        assert.match(opening, /\scontrols(?:\s|=|>)/, page);
        assert.match(opening, /\bpreload="none"/, page);
      }
    }
  }
});

test('the site does not observe click-to-play videos for video preloading', () => {
  const driver = markup('assets/video-autoplay.js');
  assert.match(driver, /if \(!state\.auto && !deliberate\) return/);
  assert.match(driver, /if \(state\.auto\) hydrate\(target, state\); else hydratePoster\(target\)/);
  assert.doesNotMatch(markup('assets/home-experience.js'), /data-film-preview/);
});
