import { ASSET_TRANSFER_ACTION, INTENT_VERSION } from "./types.js";
import { IntentValidationError } from "./errors.js";

const TOP_LEVEL_KEYS = [
  "version",
  "intentId",
  "domain",
  "subject",
  "actionType",
  "chainId",
  "verifyingContract",
  "asset",
  "amount",
  "destination",
  "nonce",
  "createdAt",
  "expiresAt",
  "replayScope",
  "display"
];

const ASSET_KEYS = ["kind", "contract", "symbol", "decimals"];
const REPLAY_SCOPE_KEYS = ["domain", "chainId", "account", "verifyingContract"];
const DISPLAY_KEYS = ["title", "body", "criticalFields"];
const POSITIVE_INTEGER = /^[1-9]\d*$/;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

export function validateIntent(input) {
  const errors = [];

  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [{ path: "$", message: "expected an object" }]
    };
  }

  rejectUnknownKeys(input, "$", TOP_LEVEL_KEYS, errors);
  requireLiteral(input.version, "$.version", INTENT_VERSION, errors);
  requireNonEmptyString(input.intentId, "$.intentId", errors);
  requireNonEmptyString(input.domain, "$.domain", errors);
  requireNonEmptyString(input.subject, "$.subject", errors);
  requireLiteral(input.actionType, "$.actionType", ASSET_TRANSFER_ACTION, errors);
  requirePositiveIntegerString(input.chainId, "$.chainId", errors);
  requirePositiveIntegerString(input.amount, "$.amount", errors);
  requireNonEmptyString(input.nonce, "$.nonce", errors);
  requireIsoTimestamp(input.createdAt, "$.createdAt", errors);
  requireIsoTimestamp(input.expiresAt, "$.expiresAt", errors);
  requireAddress(input.destination, "$.destination", errors);

  if (input.verifyingContract !== undefined) {
    requireAddress(input.verifyingContract, "$.verifyingContract", errors);
  }

  validateAsset(input.asset, errors);
  validateReplayScope(input.replayScope, input, errors);
  validateDisplay(input.display, errors);
  validateExpiry(input.createdAt, input.expiresAt, errors);
  validateSafeChainId(input.chainId, "$.chainId", errors);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    intent: input
  };
}

export function assertValidIntent(input) {
  const result = validateIntent(input);

  if (!result.ok) {
    throw new IntentValidationError(result.errors);
  }
}

export function isAddress(value) {
  return typeof value === "string" && EVM_ADDRESS.test(value);
}

export function normalizeAddress(value) {
  if (!isAddress(value)) {
    throw new Error(`Invalid EVM address: ${value}`);
  }

  return value.toLowerCase();
}

function validateAsset(input, errors) {
  if (!isRecord(input)) {
    errors.push({ path: "$.asset", message: "expected an object" });
    return;
  }

  rejectUnknownKeys(input, "$.asset", ASSET_KEYS, errors);

  if (input.kind !== "native" && input.kind !== "erc20") {
    errors.push({ path: "$.asset.kind", message: 'expected "native" or "erc20"' });
  }

  if (input.kind === "erc20") {
    requireAddress(input.contract, "$.asset.contract", errors);
    requireNonEmptyString(input.symbol, "$.asset.symbol", errors);
    requireDecimals(input.decimals, "$.asset.decimals", errors);
  }

  if (input.kind === "native") {
    if (input.contract !== undefined) {
      errors.push({ path: "$.asset.contract", message: "native assets must not set contract" });
    }

    if (input.symbol !== undefined) {
      requireNonEmptyString(input.symbol, "$.asset.symbol", errors);
    }

    if (input.decimals !== undefined) {
      requireDecimals(input.decimals, "$.asset.decimals", errors);
    }
  }
}

function validateReplayScope(input, root, errors) {
  if (!isRecord(input)) {
    errors.push({ path: "$.replayScope", message: "expected an object" });
    return;
  }

  rejectUnknownKeys(input, "$.replayScope", REPLAY_SCOPE_KEYS, errors);
  requireNonEmptyString(input.domain, "$.replayScope.domain", errors);
  requirePositiveIntegerString(input.chainId, "$.replayScope.chainId", errors);
  validateSafeChainId(input.chainId, "$.replayScope.chainId", errors);

  if (input.account !== undefined) {
    requireAddress(input.account, "$.replayScope.account", errors);
  }

  if (input.verifyingContract !== undefined) {
    requireAddress(input.verifyingContract, "$.replayScope.verifyingContract", errors);
  }

  if (typeof input.domain === "string" && typeof root.domain === "string" && input.domain !== root.domain) {
    errors.push({ path: "$.replayScope.domain", message: "must match $.domain" });
  }

  if (typeof input.chainId === "string" && typeof root.chainId === "string" && input.chainId !== root.chainId) {
    errors.push({ path: "$.replayScope.chainId", message: "must match $.chainId" });
  }
}

function validateDisplay(input, errors) {
  if (!isRecord(input)) {
    errors.push({ path: "$.display", message: "expected an object" });
    return;
  }

  rejectUnknownKeys(input, "$.display", DISPLAY_KEYS, errors);
  requireNonEmptyString(input.title, "$.display.title", errors);
  requireNonEmptyString(input.body, "$.display.body", errors);

  if (!Array.isArray(input.criticalFields)) {
    errors.push({ path: "$.display.criticalFields", message: "expected an array" });
    return;
  }

  if (input.criticalFields.length === 0) {
    errors.push({ path: "$.display.criticalFields", message: "must contain at least one field" });
  }

  input.criticalFields.forEach((field, index) => {
    requireNonEmptyString(field, `$.display.criticalFields[${index}]`, errors);
  });
}

function validateExpiry(createdAt, expiresAt, errors) {
  if (typeof createdAt !== "string" || typeof expiresAt !== "string") {
    return;
  }

  const createdMs = Date.parse(createdAt);
  const expiresMs = Date.parse(expiresAt);

  if (Number.isNaN(createdMs) || Number.isNaN(expiresMs)) {
    return;
  }

  if (expiresMs <= createdMs) {
    errors.push({ path: "$.expiresAt", message: "must be after $.createdAt" });
  }
}

function rejectUnknownKeys(input, path, allowed, errors) {
  const allowedSet = new Set(allowed);

  for (const key of Object.keys(input)) {
    if (!allowedSet.has(key)) {
      errors.push({ path: `${path}.${key}`, message: "unknown field" });
    }
  }
}

function requireLiteral(value, path, expected, errors) {
  if (value !== expected) {
    errors.push({ path, message: `expected "${expected}"` });
  }
}

function requireNonEmptyString(value, path, errors) {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push({ path, message: "expected a non-empty string" });
  }
}

function requirePositiveIntegerString(value, path, errors) {
  if (typeof value !== "string" || !POSITIVE_INTEGER.test(value)) {
    errors.push({ path, message: "expected a positive integer string" });
  }
}

function requireIsoTimestamp(value, path, errors) {
  if (typeof value !== "string" || !ISO_UTC.test(value) || Number.isNaN(Date.parse(value))) {
    errors.push({ path, message: "expected an ISO UTC timestamp" });
  }
}

function requireAddress(value, path, errors) {
  if (!isAddress(value)) {
    errors.push({ path, message: "expected an EVM address" });
  }
}

function requireDecimals(value, path, errors) {
  if (!Number.isInteger(value) || value < 0 || value > 255) {
    errors.push({ path, message: "expected an integer from 0 to 255" });
  }
}

function validateSafeChainId(value, path, errors) {
  if (typeof value !== "string" || !POSITIVE_INTEGER.test(value)) {
    return;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed)) {
    errors.push({ path, message: "must be a safe JavaScript integer for EIP-712 domain output" });
  }
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

