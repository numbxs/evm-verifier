# Intent Schema v0

The first schema supports one action type: `asset.transfer`.

Required top-level fields:

- `version`: must be `"0.1"`
- `intentId`: unique identifier for this intent
- `domain`: application or relying-party domain
- `subject`: expected authorizing subject
- `actionType`: must be `"asset.transfer"`
- `chainId`: positive integer string
- `asset`: native or ERC-20 asset object
- `amount`: positive integer string in smallest units
- `destination`: EVM destination address
- `nonce`: single-use replay value
- `createdAt`: ISO timestamp
- `expiresAt`: ISO timestamp after `createdAt`
- `replayScope`: domain, chain, account, and verifying-contract scope
- `display`: title, body, and critical fields shown to the user

Optional top-level field:

- `verifyingContract`: EVM contract address used for EIP-712 domain separation and later execution checks

## Display binding

The display is security-critical. `display.title`, `display.body`, and `display.criticalFields` are included in the typed message that produces the intent hash. If the displayed text changes, the hash changes.

## Asset object

Native assets use:

```json
{
  "kind": "native",
  "symbol": "ETH",
  "decimals": 18
}
```

ERC-20 assets use:

```json
{
  "kind": "erc20",
  "contract": "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  "symbol": "USDC",
  "decimals": 6
}
```

