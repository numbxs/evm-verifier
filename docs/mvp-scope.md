# MVP Scope

## In scope for milestone 1

- TypeScript npm workspace
- `@intentguard/core`
- v0 `asset.transfer` intent types
- strict validation
- deterministic EIP-712 typed data generation
- deterministic intent hashing
- dependency-free local Keccak-256 and EIP-712 encoding
- reproducible test vector
- mutation tests for security-critical fields
- Phase 0 written docs

## Out of scope for milestone 1

- wallet signing
- passkeys/WebAuthn
- verifier service
- verifier attestation signing
- PostgreSQL storage
- Solidity contracts
- ERC-4337 account integration
- demo UI
- Android Protected Confirmation
- decentralized verifier network
- ZK proofs

## Acceptance criteria

Given a JSON transfer intent, the project can produce:

- a stable `intentHash`
- EIP-712 `domain`, `types`, and `message`
- tests proving field-order stability
- tests proving mutations change the hash
