/**
 * Builder Onboarding — React Native client (iOS / Android / web via
 * react-native-web, one tree).
 *
 * Why this is better than the declarative screen, in that screen's own
 * words: "The bounded language cannot evaluate that derivation, so the
 * screen declares the five steps … as data." RN can. This checklist renders
 * src/onboarding.ts's real pure derivation — a step is checked only when
 * server state says so, PENDING is awaiting approval, never complete.
 *
 * The host injects the board/publishers/drafts reads, navigation and
 * own-settings. This client does NOT use frontend/lib/api.ts: a contribution
 * must never receive an API origin or a bearer token. Gates: client/README.md.
 */
import React, {useState} from 'react';
import {Text, View} from 'react-native';
import {deriveOnboardingProgress} from '../../src/onboarding';
import type {DeveloperBoard, ForgeDraftsResult, Publisher} from '../../src/types';
import {ActionButton, ChoiceRow, Note, Screen, Section, TextField, usePalette} from './ui';

export interface OnboardingSettings { listPageSize: number; displayDensity: 'comfortable' | 'compact' }
export interface OnboardingHost {
  openRoute(path: string): void;
  saveSettings(s: OnboardingSettings): Promise<void>;
}

export function OnboardingChecklist({board, publishers, drafts, host}: {
  board: DeveloperBoard; publishers: Publisher[]; drafts: ForgeDraftsResult; host: OnboardingHost;
}) {
  const p = usePalette();
  const progress = deriveOnboardingProgress(board, publishers, drafts);
  return (
    <Screen title="Builder Onboarding">
      <Note>Get set up in the Builder Programme, step by step. Each step is checked against real server state — nothing is ticked by hand. {progress.completedCount} of {progress.steps.length} done.</Note>
      {progress.steps.map((step, i) => (
        <Section key={step.id} title={`${i + 1}. ${step.title}`}>
          <Text style={{color: step.complete ? p.accent : p.muted, fontSize: 14, fontWeight: '700'}}>
            {step.complete ? 'Complete' : step.note ?? 'Not yet'}
          </Text>
          <Note>{step.description}</Note>
          {!step.complete ? <ActionButton label="Do it in Builder" onPress={() => host.openRoute(step.targetPath)} /> : null}
        </Section>
      ))}
      {progress.done ? (
        <Section title="Done">
          <Note>You are enrolled, publishing under a verified namespace, and your first module is in Forge review.</Note>
        </Section>
      ) : null}
    </Screen>
  );
}

export function OnboardingSettingsScreen({host, initial}: {host: OnboardingHost; initial: OnboardingSettings}) {
  const [size, setSize] = useState(String(initial.listPageSize));
  const [density, setDensity] = useState(initial.displayDensity);
  const [status, setStatus] = useState<string | null>(null);
  const parsed = Number(size);
  const valid = Number.isInteger(parsed) && parsed >= 5 && parsed <= 100;
  return (
    <Screen title="Settings">
      <Section title="Lists">
        <TextField label="List page size (5–100)" value={size} onChange={setSize} keyboard="numeric" />
        {!valid ? <Note danger>Enter a whole number from 5 to 100.</Note> : null}
      </Section>
      <Section title="Display">
        <ChoiceRow label="How dense the lists render" value={density} onChange={setDensity}
          options={[{value: 'comfortable', label: 'Comfortable'}, {value: 'compact', label: 'Compact'}]} />
      </Section>
      <View style={{gap: 8}}>
        <ActionButton label="Save settings" primary disabled={!valid} onPress={() => {
          void host.saveSettings({listPageSize: parsed, displayDensity: density})
            .then(() => setStatus('Saved.')).catch(() => setStatus('Settings are unavailable. Nothing was changed.'));
        }} />
        {status ? <Note>{status}</Note> : null}
      </View>
    </Screen>
  );
}
