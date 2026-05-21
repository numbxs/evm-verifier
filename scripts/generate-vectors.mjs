import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hashIntent, toEip712Intent } from "../packages/core/src/index.js";

const ADDRESS_USER = "0x1111111111111111111111111111111111111111";
const ADDRESS_ACCOUNT = "0x2222222222222222222222222222222222222222";
const ADDRESS_A = "0x3333333333333333333333333333333333333333";
const ADDRESS_B = "0x4444444444444444444444444444444444444444";
const ADDRESS_USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

const intent = {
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

const mutations = [
  ["amount", (draft) => {
    draft.amount = "100000001";
  }],
  ["destination", (draft) => {
    draft.destination = ADDRESS_B;
    draft.display.body = `You are transferring 100 USDC on Ethereum to ${ADDRESS_B}.`;
  }],
  ["display.title", (draft) => {
    draft.display.title = "Transfer 101 USDC";
  }],
  ["display.body", (draft) => {
    draft.display.body = "You are transferring 101 USDC on Ethereum.";
  }],
  ["display.criticalFields", (draft) => {
    draft.display.criticalFields = [...draft.display.criticalFields, "verifyingContract"];
  }],
  ["chainId", (draft) => {
    draft.chainId = "11155111";
    draft.replayScope.chainId = "11155111";
  }],
  ["domain", (draft) => {
    draft.domain = "vault.example.exchange";
    draft.replayScope.domain = "vault.example.exchange";
  }],
  ["expiresAt", (draft) => {
    draft.expiresAt = "2026-05-21T12:04:59Z";
  }],
  ["nonce", (draft) => {
    draft.nonce = "f44c6dd4e1fa4ad48d9f6a4090e3ef11";
  }]
];

const baseHash = hashIntent(intent);

const vector = {
  version: "0.1",
  name: "intent-transfer-evm-v0",
  intent,
  eip712: toEip712Intent(intent),
  intentHash: baseHash,
  mutations: mutations.map(([name, applyMutation]) => {
    const mutatedIntent = structuredClone(intent);
    applyMutation(mutatedIntent);

    return {
      name,
      intentHash: hashIntent(mutatedIntent),
      changedFromBase: hashIntent(mutatedIntent) !== baseHash
    };
  })
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = resolve(root, "test-vectors/intent-transfer-v0.json");

await writeFile(`${outputPath}\n`.trim(), `${JSON.stringify(vector, null, 2)}\n`);
console.log(`Wrote ${outputPath}`);
