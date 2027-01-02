import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, radius, spacing, touch, type } from '../../constants/theme';
import { PixelIcon, PixelIconName } from '../PixelIcon';
import { PressableScale } from './PressableScale';

export interface IconAction {
  key: string;
  icon: PixelIconName;
  label: string;
  /** Overrides the spoken label, for example to include the count shown in the badge. */
  accessibilityLabel?: string;
  /** Short count or count cap shown beside the icon. */
  badge?: string;
  onPress: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  /** Lit in the accent colour, e.g. the bookmark of a page that is saved. */
  active?: boolean;
  /** Icon and label in the danger colour, for an action that removes something (it should still confirm). */
  destructive?: boolean;
}

/** Smallest shared label size before the row wraps onto more lines instead (a share of the normal label size). */
const MIN_LABEL_SHARE = 0.8;
// Measured widths come back in whole layout steps; this keeps a word from touching its neighbour's slot.
const WORD_MARGIN = 2;

/** The icon row at the top of a ⋮ menu: evenly spaced 48 dp targets with a small label under each. */
export function IconActionRow({ actions }: { actions: IconAction[] }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [rowWidth, setRowWidth] = useState(0);
  // The width of each label's longest word, measured at the normal label size with the phone's own text scale applied. The
  // row is always measured (not only at large text): a narrow screen or a large Display size splits words at the default
  // text scale too. Every label in the row then shares one size, so none is smaller than its neighbour.
  const [words, setWords] = useState<Record<string, number>>({});
  const longestOf = (a: IconAction) => a.label.split(/\s+/).reduce((x, w) => (w.length > x.length ? w : x), '');
  const measured = rowWidth > 0 && actions.every((a) => words[a.key] > 0);
  const inner = rowWidth - 2 * spacing.sm;
  const widest = measured ? Math.max(...actions.map((a) => words[a.key])) + WORD_MARGIN : 0;
  let perRow = actions.length;
  let itemWidth = 0;
  let share = 1;
  if (measured) {
    const slot = inner / actions.length;
    if (widest > slot) {
      share = Math.max(MIN_LABEL_SHARE, slot / widest);
      // Still too wide even when shrunk: wrap. As many items per line as the widest word allows, spread over equal lines
      // (5 become 3 + 2, 4 become 2 + 2), at the normal size.
      if (widest * share > slot + 0.5) {
        share = 1;
        const fit = Math.max(1, Math.min(actions.length, Math.floor(inner / widest)));
        perRow = Math.ceil(actions.length / Math.ceil(actions.length / fit));
        itemWidth = Math.floor(inner / perRow);
      }
    }
  }
  const wrapped = perRow < actions.length;
  const item = (a: IconAction) => {
    const tint = a.disabled ? colors.textFaint : a.destructive ? colors.danger : a.active ? colors.accentText : colors.text;
    return (
      <PressableScale
        key={a.key}
        onPress={a.onPress}
        onLongPress={a.onLongPress}
        disabled={a.disabled}
        accessibilityRole="button"
        accessibilityLabel={a.accessibilityLabel ?? a.label}
        accessibilityState={{ disabled: !!a.disabled, selected: !!a.active }}
        style={wrapped ? [styles.item, { width: itemWidth }] : [styles.item, styles.itemShare]}
      >
        {a.badge ? (
          <View style={styles.badgedIcon} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <PixelIcon name={a.icon} size={24} color={tint} />
            <View style={styles.badge}>
              <Text style={styles.badgeText} numberOfLines={1} maxFontSizeMultiplier={1.3}>{a.badge}</Text>
            </View>
          </View>
        ) : (
          <PixelIcon name={a.icon} size={24} color={tint} />
        )}
        <Text style={[styles.label, share < 1 && { fontSize: type.size.xs * share }, { color: a.disabled ? colors.textFaint : a.destructive ? colors.danger : a.active ? colors.accentText : colors.textMuted }]} numberOfLines={2}>
          {a.label}
        </Text>
      </PressableScale>
    );
  };
  // Each line is its own row: with flexWrap the height of the second line was left out, and it drew over the rows below.
  const lines = wrapped ? Array.from({ length: Math.ceil(actions.length / perRow) }, (_, i) => actions.slice(i * perRow, (i + 1) * perRow)) : [actions];
  return (
    <View style={styles.block} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
      {/* Invisible copies of each longest word, one line each, to read how wide it really is. */}
      {actions.map((a) => (
        <Text
          key={`measure-${a.key}`}
          style={[styles.label, styles.measure]}
          numberOfLines={1}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          onLayout={(e) => {
            const w = Math.ceil(e.nativeEvent.layout.width);
            setWords((p) => (p[a.key] === w ? p : { ...p, [a.key]: w }));
          }}
        >
          {longestOf(a)}
        </Text>
      ))}
      {lines.map((line) => (
        <View key={line[0]?.key ?? 'empty'} style={[styles.row, wrapped && styles.rowWrapped]}>
          {line.map(item)}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    block: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
    row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start' },
    // Items start at the top of the row so icons share one line even when one label wraps and its neighbour's does not.
    rowWrapped: { justifyContent: 'center' },
    // Only the one-line row shares its width. A wrapped item keeps its own width, and flex: 1 would set that width aside.
    itemShare: { flex: 1 },
    item: { minHeight: 48, minWidth: touch.min, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
    badgedIcon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    badge: { minWidth: 20, minHeight: 20, paddingHorizontal: 3, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent },
    badgeText: { ...type.mono, fontSize: type.size.xs, color: c.onAccent, includeFontPadding: false },
    measure: { position: 'absolute', opacity: 0, left: 0, top: 0 },
    label: { ...type.body, fontSize: type.size.xs, textAlign: 'center' },
  });
