/**
 * Builder Onboarding settings.
 *
 * Installation scope, validated against
 * schemas/builder-onboarding-settings.v1.schema.json: the list page size and the display
 * density. Edited as one installation-scoped form draft (useForm) and
 * saved by a declared settings.update action - the host owns the
 * editing state and applies the draft.
 */
import {Button, Field, Form, Section, Stack, Text, useForm} from '@modula/product-ui'
import {saveSettings} from '../app/compiled-actions'

const DENSITY_OPTIONS = [
  {value: 'comfortable', label: 'Comfortable'},
  {value: 'compact', label: 'Compact'},
]

export function SettingsScreen() {
  const settings = useForm({id: 'onboardingSettings'})
  return (
    <Stack>
      <Form>
        <Section title="Lists">
          <Field
            binding={settings}
            field={{id: 'listPageSize', type: 'text', label: 'List page size (5-100)', validation: {pattern: '^[0-9]+$'}}}
          />
        </Section>
        <Section title="Display">
          <Field
            binding={settings}
            field={{id: 'displayDensity', type: 'singleSelect', label: 'How dense the lists render', options: DENSITY_OPTIONS}}
          />
        </Section>
        <Section title="Save">
          <Text>Save applies the settings above to this installation.</Text>
          <Button label="Save settings" action={saveSettings} />
        </Section>
      </Form>
    </Stack>
  )
}
