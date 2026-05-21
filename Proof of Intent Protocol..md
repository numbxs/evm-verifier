Current blockchain systems verify keys, not intent.  
Intent-centric protocols verify desired outcomes, not human consent.  
Identity systems verify attributes, not action-specific authorization.  
We propose a chain-agnostic Proof of Intent protocol that binds structured action semantics, human confirmation, device/authenticator evidence, risk policy, and verifier attestations into a portable proof consumable by smart accounts, custodians, and decentralized solvers.

## **What the protocol verifies**

For a given action, it should answer:

Was this exact action approved?  
By the expected subject?  
Using an acceptable authentication method?  
Within policy?  
Before expiry?  
Without replay?  
With enough risk/verifier approval?

## **What it does not claim**

Do **not** claim:

This proves the user is a real human.  
This proves the user was not coerced.  
This proves the device is uncompromised.  
This replaces KYC.  
This replaces all wallet signatures.

Better claim:

This raises the assurance level of action-specific consent.  
This makes sensitive actions policy-verifiable.  
This separates action construction from action authorization.  
This gives signers and smart accounts a stronger pre-execution gate.

**Mental Model**

User or app creates intent  
        ↓  
Intent is canonicalized and hashed  
        ↓  
User confirms exact human-readable version  
        ↓  
Device/passkey/wallet signs intent hash  
        ↓  
Verifier evaluates policy and risk  
        ↓  
Verifier signs attestation  
        ↓  
Smart account / HSM / backend signer enforces attestation

## **Component 1: Intent Schema**

This defines what the user is approving.

Example:

{  
 "version": "0.1",  
 "intentId": "uuid-or-hash",  
 "domain": "example.exchange",  
 "chainId": "1",  
 "subject": "did:pkh:eip155:1:0xUser...",  
 "actionType": "asset.transfer",  
 "asset": {  
   "type": "ERC20",  
   "chainId": "1",  
   "contract": "0xToken...",  
   "symbol": "USDC",  
   "decimals": 6  
 },  
 "amount": "100000000",  
 "destination": "0xRecipient...",  
 "createdAt": "2026-05-21T12:00:00Z",  
 "expiresAt": "2026-05-21T12:05:00Z",  
 "nonce": "random-128-bit",  
 "replayScope": {  
   "domain": "example.exchange",  
   "chainId": "1",  
   "verifyingContract": "0xAccount..."  
 },  
 "display": {  
   "title": "Transfer 100 USDC",  
   "body": "You are transferring 100 USDC on Ethereum to 0xRecipient..."  
 }  
}

Key rule:

The machine-readable intent and human-readable display must hash together.

Otherwise a malicious UI can show one thing and sign another.

---

## **Component 2: Intent Hash**

You need canonical hashing.

For EVM v0, use EIP-712-style typed structured data because it gives domain separation and typed signing. EIP-712’s own motivation is to avoid users signing opaque hex strings and to enable structured messages to be displayed, but it leaves replay protection to the protocol designer.

Example:

intent\_hash \= keccak256(  
 domain\_separator ||  
 hashStruct(Intent)  
)

Later, for chain-agnostic support, define a canonical JSON/CBOR encoding.

---

## **Component 3: Human Confirmation Proof**

This is the proof that the user approved the exact intent.

In v0, support three proof types:

wallet\_signature  
webauthn\_assertion  
android\_protected\_confirmation

### **3.1 Wallet signature**

Useful for Web3-native users.

{  
 "type": "wallet\_signature",  
 "scheme": "eip712",  
 "address": "0xUser...",  
 "signature": "0x..."  
}

### **3.2 WebAuthn/passkey proof**

Useful for mainstream users, exchanges, and custodians.

WebAuthn is a W3C standard for strong, scoped, public-key credentials; authenticators are responsible for ensuring operations are not performed without user consent and can provide cryptographic attestation of authenticator properties.

{  
 "type": "webauthn",  
 "credentialId": "...",  
 "clientDataJSON": "...",  
 "authenticatorData": "...",  
 "signature": "...",  
 "userVerified": true  
}

### **3.3 Android Protected Confirmation**

This is especially interesting for high-risk mobile approvals. Android Protected Confirmation lets supported devices show a user confirmation prompt for sensitive transactions; after approval, a Keystore key can sign the message shown in the dialog, giving high confidence that the user saw and agreed to that statement.

{  
 "type": "android\_protected\_confirmation",  
 "confirmedData": "...",  
 "signature": "...",  
 "attestationCertificateChain": "..."  
}

For the project, this can be your “high assurance mobile intent” module.

---

## **Component 4: Verifier Attestation**

This is the independent risk/policy decision.

{  
 "type": "verifier\_attestation",  
 "verifier": "did:web:verifier.intentguard.org",  
 "intentHash": "0x...",  
 "decision": "approve",  
 "riskLevel": "medium",  
 "policyId": "transfer-policy-v1",  
 "policyVersion": "1.0.3",  
 "issuedAt": "2026-05-21T12:00:30Z",  
 "expiresAt": "2026-05-21T12:05:00Z",  
 "signature": "..."  
}

The verifier checks:

intent schema validity  
nonce freshness  
expiry  
replay status  
subject identity  
confirmation proof  
policy limits  
destination risk  
amount risk  
velocity risk  
required auth level

In the future, this can be decentralized with M-of-N verifier signatures, but not in v0.

---

## **Component 5: Intent Attestation Envelope**

This is the final portable object.

{  
 "version": "0.1",  
 "intent": { "...": "..." },  
 "intentHash": "0x...",  
 "confirmationProofs": \[  
   { "type": "wallet\_signature", "...": "..." },  
   { "type": "webauthn", "...": "..." }  
 \],  
 "verifierAttestations": \[  
   { "type": "verifier\_attestation", "...": "..." }  
 \],  
 "metadata": {  
   "createdBy": "demo-app",  
   "encoding": "eip712",  
   "chainFamily": "evm"  
 }  
}

This is the object that smart accounts, HSM signers, exchanges, and backends consume.

## **Phase 0 — Research and written spec**

Goal: make the problem crisp before coding.

Deliverables:

problem.md

threat-model.md

protocol-overview.md

intent-schema-v0.md

attestation-schema-v0.md

mvp-scope.md

Questions to answer:

What exactly is being verified?

Who signs what?

Who trusts whom?

What can be replayed?

What can be modified?

What is on-chain vs off-chain?

What is the minimum useful proof?

What is explicitly out of scope?

Exit criteria:

A technical reader can understand the project without you explaining it live.

The protocol has one narrow MVP.

The non-goals are clear.

The threat model is written.

Suggested time: **1 week**.

---

## **Phase 1 — Intent schema and hashing library**

Goal: create deterministic intent objects.

Build:

Intent type

IntentDisplay type

IntentPolicyContext type

canonicalizeIntent()

hashIntent()

validateIntent()

For EVM first:

EIP-712 typed data generator

domain separator builder

intent hash builder

Tests:

same intent \-\> same hash

field order changes \-\> same hash

amount changes \-\> different hash

destination changes \-\> different hash

display text changes \-\> different hash

chain changes \-\> different hash

domain changes \-\> different hash

expiry changes \-\> different hash

Exit criteria:

You can produce a stable intent hash from JSON.

You have test vectors.

Another implementation can reproduce the same hash.

## **Phase 2 — Confirmation proof module**

Goal: prove that a subject approved the intent hash.

Start with two methods:

EIP-712 wallet signature

WebAuthn/passkey assertion

Build:

createWalletConfirmation(intent)

verifyWalletConfirmation(intentHash, proof)

createWebAuthnChallenge(intentHash)

verifyWebAuthnAssertion(intentHash, assertion)

Important rule:

challenge \= hash(intentHash || nonce || domain || expiry)

Never let WebAuthn sign a vague login challenge for an action. The challenge must bind to the action.

Exit criteria:

A user can approve an intent with wallet signature.

A user can approve an intent with passkey.

Verifier can check both.

Proof fails if intent changes.

## **Phase 3 — Verifier service**

Goal: issue risk/policy attestations.

Build a small service:

POST /intents/verify

POST /attestations

GET /policies/:id

Input:

{

 "intent": {},

 "confirmationProofs": \[\]

}

Output:

{

 "decision": "approve",

 "attestation": {}

}

Policy engine v0:

max amount

allowed chain

allowed asset

destination allowlist/blocklist

new-address requires WebAuthn

high-value requires wallet \+ WebAuthn

expiry \<= 5 minutes

nonce unused

Storage:

used nonces

issued attestations

policy versions

registered credentials

audit log

Exit criteria:

Verifier approves low-risk transfer.

Verifier rejects changed or expired transfer.

Verifier requires stronger proof for high-risk transfer.

Verifier records nonce as used or reserved.

Verifier signs attestation.

Suggested time: **1–2 weeks**.

## **Phase 4 — Smart account verifier contract**

Goal: make the proof enforceable on-chain.

Because ERC-4337 smart accounts validate `UserOperation` objects before execution, it is a natural first on-chain target. ERC-4337 separates validation from execution through `validateUserOp`, and execution proceeds only after validation succeeds.

Build:

IntentGuardValidator.sol

IntentAttestationVerifier.sol

DemoSmartAccount.sol

Contract checks:

intentHash matches calldata

verifier signature valid

attestation not expired

nonce not used

policy id accepted

subject matches account owner

destination and amount match intent

For v0, keep verification simple:

ECDSA verifier signature

EIP-712 user signature

on-chain nonce registry

Do **not** verify WebAuthn on-chain in v0 unless you really need it. WebAuthn verification on-chain is complex and expensive. Instead:

Verifier validates WebAuthn off-chain.

Verifier signs an attestation.

Smart account verifies verifier signature.

Exit criteria:

Demo transfer succeeds only with valid attestation.

Replay fails.

Modified calldata fails.

Expired attestation fails.

Wrong verifier fails.

## **Phase 5 — Demo app**

Goal: make the project understandable.

Demo flow:

Connect wallet

Create transfer intent

Show human-readable approval screen

Approve with wallet/passkey

Send proof to verifier

Receive IntentAttestation

Submit ERC-4337 UserOperation

Smart account validates and executes

Demo screens:

Create Intent

Review Intent

Confirm Intent

Verifier Decision

Execute

Failure Cases

Failure demos are important. Show:

Destination changed after approval \-\> rejected

Amount changed after approval \-\> rejected

Expired proof \-\> rejected

Replay \-\> rejected

No verifier attestation \-\> rejected

Exit criteria:

A new person can understand the project in 5 minutes.

The demo proves why ordinary signatures are not enough.

Recommended stack:

TypeScript for SDK and verifier

Node.js / Fastify or NestJS for verifier

PostgreSQL for nonce/audit/policy

Solidity \+ Foundry for contracts

Next.js for demo

Viem / Wagmi for EVM integration

Simple secp256k1 verifier key for v0

Passkey/WebAuthn library for browser proof

Avoid too much crypto complexity at first.

Do **not** start with:

ZK proofs

decentralized verifier network

cross-chain support

custom wallet

mobile app

TEE

tokenomics

governance

Those can come later.

# **8\. Threat model**

Write this before coding.

## **Threats to cover**

### **Malicious frontend**

Frontend shows:

Send 10 USDC

but signs:

Send 10,000 USDC

Control:

human-readable display hash must be part of intent hash

trusted confirmation methods for high-risk actions

### **Compromised backend**

Backend creates fake withdrawal intent.

Control:

user confirmation required for high-risk intent

independent verifier required

policy limits

audit log

### **Replay attack**

Valid old approval is reused.

Control:

nonce

expiry

replay scope

single-use registry

chain ID

verifying contract

domain

### **Transaction mutation**

User approved one destination, executor submits another.

Control:

contract/signer recomputes intent hash from execution params

must match attested intent hash

### **Verifier compromise**

Verifier signs bad attestations.

Control v0:

verifier key rotation

policy versioning

audit log

rate limits

kill switch

Future control:

M-of-N verifier quorum

stake/slashing

TEE/ZK proofs

transparent policy registry

### **Device theft**

Attacker has user device.

Control:

user verification required

credential revocation

step-up verification

velocity limits

delay for new destination

### **Phishing / delegated account takeover**

This is especially relevant with delegated accounts. EIP-7702 allows EOAs to set code via authorization tuples, which creates powerful delegation semantics. Your protocol should treat broad delegation approvals as high-risk actions requiring explicit intent confirmation.

Control:

never approve vague delegation

always display permission scope

limit delegation duration

bind delegation to exact contract and policy

require high-assurance confirmation

# **9\. Protocol design principles**

Use these as your design rules.

## **Rule 1: Intent first, transaction second**

The user approves semantic intent, not raw transaction bytes.

Bad: sign this calldata

Good: approve transfer of 100 USDC to 0xRecipient on Ethereum

## **Rule 2: Display is part of security**

The exact human-readable display must be committed into the intent.

display\_hash \= hash(title || body || critical\_fields)

intent\_hash includes display\_hash

## **Rule 3: Confirmation proof is not enough**

A passkey or wallet signature says:

this credential signed something

It does not say:

this action is safe

So you need verifier policy.

## **Rule 4: Verifier is not enough**

The verifier can be compromised or wrong. So smart account / signer still checks:

expiry

nonce

subject

amount

destination

policy id

verifier identity

## **Rule 5: Everything is scoped**

Every proof must include:

domain

chain

contract/account

action type

nonce

expiry

## **Rule 6: Start centralized, design for decentralization**

A single verifier is fine for v0. But the schema should already support:

multiple verifier attestations

threshold requirements

verifier classes

policy IDs

type Intent \= {

  version: "0.1";

  intentId: string;

  domain: string;

  subject: string;

  actionType: "asset.transfer";

  chainId: string;

  verifyingContract?: string;

  asset: {

    kind: "native" | "erc20";

    contract?: string;

    symbol?: string;

    decimals?: number;

  };

  amount: string;

  destination: string;

  nonce: string;

  createdAt: string;

  expiresAt: string;

  replayScope: {

    domain: string;

    chainId: string;

    account?: string;

    verifyingContract?: string;

  };

  display: {

    title: string;

    body: string;

    criticalFields: string\[\];

  };

};

**Data Model:**

## **Intent**

type Intent \= {

 version: "0.1";

 intentId: string;

 domain: string;

 subject: string;

 actionType: "asset.transfer";

 chainId: string;

 verifyingContract?: string;

 asset: {

   kind: "native" | "erc20";

   contract?: string;

   symbol?: string;

   decimals?: number;

 };

 amount: string;

 destination: string;

 nonce: string;

 createdAt: string;

 expiresAt: string;

 replayScope: {

   domain: string;

   chainId: string;

   account?: string;

   verifyingContract?: string;

 };

 display: {

   title: string;

   body: string;

   criticalFields: string\[\];

 };

};

## **ConfirmationProof**

type ConfirmationProof \=

 | WalletConfirmationProof

 | WebAuthnConfirmationProof

 | AndroidProtectedConfirmationProof;

## **VerifierAttestation**

type VerifierAttestation \= {

 version: "0.1";

 intentHash: string;

 verifierId: string;

 decision: "approve" | "challenge" | "reject";

 riskLevel: "low" | "medium" | "high" | "critical";

 policyId: string;

 policyVersion: string;

 issuedAt: string;

 expiresAt: string;

 nonce: string;

 signatureScheme: "secp256k1" | "ed25519";

 signature: string;

};

## **IntentAttestationEnvelope**

type IntentAttestationEnvelope \= {

 version: "0.1";

 intent: Intent;

 intentHash: string;

 confirmationProofs: ConfirmationProof\[\];

 verifierAttestations: VerifierAttestation\[\];

};

---

# **11\. Development order**

Build in this exact order:

1\. Write problem statement

2\. Write threat model

3\. Write intent schema

4\. Write test vectors

5\. Build hash/canonicalization library

6\. Build wallet confirmation proof

7\. Build verifier service

8\. Build verifier attestation signer

9\. Build Solidity attestation verifier

10\. Build demo smart account

11\. Build demo UI

12\. Add WebAuthn

13\. Add Android Protected Confirmation later

14\. Publish spec draft

15\. Ask wallet/security people for review

This order avoids the biggest mistake: building UI or contracts before the protocol object is clear.

# **First README structure**

**Use this structure:**

**\# IntentGuard**

**\#\# Problem**

**Blockchains verify signatures, not human intent.**

**\#\# Goal**

**Provide a portable proof that a sensitive action was confirmed by the authorized subject under an explicit policy.**

**\#\# MVP**

**High-risk EVM transfer with:**

**\- structured intent**

**\- wallet/passkey confirmation**

**\- verifier attestation**

**\- ERC-4337 smart account enforcement**

**\#\# Non-goals**

**\- global proof of humanity**

**\- KYC**

**\- tokenomics**

**\- decentralized verifier network in v0**

**\- replacing wallets**

**\#\# Architecture**

**Intent \-\> Confirmation Proof \-\> Verifier Attestation \-\> Execution Gate**

**\#\# Packages**

**@intentguard/core**

**@intentguard/verifier**

**@intentguard/contracts**

**@intentguard/demo**

**\#\# Security model**

**Replay protection, expiry, domain separation, policy enforcement, mutation resistance.**

**\#\# Roadmap**

**v0 transfer**

**v1 WebAuthn/passkeys**

**v2 Android Protected Confirmation**

**v3 verifier quorum**

**v4 ZK/private attestations**

---

# **16\. First technical milestone**

**Your first real milestone should be:**

**Given a JSON transfer intent, produce a deterministic intent hash and test vector.**

**That sounds small, but it is the foundation.**

**Example milestone output:**

**{**

 **"intent": {**

   **"actionType": "asset.transfer",**

   **"amount": "100000000",**

   **"destination": "0xabc..."**

 **},**

 **"intentHash": "0x123...",**

 **"eip712": {**

   **"domain": {},**

   **"types": {},**

   **"message": {}**

 **}**

**}**

**Once this is stable, everything else can build around it.**

