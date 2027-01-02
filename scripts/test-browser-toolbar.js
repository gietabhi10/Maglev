const assert = require('node:assert/strict');
const { defaultBrowserPrefs, normalizeBrowserPrefs } = require('../utils/prefs/browser.ts');
const defaults = defaultBrowserPrefs();
assert.equal(defaults.toolbarPosition, 'top');
assert.equal(defaults.toolbarShortcut, 'newTab');
assert.equal(normalizeBrowserPrefs({ toolbarPosition: 'bottom', toolbarShortcut: 'found' }).toolbarShortcut, 'found');
assert.equal(normalizeBrowserPrefs({ toolbarPosition: 'bad', toolbarShortcut: 'bad' }).toolbarPosition, 'top');
assert.equal(normalizeBrowserPrefs({ toolbarPosition: 'bad', toolbarShortcut: 'bad' }).toolbarShortcut, 'newTab');
assert.equal(defaults.linkBehaviour, 'current', 'existing installs keep links in the current tab');
for (const linkBehaviour of ['current', 'new', 'ask']) {
  const saved = normalizeBrowserPrefs(JSON.parse(JSON.stringify({ ...defaults, linkBehaviour, toolbarShortcut: 'found' })));
  assert.equal(saved.linkBehaviour, linkBehaviour, `${linkBehaviour} survives saved prefs`);
  assert.equal(saved.toolbarShortcut, 'found', 'link preference leaves other browser settings alone');
}
assert.equal(normalizeBrowserPrefs({}).linkBehaviour, 'current');
assert.equal(normalizeBrowserPrefs({ linkBehaviour: 'unexpected' }).linkBehaviour, 'current');
