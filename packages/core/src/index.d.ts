export type Hex = `0x${string}`;

export type IntentVersion = "0.1";
export type IntentActionType = "asset.transfer";
export type IntentAssetKind = "native" | "erc20";

export type IntentAsset = {
  kind: IntentAssetKind;
  contract?: string;
  symbol?: string;
  decimals?: number;
};

export type IntentDisplay = {
  title: string;
  body: string;
  criticalFields: string[];
};

export type IntentReplayScope = {
  domain: string;
  chainId: string;
  account?: string;
  verifyingContract?: string;
};

export type Intent = {
  version: IntentVersion;
  intentId: string;
  domain: string;
  subject: string;
  actionType: IntentActionType;
  chainId: string;
  verifyingContract?: string;
  asset: IntentAsset;
  amount: string;
  destination: string;
  nonce: string;
  createdAt: string;
  expiresAt: string;
  replayScope: IntentReplayScope;
  display: IntentDisplay;
};

export type IntentPolicyContext = {
  policyId?: string;
  maxAmount?: string;
  allowedChainIds?: string[];
  allowedAssetContracts?: string[];
  destinationAllowlist?: string[];
  destinationBlocklist?: string[];
  requireFreshNonce?: boolean;
  now?: string;
};

export type ValidationIssue = {
  path: string;
  message: string;
};

export type ValidationResult =
  | {
      ok: true;
      intent: Intent;
    }
  | {
      ok: false;
      errors: ValidationIssue[];
    };

export type Eip712Field = {
  name: string;
  type: string;
};

export type Eip712Types = Record<string, Eip712Field[]>;

export type Eip712Intent = {
  domain: {
    name: "IntentGuard";
    version: IntentVersion;
    chainId: number;
    verifyingContract?: string;
  };
  types: Eip712Types;
  primaryType: "Intent";
  message: {
    version: IntentVersion;
    intentId: string;
    appDomain: string;
    subject: string;
    actionType: IntentActionType;
    chainId: string;
    verifyingContract: string;
    asset: {
      kind: IntentAssetKind;
      contract: string;
      symbol: string;
      decimals: number;
    };
    amount: string;
    destination: string;
    nonce: string;
    createdAt: string;
    expiresAt: string;
    replayScope: {
      domain: string;
      chainId: string;
      account: string;
      verifyingContract: string;
    };
    display: IntentDisplay;
  };
};

export class IntentValidationError extends Error {
  readonly issues: ValidationIssue[];
  constructor(issues: ValidationIssue[]);
}

export const INTENT_VERSION: IntentVersion;
export const ASSET_TRANSFER_ACTION: IntentActionType;
export const ZERO_ADDRESS: "0x0000000000000000000000000000000000000000";
export const INTENT_TYPED_DATA_TYPES: Eip712Types;

export function canonicalizeIntent(input: unknown): string;
export function validateIntent(input: unknown): ValidationResult;
export function assertValidIntent(input: unknown): void;
export function isAddress(value: unknown): value is string;
export function normalizeAddress(value: string): string;
export function toEip712Intent(input: unknown): Eip712Intent;
export function hashIntent(input: unknown): Hex;
export function hashTypedData(typedData: Eip712Intent): Hex;
export function hashStruct(primaryType: string, data: unknown, types: Eip712Types): Hex;
export function encodeType(primaryType: string, types: Eip712Types): string;
export function keccak256(input: string | Uint8Array): Hex;
export function bytesToHex(bytes: Uint8Array): Hex;
export function hexToBytes(hex: string): Uint8Array;
export function concatBytes(chunks: Uint8Array[]): Uint8Array;
export function utf8Bytes(value: string): Uint8Array;

