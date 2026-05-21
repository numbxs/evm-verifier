# Test Vectors

`intent-transfer-v0.json` is the canonical v0 ERC-20 transfer vector.

It contains:

- `intent`: the input transfer intent.
- `eip712`: the generated EIP-712 domain, types, primary type, and message.
- `intentHash`: the final EIP-712 digest.
- `mutations`: examples that must produce a different hash.

The base vector commits both machine-readable fields and human-readable display fields. The following mutation categories must change the hash:

- amount
- destination
- display title
- display body
- display critical fields
- chain ID
- domain
- expiry
- nonce

Additional raw fixture intents live in `fixtures/`. They cover native assets, optional replay-scope fields, invalid replay scope, nested unknown fields, and address normalization.

Regenerate the canonical vector with:

```sh
npm run vectors
```

Verify any fixture or vector with:

```sh
npm run hash-intent -- test-vectors/intent-transfer-v0.json
```

