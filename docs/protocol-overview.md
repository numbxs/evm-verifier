# Protocol Overview

IntentGuard is a chain-aware Proof of Intent protocol for sensitive actions.

For a given action, it should answer:

- Was this exact action approved?
- Was it approved by the expected subject?
- Was an acceptable authentication method used?
- Was the action within policy?
- Was the proof fresh and unreplayed?
- Was there enough verifier approval?

It does not claim to prove that the user is a real human, that the user was not coerced, that the device is uncompromised, or that KYC is unnecessary.

## Flow

1. User or app creates an intent.
2. Intent is validated and transformed into canonical EIP-712 typed data.
3. User confirms the exact human-readable version.
4. Wallet, passkey, or another authenticator signs the action-bound challenge.
5. Verifier evaluates policy and signs an attestation.
6. Smart account, HSM, backend signer, or solver enforces the attestation.

## First milestone

The current implementation stops at step 2. It defines the v0 transfer intent shape and produces deterministic EIP-712 hashes and test vectors.

