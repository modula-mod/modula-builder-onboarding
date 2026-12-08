# Builder Onboarding

A checklist for getting set up in the Builder Programme, as a
first-party Modula module. Every step is derived by a pure function
(src/onboarding.ts) from real server state, and a step is checked only
when the state says so.

Requires Builder Account (digital.modula.builder-account 1.0.0), and
Builder through it - declared as a required dependency in all three
manifest forms: the MPS product manifest (dependencies, kind
required), the Module Standard 2.1 dependencyGraph.requires, and the
Greenfield manifest dependencies (optional: false).

## The checklist

1. Enrol in the programme - complete iff the board programme state is
   ACTIVE (PENDING shows awaiting approval, not complete).
   Done in Builder: /module/digital.modula.builder/enrolment
2. Create your publisher - the publishers list is non-empty.
   Done in Builder: /module/digital.modula.builder/publishers
3. Claim and verify a namespace - any namespace verified.
   Done in Builder: /module/digital.modula.builder/publishers
4. Draft your first module - a Forge draft exists, or a developer
   product already exists on the board.
   Done in Builder: /module/digital.modula.builder/submissions
5. Submit for Forge review - the drafts summary hasSubmitted flag.
   Done in Builder: /module/digital.modula.builder/submissions

When all five steps are complete, the checklist is done.

## Data

- GET /v1/developer/board - programme: null maps to NOT_ENROLLED.
- GET /v1/developer/publishers - the caller's publishers and namespaces.
- GET /v1/forge/drafts - the caller's drafts plus a summary
  {total, byStatus, hasDraft, hasSubmitted, hasPublished}.

## Hard boundaries

- **Read only and state-honest.** The module never marks a step
  complete itself, never enrols anyone, never creates a publisher or a
  draft, and never holds credentials or a signing key. The work happens
  in the Builder module; the steps deep-link to it.

## Build, test, verify

    npm install
    npm run verify          # build + tests + release verification
    npm run manifest:validate

The frontend is compiled to MPS IR by scripts/compile-frontend.mjs,
which imports the compiler from the sibling modula-product-standard
checkout (the @modula/product-ui dependency is
file:../modula-product-standard/packages/product-ui).
