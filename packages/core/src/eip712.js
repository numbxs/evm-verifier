import {
  INTENT_TYPED_DATA_TYPES,
  ZERO_ADDRESS
} from "./types.js";
import { IntentValidationError } from "./errors.js";
import { concatBytes, hexToBytes, keccak256, utf8Bytes } from "./keccak.js";
import { normalizeAddress, validateIntent } from "./validation.js";

export function toEip712Intent(input) {
  const validation = validateIntent(input);

  if (!validation.ok) {
    throw new IntentValidationError(validation.errors);
  }

  return buildEip712Intent(validation.intent);
}

export function hashTypedData(typedData) {
  const domainTypes = getDomainTypes(typedData.domain);
  const domainSeparator = hashStruct("EIP712Domain", typedData.domain, {
    EIP712Domain: domainTypes
  });
  const messageHash = hashStruct(typedData.primaryType, typedData.message, typedData.types);

  return keccak256(concatBytes([new Uint8Array([0x19, 0x01]), hexToBytes(domainSeparator), hexToBytes(messageHash)]));
}

export function hashStruct(primaryType, data, types) {
  const fields = types[primaryType];

  if (!fields) {
    throw new Error(`Unknown EIP-712 type: ${primaryType}`);
  }

  const encodedFields = fields.map((field) => encodeValue(field.type, data[field.name], types));
  return keccak256(concatBytes([hashType(primaryType, types), ...encodedFields]));
}

export function encodeType(primaryType, types) {
  const dependencies = [...findTypeDependencies(primaryType, types)]
    .filter((dependency) => dependency !== primaryType)
    .sort();

  return [primaryType, ...dependencies].map((typeName) => encodeTypeDeclaration(typeName, types)).join("");
}

function buildEip712Intent(intent) {
  const verifyingContract = normalizeOptionalAddress(intent.verifyingContract);
  const replayVerifyingContract = normalizeOptionalAddress(intent.replayScope.verifyingContract);

  return {
    domain: {
      name: "IntentGuard",
      version: intent.version,
      chainId: Number(intent.chainId),
      ...(verifyingContract ? { verifyingContract } : {})
    },
    types: INTENT_TYPED_DATA_TYPES,
    primaryType: "Intent",
    message: {
      version: intent.version,
      intentId: intent.intentId,
      appDomain: intent.domain,
      subject: intent.subject,
      actionType: intent.actionType,
      chainId: intent.chainId,
      verifyingContract: verifyingContract ?? "",
      asset: {
        kind: intent.asset.kind,
        contract: normalizeOptionalAddress(intent.asset.contract) ?? "",
        symbol: intent.asset.symbol ?? "",
        decimals: intent.asset.decimals ?? 0
      },
      amount: intent.amount,
      destination: normalizeAddress(intent.destination),
      nonce: intent.nonce,
      createdAt: intent.createdAt,
      expiresAt: intent.expiresAt,
      replayScope: {
        domain: intent.replayScope.domain,
        chainId: intent.replayScope.chainId,
        account: normalizeOptionalAddress(intent.replayScope.account) ?? "",
        verifyingContract: replayVerifyingContract ?? ""
      },
      display: {
        title: intent.display.title,
        body: intent.display.body,
        criticalFields: [...intent.display.criticalFields]
      }
    }
  };
}

function getDomainTypes(domain) {
  const fields = [
    { name: "name", type: "string" },
    { name: "version", type: "string" },
    { name: "chainId", type: "uint256" }
  ];

  if (domain.verifyingContract !== undefined) {
    fields.push({ name: "verifyingContract", type: "address" });
  }

  return fields;
}

function hashType(primaryType, types) {
  return hexToBytes(keccak256(utf8Bytes(encodeType(primaryType, types))));
}

function encodeTypeDeclaration(typeName, types) {
  const fields = types[typeName];

  if (!fields) {
    throw new Error(`Unknown EIP-712 type: ${typeName}`);
  }

  return `${typeName}(${fields.map((field) => `${field.type} ${field.name}`).join(",")})`;
}

function findTypeDependencies(typeName, types, found = new Set()) {
  if (found.has(typeName)) {
    return found;
  }

  found.add(typeName);

  for (const field of types[typeName] ?? []) {
    const baseType = getBaseType(field.type);

    if (types[baseType]) {
      findTypeDependencies(baseType, types, found);
    }
  }

  return found;
}

function getBaseType(type) {
  return type.endsWith("[]") ? type.slice(0, -2) : type;
}

function encodeValue(type, value, types) {
  if (type.endsWith("[]")) {
    if (!Array.isArray(value)) {
      throw new Error(`Expected array for EIP-712 field type ${type}`);
    }

    const baseType = type.slice(0, -2);
    return hexToBytes(keccak256(concatBytes(value.map((item) => encodeValue(baseType, item, types)))));
  }

  if (types[type]) {
    return hexToBytes(hashStruct(type, value, types));
  }

  if (type === "string") {
    return hexToBytes(keccak256(utf8Bytes(String(value))));
  }

  if (type === "address") {
    return encodeAddress(value);
  }

  if (/^uint(?:8|16|32|64|128|256)?$/.test(type)) {
    return encodeUint(value, type);
  }

  throw new Error(`Unsupported EIP-712 field type: ${type}`);
}

function encodeAddress(value) {
  const address = normalizeAddress(value || ZERO_ADDRESS);
  const bytes = hexToBytes(address);
  const output = new Uint8Array(32);
  output.set(bytes, 12);
  return output;
}

function encodeUint(value, type) {
  const bitWidth = type === "uint" ? 256 : Number(type.slice(4));
  const number = parseUint(value);
  const max = 1n << BigInt(bitWidth);

  if (number < 0n || number >= max) {
    throw new Error(`${value} is out of range for ${type}`);
  }

  const output = new Uint8Array(32);
  let remaining = number;

  for (let index = 31; index >= 0; index -= 1) {
    output[index] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }

  return output;
}

function parseUint(value) {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new Error(`Invalid uint value: ${value}`);
    }

    return BigInt(value);
  }

  if (typeof value === "bigint") {
    return value;
  }

  if (typeof value === "string" && /^[0-9]+$/.test(value)) {
    return BigInt(value);
  }

  throw new Error(`Invalid uint value: ${value}`);
}

function normalizeOptionalAddress(address) {
  return address ? normalizeAddress(address) : undefined;
}

