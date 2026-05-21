import { hashTypedData, toEip712Intent } from "./eip712.js";

export function hashIntent(input) {
  return hashTypedData(toEip712Intent(input));
}

