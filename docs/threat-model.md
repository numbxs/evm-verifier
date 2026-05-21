# Threat Model

## Malicious frontend

A frontend may show "Send 10 USDC" while constructing an intent for "Send 10,000 USDC".

Control: the human-readable display fields are part of the signed and hashed EIP-712 message. Changing display text or critical fields changes the intent hash.

## Compromised backend

A backend may construct a fake withdrawal or transfer intent.

Control: high-risk actions require user confirmation and later verifier policy approval. This milestone only establishes deterministic hashing; confirmation and verifier checks come later.

## Replay attack

An attacker may reuse an old valid approval.

Control: the intent includes `nonce`, `expiresAt`, `chainId`, `domain`, and `replayScope`. Later verifier and contract milestones must enforce single use.

## Transaction mutation

An executor may submit a transfer to a different destination or for a different amount than the approved intent.

Control: amount and destination are part of the intent hash. Later contracts must recompute or validate execution parameters against the attested hash.

## Verifier compromise

A verifier may sign a bad attestation.

Control: v0 will use key rotation, policy versioning, audit logs, rate limits, and a kill switch. Future versions can add M-of-N verifier quorums.

## Device theft

An attacker with the user's device may approve actions.

Control: later confirmation modules should require user verification, credential revocation, step-up verification, velocity limits, and delays for new destinations.

## Phishing and broad delegation

Delegation approvals can grant broad authority. EIP-7702-style delegation must be treated as high risk.

Control: never approve vague delegation. Display scope, duration, exact contract, and policy binding.

