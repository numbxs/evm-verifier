import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  canonicalizeIntent,
  hashIntent,
  keccak256,
  toEip712Intent,
  validateIntent
} from "../src/index.js";

const ROOT_VECTOR_PATH = new URL("../../../test-vectors/intent-transfer-v0.json", import.meta.url);

describe("keccak256", () => {
  it("matches Ethereum Keccak-256 test vectors", () => {
    assert.equal(
      keccak256(""),
      "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470"
    );
    assert.equal(
      keccak256("abc"),
      "0x4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45"
    );
  });
});

describe("intent validation", () => {
  it("accepts a valid v0 transfer intent", () => {
    const result = validateIntent(sampleIntent());

    assert.equal(result.ok, true);
  });

  it("rejects invalid amount, destination, expiry, and display", () => {
    const intent = sampleIntent({
      amount: "0",
      destination: "0xnot-an-address",
      expiresAt: "2026-05-21T11:59:00Z",
      display: {
        title: "",
        body: "You are transferring 100 USDC.",
        criticalFields: []
      }
    });

    const result = validateIntent(intent);

    assert.equal(result.ok, false);
    assert.deepEqual(
      result.errors.map((error) => error.path).sort(),
      [
        "$.amount",
        "$.destination",
        "$.display.criticalFields",
        "$.display.title",
        "$.expiresAt"
      ].sort()
    );
  });

  it("rejects unknown fields so unsigned data cannot hide beside the schema", () => {
    const intent = {
      ...sampleIntent(),
      unsignedButDisplayed: "approve unlimited transfer"
    };

    const result = validateIntent(intent);

    assert.equal(result.ok, false);
    assert.deepEqual(result.errors.at(-1), {
      path: "$.unsignedButDisplayed",
      message: "unknown field"
    });
  });
});

describe("intent hashing", () => {
  it("produces the same hash for the same intent", () => {
    const intent = sampleIntent();

    assert.equal(hashIntent(intent), hashIntent(intent));
  });

  it("is stable when JSON field insertion order changes", () => {
    const intent = sampleIntent();
    const reordered = {
      display: intent.display,
      replayScope: intent.replayScope,
      expiresAt: intent.expiresAt,
      createdAt: intent.createdAt,
      nonce: intent.nonce,
      destination: intent.destination,
      amount: intent.amount,
      asset: intent.asset,
      verifyingContract: intent.verifyingContract,
      chainId: intent.chainId,
      actionType: intent.actionType,
      subject: intent.subject,
      domain: intent.domain,
      intentId: intent.intentId,
      version: intent.version
    };

    assert.equal(hashIntent(reordered), hashIntent(intent));
  });

  const mutations = [
    ["amount", (intent) => ({ ...intent, amount: "100000001" })],
    ["destination", (intent) => ({ ...intent, destination: ADDRESS_B })],
    [
      "display title",
      (intent) => ({
        ...intent,
        display: { ...intent.display, title: "Transfer 101 USDC" }
      })
    ],
    [
      "display body",
      (intent) => ({
        ...intent,
        display: { ...intent.display, body: "You are transferring 101 USDC on Ethereum." }
      })
    ],
    [
      "display critical fields",
      (intent) => ({
        ...intent,
        display: { ...intent.display, criticalFields: [...intent.display.criticalFields, "verifyingContract"] }
      })
    ],
    [
      "chain",
      (intent) => ({
        ...intent,
        chainId: "11155111",
        replayScope: { ...intent.replayScope, chainId: "11155111" }
      })
    ],
    [
      "domain",
      (intent) => ({
        ...intent,
        domain: "vault.example.exchange",
        replayScope: { ...intent.replayScope, domain: "vault.example.exchange" }
      })
    ],
    ["expiry", (intent) => ({ ...intent, expiresAt: "2026-05-21T12:04:59Z" })],
    ["nonce", (intent) => ({ ...intent, nonce: "f44c6dd4e1fa4ad48d9f6a4090e3ef11" })]
  ];

  for (const [name, mutate] of mutations) {
    it(`changes when ${name} changes`, () => {
      const intent = sampleIntent();

      assert.notEqual(hashIntent(mutate(intent)), hashIntent(intent));
    });
  }
});

describe("canonicalization", () => {
  it("returns deterministic JSON for object key order", () => {
    const first = { b: 2, a: { d: 4, c: 3 } };
    const second = { a: { c: 3, d: 4 }, b: 2 };

    assert.equal(canonicalizeIntent(first), canonicalizeIntent(second));
  });
});

describe("test vector", () => {
  it("matches the generated EIP-712 data and hash", () => {
    assert.equal(existsSync(ROOT_VECTOR_PATH), true);

    const vector = JSON.parse(readFileSync(ROOT_VECTOR_PATH, "utf8"));

    assert.deepEqual(toEip712Intent(vector.intent), vector.eip712);
    assert.equal(hashIntent(vector.intent), vector.intentHash);

    for (const mutation of vector.mutations) {
      assert.notEqual(mutation.intentHash, vector.intentHash, mutation.name);
      assert.equal(mutation.changedFromBase, true);
    }
  });
});

function sampleIntent(overrides = {}) {
  const base = {
    version: "0.1",
    intentId: "018f0e9c-8b7e-7f9b-8df4-5b6ef7ef2f21",
    domain: "example.exchange",
    subject: `did:pkh:eip155:1:${ADDRESS_USER}`,
    actionType: "asset.transfer",
    chainId: "1",
    verifyingContract: ADDRESS_ACCOUNT,
    asset: {
      kind: "erc20",
      contract: ADDRESS_USDC,
      symbol: "USDC",
      decimals: 6
    },
    amount: "100000000",
    destination: ADDRESS_A,
    nonce: "0f4c7e58b7f64f8c8ecf424097cb0171",
    createdAt: "2026-05-21T12:00:00Z",
    expiresAt: "2026-05-21T12:05:00Z",
    replayScope: {
      domain: "example.exchange",
      chainId: "1",
      account: ADDRESS_USER,
      verifyingContract: ADDRESS_ACCOUNT
    },
    display: {
      title: "Transfer 100 USDC",
      body: `You are transferring 100 USDC on Ethereum to ${ADDRESS_A}.`,
      criticalFields: ["actionType", "amount", "asset", "destination", "chainId", "expiresAt"]
    }
  };

  return {
    ...base,
    ...overrides
  };
}

const ADDRESS_USER = "0x1111111111111111111111111111111111111111";
const ADDRESS_ACCOUNT = "0x2222222222222222222222222222222222222222";
const ADDRESS_A = "0x3333333333333333333333333333333333333333";
const ADDRESS_B = "0x4444444444444444444444444444444444444444";
const ADDRESS_USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

