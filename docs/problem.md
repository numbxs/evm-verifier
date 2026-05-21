# Problem

Current blockchain systems verify keys, not intent. A valid wallet signature proves that a key signed bytes, but it does not prove that the user saw and approved the exact semantic action later executed.

This creates a gap for high-risk actions such as transfers, withdrawals, delegation approvals, and account automation. A malicious frontend, compromised backend, or mutated execution path can turn a valid signature into authorization for a different outcome than the user expected.

IntentGuard addresses this by making action-specific consent explicit and machine-verifiable. The protocol binds the structured action, the human-readable display, replay scope, expiry, nonce, confirmation proof, and verifier policy decision into a portable envelope.

The first milestone is intentionally narrow: given a JSON EVM transfer intent, produce deterministic EIP-712 typed data and a stable intent hash that another implementation can reproduce.

