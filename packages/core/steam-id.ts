const INDIVIDUAL_BASE = 0x0110000100000000n;
const ACCOUNT_MAX = 0xffffffffn;

/** Parses a SteamID64 of an individual account. */
export function parseSteamId(text: string): bigint | undefined {
  const digits = text.trim();
  if (!/^\d{17}$/.test(digits)) return undefined;
  const id = BigInt(digits);
  const account = id - INDIVIDUAL_BASE;
  return account >= 1n && account <= ACCOUNT_MAX ? id : undefined;
}
