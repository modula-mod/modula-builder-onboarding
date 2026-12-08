# Privacy

Builder Onboarding - a first-party Modula module.

## What data this module touches

- **Programme data, through the Greenfield API only:** the signed-in
  account's own developer board, publishers and namespaces, signing
  grants (Builder Account) or Forge drafts (Builder Onboarding). All of
  it is fetched with the signed-in account's session and shown only to
  that account.
- **Installation settings, on-device only:** the list page size and
  display density. These live in the module's namespaced installation
  settings and are never sent to the server.
- **No user content.** The module declares no record collections. It
  does not read notes, messages, media or any other user content.

## What this module does not do

- It does not track, fingerprint or profile anyone.
- It does not send analytics or telemetry.
- It does not share data with any third party.
- It does not hold a signing key or submit a publish.

## Retention

Installation settings are kept until the module is uninstalled (the
manifest's retention is KEEP_DATA with supportsUserChoice: true, so an
installation can choose to delete them on uninstall). Server-side
programme data follows the server's retention, not this module's.
