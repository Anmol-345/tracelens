# TraceLens — Test Plan

## 1. Unit tests

### Hash validation
- Accept exactly 64 hexadecimal characters.
- Accept upper/lowercase hex.
- Trim surrounding whitespace.
- Reject empty, short, long, non-hex, account ID, contract ID, and arbitrary URL.
- Server route independently validates input.

### Network configuration
- `mainnet` resolves only to Mainnet endpoint.
- `testnet` resolves only to Testnet endpoint.
- Unknown network is rejected.
- Client cannot supply an RPC URL.

### Response normalization
- SUCCESS maps correctly.
- FAILED maps correctly.
- NOT_FOUND maps to a valid not-found result.
- Unknown future status maps to UNKNOWN.
- Missing optional fields remain missing.
- Numeric/string values are normalized safely.
- No fabricated timestamp, fee, ledger, operation, or event.

### Diagnostics
- Present diagnostic XDR is surfaced.
- Absent diagnostics produce `available: false`.
- Malformed XDR preserves raw data and decode warning.
- Event ordering is not arbitrarily changed.
- Contract events are not mislabeled as diagnostic events.

### Error intelligence
- FAILED with diagnostics can show only evidence-supported details.
- FAILED without diagnostics does not assert a root cause.
- RPC unavailable is distinct from transaction FAILED.
- NOT_FOUND is not treated as a definitive nonexistence claim.

### Session history
- Adds entry.
- Deduplicates `(network, hash)`.
- Most recent moves to top.
- Caps at 20.
- Clear removes entries.
- Malformed storage is handled without crashing.
- Raw RPC payload is not stored.

## 2. Integration tests

- POST valid Mainnet request and map mocked RPC result.
- POST valid Testnet request and map mocked RPC result.
- Invalid request returns 400.
- Upstream timeout maps to safe error.
- Rate limit maps to safe error when detectable.
- `NOT_FOUND` returns a normal inspection payload.
- No real public RPC dependency in deterministic CI tests.

## 3. UI tests / manual checks

- Dashboard submit by click and Enter.
- Network selector changes the endpoint.
- Loading prevents duplicate submission.
- SUCCESS / FAILED / NOT_FOUND states.
- Diagnostics present and absent.
- Raw XDR copy.
- JSON copy.
- Session history reopen and clear.
- AI unavailable state.
- Mobile nav and stacked layout.
- Keyboard navigation and visible focus.

## 4. Release checks

Run available scripts:
- lint
- typecheck
- test
- production build

Do not claim a check passed unless it was actually run.
