import test from 'node:test';
import assert from 'node:assert/strict';
import { startLandingAnalytics as start } from './src/landingAnalytics.ts';

test('only the production root sends a sanitized view', async () => {
  const origin = 'https://vibes.axvrma.com';
  const id = 'G-' + '0'.repeat(10); // offline fixture
  const scripts = [];
  const location = { origin, pathname: '/' };
  globalThis.window = { location };
  globalThis.document = {
    title: 'Home',
    referrer: 'https://example.org/path?private',
    head: { appendChild: s => scripts.push(s) },
    createElement: () => ({}),
    getElementById: key => scripts.find(s => s.id === key),
  };
  start();
  start('invalid');
  for (const host of ['http://localhost', origin + '.preview.netlify.app', origin + ':8080']) {
    location.origin = host;
    start(id);
  }
  location.origin = origin;
  location.pathname = '/docs';
  start(id);
  assert.equal(scripts.length, 0);
  location.pathname = '/';
  start(id);
  start(id);
  assert.equal(scripts.length, 1);
  const calls = () => window.dataLayer.map(args => Array.from(args));
  const views = () => calls().filter(c => c[1] === 'page_view');
  assert.equal(views().length, 1);
  assert.equal(views()[0][2].page_location, origin + '/');
  assert.equal(views()[0][2].page_referrer, 'https://example.org');
  assert.equal(views()[0][2].send_to, id);
  assert.deepEqual(calls().filter(c => c[0] === 'config'), [['config', id, { send_page_view: false }]]);
});
