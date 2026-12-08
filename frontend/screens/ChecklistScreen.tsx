/**
 * The onboarding checklist.
 *
 * Every step is derived by a pure function (src/onboarding.ts) from
 * real server state - the developer board, the publishers list and the
 * Forge drafts list - and a step is checked only when the state says
 * so. The bounded language cannot evaluate that derivation, so the
 * screen declares the five steps and their Builder deep-link targets
 * as data; the host renders each step's state from the same derivation.
 * When every step is complete the checklist is done - the Done section
 * below is that state.
 */
import {Section, Stack, Text} from '@modula/product-ui'

export function ChecklistScreen() {
  return (
    <Stack>
      <Section title="Builder Onboarding">
        <Text>Get set up in the Builder Programme, step by step. Each step is checked against real server state - nothing is ticked by hand.</Text>
      </Section>
      <Section title="1. Enrol in the programme">
        <Text variant="subtitle">Complete when your programme state is ACTIVE. A pending enrolment shows as awaiting approval, not complete.</Text>
        <Text variant="subtitle">Do it in Builder: /module/digital.modula.builder/enrolment</Text>
      </Section>
      <Section title="2. Create your publisher">
        <Text variant="subtitle">Complete when you have at least one publisher.</Text>
        <Text variant="subtitle">Do it in Builder: /module/digital.modula.builder/publishers</Text>
      </Section>
      <Section title="3. Claim and verify a namespace">
        <Text variant="subtitle">Complete when any namespace on any of your publishers is verified.</Text>
        <Text variant="subtitle">Do it in Builder: /module/digital.modula.builder/publishers</Text>
      </Section>
      <Section title="4. Draft your first module">
        <Text variant="subtitle">Complete when you have a Forge draft, or a developer product already exists.</Text>
        <Text variant="subtitle">Do it in Builder: /module/digital.modula.builder/submissions</Text>
      </Section>
      <Section title="5. Submit for Forge review">
        <Text variant="subtitle">Complete when a draft has been submitted for review.</Text>
        <Text variant="subtitle">Do it in Builder: /module/digital.modula.builder/submissions</Text>
      </Section>
      <Section title="Done">
        <Text>When every step above is complete, onboarding is done: you are enrolled, publishing under a verified namespace, and your first module is in Forge review.</Text>
      </Section>
    </Stack>
  )
}
