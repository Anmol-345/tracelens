# TraceLens — Acceptance Criteria

## Functional

- [ ] User can select Mainnet or Testnet.
- [ ] User can submit a 64-character transaction hash.
- [ ] Server validates network and hash.
- [ ] Correct configured RPC endpoint is used.
- [ ] SUCCESS, FAILED, NOT_FOUND, and unknown states are distinguishable.
- [ ] RPC transport failure is not confused with on-chain transaction failure.
- [ ] Overview displays only returned fields.
- [ ] Missing fields are explicitly represented.
- [ ] Diagnostic trace appears only when actual diagnostic event XDR exists and can be decoded.
- [ ] Raw XDR remains accessible even if decoding fails.
- [ ] Raw response JSON can be copied.
- [ ] Deterministic guidance never invents a root cause.
- [ ] AI is optional and the app works without a key.
- [ ] Session history is capped at 20 and uses sessionStorage only.
- [ ] History can be reopened and cleared.
- [ ] No wallet connect, signing, transaction submission, or database is present.

## UX

- [ ] Stitch assets/styles are inspected and reused.
- [ ] UI matches Stitch's visual hierarchy and component language.
- [ ] Dark-only theme.
- [ ] Responsive desktop/mobile layouts.
- [ ] Loading, empty, error, not-found, and partial-data states.
- [ ] Keyboard-accessible controls and visible focus.
- [ ] Status labels are textual, not color-only.

## Engineering

- [ ] TypeScript types are explicit.
- [ ] RPC endpoints are allowlisted.
- [ ] SDK APIs match installed package typings.
- [ ] No secrets are committed or exposed client-side.
- [ ] Unit tests cover validation, normalization, diagnostics, errors, and history.
- [ ] Lint/typecheck/tests/build are run and results documented.
- [ ] README contains setup and known limitations.
