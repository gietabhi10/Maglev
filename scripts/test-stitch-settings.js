#!/usr/bin/env node
const assert = require('node:assert/strict');
const { screen } = require('./lib/screen');
let removed = 0;
const app = screen('components/search-providers/ProviderSheet.tsx', {
  name: 'ProviderSheet',
  props: {
    provider: { id: 'torznab:a', name: 'My indexer', custom: true, method: 'api', mirrors: ['https://example.test'], categories: ['movies'] },
    prefs: { mirrorOverride: {}, useFor: {}, adult: false }, enabled: true, position: 0, onCount: 1, testing: false,
    onClose() {}, onTest() {}, onToggle() {}, onMove() {}, onUseFor() {}, onAddress() {}, onRemove() { removed++; },
  },
  modules: {
    'react-native': { View: 'View', Text: 'Text', ScrollView: 'ScrollView', StyleSheet: { create: s => s } },
    ThemeContext: { useTheme: () => ({ colors: {} }) }, theme: { spacing: {}, radius: {}, type: { size: {} } },
    ui: { Button: 'Button', ButtonPair: 'ButtonPair', Banner: 'Banner', Sheet: 'Sheet', Chip: 'Chip', TextField: 'TextField', Toggle: 'Toggle' },
    haptics: { haptic() {} }, PixelIcon: { PixelIcon: 'PixelIcon' }, ProviderRow: { Monogram: 'Monogram' },
    meta: { CATEGORY_LABEL: { movies: 'Movies' }, formatSeconds: () => '1s', methodLine: () => 'API' },
    decisionCopy: require('../constants/decisionCopy.ts'),
    copy: { banners: { sources: { unsafe: { title: 'Unsafe' } } } }, 'settingsBCopy.ts': require('../constants/settingsBCopy.ts'),
  },
});
app.one('Button', { label: 'Remove indexer', variant: 'danger' }).onPress();
assert.equal(removed, 0, 'first tap must not delete the indexer');
assert.equal(app.one('Sheet', { visible: true }).onBack(), true);
assert.equal(removed, 0, 'back must not delete the indexer');
app.one('Button', { label: 'Remove indexer', variant: 'danger' }).onPress();
app.one('Button', { label: 'Cancel' }).onPress();
assert.equal(removed, 0, 'cancel must not delete the indexer');
app.one('Button', { label: 'Remove indexer', variant: 'danger' }).onPress();
const confirmIndexer = app.one('Button', { label: 'Remove indexer', variant: 'dangerFilled' }).onPress;
confirmIndexer();
confirmIndexer();
assert.equal(removed, 1, 'queued confirmations remove the indexer once');
app.close();
console.log('Indexer removal confirmation passed');
let keyRemovals = 0;
const assistant = screen('components/assistant/provider/ProviderSection.tsx', {
  name: 'ProviderSection', modules: {
    'react-native': { View: 'View', Text: 'Text', StyleSheet: { create: s => s } },
    'commonCopy.ts': require('../constants/commonCopy.ts'),
    ThemeContext: { useTheme: () => ({ colors: {} }) }, theme: { spacing: {}, type: { size: {} } },
    ui: { Button: 'Button', ButtonPair: 'ButtonPair', Banner: 'Banner', Sheet: 'Sheet' },
    SettingsParts: { Card: 'Card', Caption: 'Caption' }, providerMachine: { providerName: () => 'Provider' },
    assistant: { presetById: () => ({ local: false, label: 'Provider' }) }, models: { modelDisplayName: () => 'Model' },
    Field: { Field: 'Field' }, KeyField: { KeyField: 'KeyField' }, ModelField: { ModelField: 'ModelField' },
    OpenRouterSignIn: { OpenRouterCodeEntry: 'OpenRouterCodeEntry', OpenRouterSignInButton: 'OpenRouterSignInButton' },
    ProviderPicker: { ProviderPicker: 'ProviderPicker' }, TestModelRow: { TestModelRow: 'TestModelRow' },
    useProviderSetup: { useProviderSetup: () => ({ state: { kind: 'ready' }, form: { preset: 'x' }, saved: { preset: 'x', model: 'x' }, removeKey: () => keyRemovals++ }) },
    decisionCopy: require('../constants/decisionCopy.ts'), haptics: { haptic() {} },
  },
});
assistant.one('Button', { testID: 'assistant-remove-key' }).onPress();
assert.equal(keyRemovals, 0, 'first tap must not remove assistant key');
assistant.one('Sheet', { visible: true }).onClose();
assert.equal(keyRemovals, 0, 'dismissing must keep the assistant key');
assistant.one('Button', { testID: 'assistant-remove-key' }).onPress();
const confirmAssistant = assistant.one('Button', { testID: 'assistant-remove-key-confirm' }).onPress;
confirmAssistant();
confirmAssistant();
assert.equal(keyRemovals, 1, 'queued confirmations remove the assistant key once');
assistant.close();
let subtitleRemovals = 0;
const subtitle = screen('app/settings/opensubtitles.tsx', { modules: {
  'react-native': { View: 'View', Text: 'Text', Linking: {}, StyleSheet: { create: s => s } },
  'settingsBCopy.ts': require('../constants/settingsBCopy.ts'), 'expo-router': { Stack: { Screen: 'StackScreen' } },
  ThemeContext: { useTheme: () => ({ colors: {} }) }, theme: { spacing: {}, type: { size: {} } },
  haptics: { haptic() {} }, ui: { Banner: 'Banner', Button: 'Button', ButtonPair: 'ButtonPair', Sheet: 'Sheet', ListRow: 'ListRow', ProgressBar: 'ProgressBar', SectionHeader: 'SectionHeader', SegmentedControl: 'SegmentedControl', TextField: 'TextField', Toggle: 'Toggle' },
  SettingsParts: { Caption: 'Caption', Card: 'Card', SettingsPage: 'SettingsPage' },
  useSubtitleSettings: { useSubtitleSettings: () => [{}, () => {}] }, hooks: { useListsVersion: () => 1 }, store: { listSubtitleEntries: () => [] },
  copy: require('../constants/copy.ts'), prefs: { withSourceEnabled: () => ({}) }, providers: { providerEnabled: () => true },
  opensubtitlesApp: { openSubtitlesPrefs: { load: async () => ({ hasKey: false }), removeAll: async () => { subtitleRemovals++; } }, useOpenSubtitlesPrefs: () => ({ hasKey: true, keyState: 'working', tokenState: 'none' }) },
  opensubtitlesMachine: { effectiveAllowance: () => ({ state: 'ok' }), effectiveTokenState: () => 'none' }, opensubtitlesPrefs: { formatResetClock: () => '' },
  opensubtitles: { openSubtitlesProvider: { id: 'os' } }, decisionCopy: require('../constants/decisionCopy.ts'),
} });
subtitle.one('Button', { testID: 'opensubtitles-remove' }).onPress();
assert.equal(subtitleRemovals, 0, 'first tap must not remove the OpenSubtitles key');
const staleSubtitleConfirm = subtitle.one('Button', { testID: 'opensubtitles-remove-confirm' }).onPress;
subtitle.one('Sheet', { visible: true }).onClose();
staleSubtitleConfirm();
assert.equal(subtitleRemovals, 0, 'dismissing must keep the OpenSubtitles key');
subtitle.one('Button', { testID: 'opensubtitles-remove' }).onPress();
subtitle.one('Button', { testID: 'opensubtitles-remove-confirm' }).onPress();
assert.equal(subtitleRemovals, 1, 'confirmation removes the OpenSubtitles key');
assert.equal(subtitle.one('Button', { label: 'Cancel' }).disabled, true, 'cancel is disabled while removal is in progress');
subtitle.one('Sheet', { visible: true }).onClose();
assert.equal(subtitle.one('Sheet', { visible: true }).visible, true, 'the sheet remains open during removal');
subtitle.close();
