import React, { useEffect, useSyncExternalStore } from 'react';
import { useIsFocused, useRouter } from 'expo-router';
import { Text } from 'react-native';
import { maglevEngine } from 'maglev-engine';
import { privateModeCopy as c } from '../../constants/copy';
import { browserCopy } from '../../constants/browserCopy';
import { haptic } from '../../constants/haptics';
import { type } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { getBrowserPrefs, updateBrowserPrefs } from '../../utils/prefs/browser';
import { createModeChange } from '../../utils/browser/modeChange';
import { endPrivateSiteChoices } from '../../utils/browser/privateSession';
import { prepareTabSwitch } from './useTabs';
import { Banner, Button, ButtonPair, Dialog, LoadingDots } from '../ui';

interface PrivateTabRequest {
  fromLink: boolean;
  isCurrent(): boolean;
  onEntered(): void;
}

let privateTabRequest: PrivateTabRequest | null = null;

export const modeChange = createModeChange({
  warnBeforeEnd: () => haptic('warn'),
  current: () => getBrowserPrefs().privateBrowsing,
  ready: async retry => {
    const result = await maglevEngine.browserPrivateIsolation(retry);
    return result.ok && result.ready === true;
  },
  cleanup: async () => {
    endPrivateSiteChoices();
  },
  checkWipe: prepareTabSwitch,
  apply: privateBrowsing => {
    const request = privateTabRequest;
    privateTabRequest = null;
    // The source can leave during native preparation. Check the visit before swapping tab stores.
    if (privateBrowsing && request && !request.isCurrent()) return;
    updateBrowserPrefs({ privateBrowsing });
    if (privateBrowsing) request?.onEntered();
  },
  delay: () => new Promise(resolve => setTimeout(resolve, 100)),
});

modeChange.subscribe(() => {
  const phase = modeChange.snapshot();
  if (phase === 'failed' || phase === 'blocked' || phase === 'open') privateTabRequest = null;
});

/** Ask before parking regular tabs. The destination stays outside the tab store until private mode commits. */
export function askPrivateTab(request: PrivateTabRequest): void {
  if (modeChange.snapshot() !== 'open' || getBrowserPrefs().privateBrowsing || !request.isCurrent()) return;
  privateTabRequest = request;
  modeChange.ask(true);
}

/** A sheet opened for a page cannot follow that page to another tab or screen. */
export function cancelStalePrivateTab(): void {
  if (modeChange.snapshot() === 'ask' && privateTabRequest && !privateTabRequest.isCurrent()) cancelModeChange();
}

function cancelModeChange(): void {
  if (modeChange.snapshot() === 'ask') privateTabRequest = null;
  modeChange.cancel();
}

/** All browser instances detach their pages while Android clears the old session. */
export function useModePhase() {
  const phase = useSyncExternalStore(modeChange.subscribe, modeChange.snapshot, modeChange.snapshot);
  useEffect(() => {
    if (phase === 'restore') void modeChange.restore();
  }, [phase]);
  return phase;
}

/** Settings and the switcher request the same browser-wide change. */
export function PrivateModeDialog() {
  const { colors } = useTheme();
  const phase = useModePhase();
  const focused = useIsFocused();
  const router = useRouter();
  const leave = () => {
    privateTabRequest = null;
    router.dismissTo('/');
  };
  const leaving = getBrowserPrefs().privateBrowsing;
  const blocked = phase === 'blocked';
  const failed = phase === 'failed' || blocked;
  const busy = phase === 'reset' || phase === 'ready';
  const title = blocked ? c.blocked : failed ? c.failed : busy ? c.switching : leaving ? c.end : c.start;
  const body = busy ? c.waiting : leaving ? c.endBody : privateTabRequest?.fromLink ? browserCopy.linkChoice.privateBody : c.startBody;
  if (!focused || phase === 'restore' || phase === 'recovering') return null;
  return (
    <Dialog visible={phase !== 'open'} title={title} phaseKey={busy ? 'busy' : phase} onClose={failed ? leave : cancelModeChange}
      actions={busy ? null : failed ? (
        <ButtonPair>
          <Button label={c.retry} fullWidth onPress={() => void (blocked ? modeChange.restore() : modeChange.confirm())} />
          <Button label={c.transfers} fullWidth variant="secondary" onPress={leave} />
        </ButtonPair>
      ) : (
        <ButtonPair>
          <Button label={leaving ? c.endAction : c.startAction} guardKey={leaving ? 'end' : undefined}
            variant={leaving ? 'dangerFilled' : 'primary'} fullWidth onPress={() => void modeChange.confirm()} />
          <Button label={c.cancel} variant="secondary" fullWidth onPress={cancelModeChange} />
        </ButtonPair>
      )}>
      {failed ? <Banner tone="danger" title={c.recovery} /> : (
        <>
          {busy ? <LoadingDots color={colors.download} /> : null}
          <Text accessibilityLiveRegion={busy ? 'polite' : 'none'} style={{ ...type.body, fontSize: type.size.md, color: colors.textMuted }}>{body}</Text>
        </>
      )}
    </Dialog>
  );
}
