export const INTENT_VERSION = "0.1";
export const ASSET_TRANSFER_ACTION = "asset.transfer";
export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

export const INTENT_TYPED_DATA_TYPES = {
  Asset: [
    { name: "kind", type: "string" },
    { name: "contract", type: "string" },
    { name: "symbol", type: "string" },
    { name: "decimals", type: "uint16" }
  ],
  ReplayScope: [
    { name: "domain", type: "string" },
    { name: "chainId", type: "uint256" },
    { name: "account", type: "string" },
    { name: "verifyingContract", type: "string" }
  ],
  Display: [
    { name: "title", type: "string" },
    { name: "body", type: "string" },
    { name: "criticalFields", type: "string[]" }
  ],
  Intent: [
    { name: "version", type: "string" },
    { name: "intentId", type: "string" },
    { name: "appDomain", type: "string" },
    { name: "subject", type: "string" },
    { name: "actionType", type: "string" },
    { name: "chainId", type: "uint256" },
    { name: "verifyingContract", type: "string" },
    { name: "asset", type: "Asset" },
    { name: "amount", type: "uint256" },
    { name: "destination", type: "address" },
    { name: "nonce", type: "string" },
    { name: "createdAt", type: "string" },
    { name: "expiresAt", type: "string" },
    { name: "replayScope", type: "ReplayScope" },
    { name: "display", type: "Display" }
  ]
};

