# Security

## Reporting a vulnerability

If you find a security issue in this module, do not open a public
issue. Contact Modula directly (https://modula.digital/support) with
the details. We will acknowledge it and fix it.

## What this module does - and does not do

- The module is read-only. It calls the Greenfield API through the
  host-provided session (API origin + bearer <redacted>) and only ever
  issues GET requests for the signed-in account's own rows. It never
  stores credentials, never builds its own session, and never forwards
  a bearer <redacted> anywhere except as the Authorization header of its
  own API calls.
- **The module never holds a signing key.** Signing and publishing stay
  outside the module.
- **Signing grants are display only** (Builder Account): the module
  builds no grant creation, modification or issuance path of any kind.
- The module declares five permissions (routes:register,
  events:subscribe, settings:read, settings:write, widgets:register)
  and no record collections - it reads programme data through the API
  only.
- All package content lives inside the signed package. The module
  fetches no remote executable code and no remote content at runtime.
