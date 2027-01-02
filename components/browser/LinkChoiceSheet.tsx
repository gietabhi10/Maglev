import React, { useState } from 'react';
import { browserCopy } from '../../constants/browserCopy';
import { browserTabs } from '../../constants/copy';
import { haptic } from '../../constants/haptics';
import { Button, ListRow, Sheet } from '../ui';
import { NoteRow } from './FloatingSheet';
import { middleTruncate } from './LinkMenu';

type Group = { id: string; title: string };

interface Props {
  url: string;
  groups: readonly Group[];
  onClose: () => void;
  onNew: () => void;
  onPrivate: () => void;
  onGroup: (group?: string) => void;
}

export function LinkChoiceSheet({ url, groups, onClose, onNew, onPrivate, onGroup }: Props) {
  const [choosingGroup, setChoosingGroup] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const creating = selected === '';
  const copy = browserCopy.linkChoice;
  const valid = creating || groups.some((group) => group.id === selected);
  const select = (id: string) => {
    haptic('select');
    setSelected(id);
  };
  return (
    <Sheet
      variant="floating"
      visible
      title={choosingGroup ? copy.groupTitle : copy.title}
      subtitle={middleTruncate(url)}
      onClose={onClose}
      onLeadingBack={choosingGroup ? () => setChoosingGroup(false) : undefined}
      onBack={() => {
        if (!choosingGroup) return false;
        setChoosingGroup(false);
        return true;
      }}
      returnFocusRef={null}
      footer={
        // design-exception: Done dismisses the first sheet. The group sheet has a leading Back button.
        <Button label={copy.done} disabled={choosingGroup && !valid} onPress={() => {
          if (!choosingGroup) onClose();
          else if (valid) onGroup(selected || undefined);
        }} />
      }
    >
      {choosingGroup ? (
        <>
          {groups.map((group) => (
            <ListRow key={group.id} icon="grid-3x2" title={group.title} selected={group.id === selected} onPress={() => select(group.id)} />
          ))}
          {groups.length === 0 ? (
            <>
              <NoteRow text={copy.noGroups} />
              <ListRow icon="plus" title={browserTabs.groups.newGroup} selected={creating} onPress={() => select('')} />
            </>
          ) : null}
        </>
      ) : (
        <>
          <ListRow icon="plus" title={copy.newTab} onPress={onNew} />
          <ListRow icon="private-mask" iconSize={24} title={copy.privateTab} onPress={onPrivate} />
          <ListRow icon="grid-3x2" title={copy.group} onPress={() => setChoosingGroup(true)} />
        </>
      )}
    </Sheet>
  );
}
