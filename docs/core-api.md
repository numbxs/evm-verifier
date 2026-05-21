# Core API

`@intentguard/core` is the dependency-free package for v0 intent validation, EIP-712 typed-data generation, and deterministic hashing.

## Example

```js
import { hashIntent, toEip712Intent, validateIntent } from "@intentguard/core";

const result = validateIntent(intent);

if (!result.ok) {
  console.error(result.errors);
  process.exit(1);
}

console.log(toEip712Intent(intent));
console.log(hashIntent(intent));
```

## Public functions

- `validateIntent(input)`: validates a v0 `asset.transfer` intent and returns `{ ok: true, intent }` or `{ ok: false, errors }`.
- `assertValidIntent(input)`: throws `IntentValidationError` when validation fails.
- `toEip712Intent(input)`: validates the intent and returns `{ domain, types, primaryType, message }`.
- `hashIntent(input)`: validates the intent and returns the EIP-712 digest as `0x`-prefixed Keccak-256 hex.
- `canonicalizeIntent(input)`: returns sorted-key JSON for deterministic fixture comparison.
- `keccak256`, `hashTypedData`, `hashStruct`, and `encodeType`: low-level helpers exported for test vectors and independent implementation checks.

## Security notes

The display is part of the security boundary. `display.title`, `display.body`, and `display.criticalFields` are included in the EIP-712 message. Changing user-visible text or changing machine-readable fields changes the final `intentHash`.

Validation rejects unknown fields at the top level and inside nested objects so unsigned data cannot be smuggled next to the schema.

Addresses are accepted as 40-hex-character EVM addresses and normalized to lowercase in generated EIP-712 output. This package does not perform EIP-55 checksum validation.

