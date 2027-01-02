/**
 * Settings → Assistant provider setup, driven 1:1 by the provider-setup machine (utils/assistant/providerMachine.ts).
 *   noKey         sign-in button, "Use another provider or paste a key"
 *   editing       provider, key (not for custom), address (custom), model, Test model, sign-in link
 *   testing       the form stays in view, Test model shows it is running
 *   ready         summary with Change and Remove key
 *   invalid       red banner with the reason, sign-in button, Fix settings
 *   awaitingCode  paste the code from OpenRouter, Cancel
 *   exchanging    "Getting your key", Cancel
 */
import { commonCopy } from '../../../constants/commonCopy.ts';
import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ThemeColors, spacing, type } from '../../../constants/theme';
import { Banner, Button, ButtonPair, Sheet } from '../../ui';
import { decisionCopy } from '../../../constants/decisionCopy';
import { haptic } from '../../../constants/haptics';
import { Card, Caption } from '../../settings/SettingsParts';
import { providerName } from '../../../utils/assistant/providerMachine';
import { presetById } from '../../../utils/prefs/assistant';
import { modelDisplayName } from '../../../utils/assistant/models';
import { Field } from './Field';
import { KeyField } from './KeyField';
import { ModelField } from './ModelField';
import { OpenRouterCodeEntry, OpenRouterSignInButton } from './OpenRouterSignIn';
import { ProviderPicker } from './ProviderPicker';
import { TestModelRow } from './TestModelRow';
import { useProviderSetup } from './useProviderSetup';

const C = commonCopy.assistantUi.provider;
const ADDRESS_EXAMPLE = 'http://192.168.1.20:11434/v1';

export function ProviderSection({ onExpireCards }: { onExpireCards?: () => void }) {
  const { colors } = useTheme();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const p = useProviderSetup({ onExpireCards });
  const [confirmRemove, setConfirmRemove] = useState(false);
  const removal = useRef<object | null>(null);
  const removalTicket = removal.current;
  const { state, form } = p;
  const preset = presetById(form.preset);
  const custom = preset.local;

  const sentLine = (id: string) =>
    id === 'custom' ? C.sentToAddress : C.sentToProvider({ provider: providerName(id) });

  if (state.kind === 'awaitingCode' || state.kind === 'exchanging') {
    return (
      <Card>
        <View style={s.body}>
          <OpenRouterCodeEntry exchanging={state.kind === 'exchanging'} error={p.error} onSubmit={p.submitCode} onCancel={p.cancel} />
        </View>
      </Card>
    );
  }

  if (state.kind === 'ready') {
    const saved = presetById(p.saved.preset);
    return (
      <>
      <Card>
        <View style={s.body}>
          <Text style={s.title}>{saved.local ? C.yourServer : saved.label}</Text>
          <Text style={s.mono} numberOfLines={1}>
            {modelDisplayName({ presetId: p.saved.preset, model: p.saved.model, modelName: p.saved.modelName })}
          </Text>
          <Caption>{sentLine(p.saved.preset)}</Caption>
          {p.error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{p.error}</Text> : null}
          <ButtonPair keepOrder>
            <Button label={C.removeKey} variant="danger" onPress={() => { haptic('warn'); removal.current = {}; setConfirmRemove(true); }} testID="assistant-remove-key" />
            <Button label={C.change} variant="secondary" onPress={p.startEdit} testID="assistant-change" />
          </ButtonPair>
        </View>
      </Card>
      <Sheet visible={confirmRemove} onClose={() => { removal.current = null; setConfirmRemove(false); }} title={decisionCopy.assistantKey.title}>
        <Text style={s.title}>{decisionCopy.assistantKey.body}</Text>
        <ButtonPair>
          <Button label={decisionCopy.confirm.assistantKey} variant="dangerFilled" guardKey="assistant-key" fullWidth testID="assistant-remove-key-confirm" onPress={() => { if (!removalTicket || removal.current !== removalTicket) return; removal.current = null; setConfirmRemove(false); p.removeKey(); }} />
          <Button label={decisionCopy.cancel.assistantKey} variant="secondary" fullWidth onPress={() => { removal.current = null; setConfirmRemove(false); }} />
        </ButtonPair>
      </Sheet>
      </>
    );
  }

  if (state.kind === 'noKey') {
    return (
      <Card>
        <View style={s.body}>
          <Text style={s.title}>{C.addKey}</Text>
          <OpenRouterSignInButton onPress={p.signIn} />
          <Button label={C.anotherProvider} variant="ghost" onPress={p.startEdit} fullWidth testID="assistant-paste-key" />
        </View>
      </Card>
    );
  }

  // editing, testing and invalid share the form.
  const testing = state.kind === 'testing';
  return (
    <Card>
      <View style={s.body}>
        {state.kind === 'invalid' ? <Banner tone="danger" title={state.reason} /> : null}
        <OpenRouterSignInButton onPress={p.signIn} primary={state.kind === 'invalid' || form.preset === 'openrouter'} />
        {state.kind === 'invalid' && state.key === undefined ? (
          <Button label={C.fixSettings} variant="ghost" onPress={p.startEdit} fullWidth testID="assistant-fix" />
        ) : (
          <>
            <ProviderPicker presets={p.presets} value={form.preset} onChange={testing ? () => {} : p.pickPreset} />
            {custom ? (
              <Field
                label={C.address}
                value={form.baseUrl}
                onChangeText={(t) => p.setForm({ baseUrl: t })}
                editable={!testing}
                keyboardType="url"
                placeholder={ADDRESS_EXAMPLE}
                caption={C.addressHint}
                testID="assistant-address"
              />
            ) : null}
            {custom ? null : <KeyField value={form.key} onChange={(t) => p.setForm({ key: t })} editable={!testing} />}
            <ModelField
              preset={preset}
              value={form.model}
              modelName={form.modelName}
              onChange={(t, name) => p.setForm({ model: t, modelName: name ?? null })}
              editable={!testing}
            />
            <Caption>{sentLine(form.preset)}</Caption>
            {p.error ? (
              <Text style={s.error} accessibilityLiveRegion="polite">
                {p.error}
              </Text>
            ) : null}
            <TestModelRow testing={testing} onTest={p.save} />
          </>
        )}
      </View>
    </Card>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    body: { padding: spacing.lg, gap: spacing.lg },
    title: { ...type.bodyStrong, fontSize: type.size.lg, color: c.text },
    mono: { ...type.mono, fontSize: type.size.md, color: c.textMuted },
    error: { ...type.body, fontSize: type.size.sm, color: c.danger },
  });
