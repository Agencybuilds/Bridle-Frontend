import { Networks } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assertSigningNetwork,
  EXPECTED_NETWORK_NAME,
  isExpectedNetwork,
  NetworkMismatchError,
  networkMismatchMessage,
  networkName,
} from "./network";

const CUSTOM = "My private net ; 2026";

const mismatch = (wallet: string, expected: string) =>
  `Freighter is set to ${wallet}, but this dashboard is set up for ${expected}. Nothing was signed. Switch Freighter to ${expected}, then try again.`;

describe("networkName", () => {
  it("names the well-known networks from their passphrases", () => {
    expect(networkName(Networks.PUBLIC)).toBe("MAINNET");
    expect(networkName(Networks.TESTNET)).toBe("TESTNET");
    expect(networkName(Networks.FUTURENET)).toBe("FUTURENET");
  });

  it.each([
    CUSTOM,
    "",
    `${Networks.TESTNET} `,
    Networks.PUBLIC.toLowerCase(),
    null,
    undefined,
  ])("never guesses for %j", (passphrase) => {
    expect(networkName(passphrase)).toBe("CUSTOM NETWORK");
  });
});

describe("configured network (defaults to testnet)", () => {
  it("is testnet in tests and .env.example", () => {
    expect(EXPECTED_NETWORK_NAME).toBe("TESTNET");
    expect(isExpectedNetwork(Networks.TESTNET)).toBe(true);
  });

  it.each([Networks.PUBLIC, Networks.FUTURENET, CUSTOM, "", null, undefined])(
    "rejects %j",
    (passphrase) => {
      expect(isExpectedNetwork(passphrase)).toBe(false);
    },
  );
});

describe("networkMismatchMessage", () => {
  it.each([
    [Networks.PUBLIC, "MAINNET"],
    [Networks.FUTURENET, "FUTURENET"],
    [CUSTOM, "CUSTOM NETWORK"],
    [null, "CUSTOM NETWORK"],
    [undefined, "CUSTOM NETWORK"],
  ])("names both networks and the next step for %j", (passphrase, label) => {
    expect(networkMismatchMessage(passphrase)).toBe(mismatch(label, "TESTNET"));
  });
});

describe("assertSigningNetwork", () => {
  it("passes when wallet and envelope are both on the configured network", () => {
    expect(() =>
      assertSigningNetwork({
        walletPassphrase: Networks.TESTNET,
        envelopePassphrase: Networks.TESTNET,
      }),
    ).not.toThrow();
  });

  it.each([Networks.PUBLIC, Networks.FUTURENET, CUSTOM, null, undefined])(
    "blocks a wallet on %j",
    (walletPassphrase) => {
      expect(() =>
        assertSigningNetwork({
          walletPassphrase,
          envelopePassphrase: Networks.TESTNET,
        }),
      ).toThrow(NetworkMismatchError);
    },
  );

  it.each([Networks.PUBLIC, Networks.FUTURENET, CUSTOM, ""])(
    "blocks an envelope built for %j",
    (envelopePassphrase) => {
      expect(() =>
        assertSigningNetwork({
          walletPassphrase: Networks.TESTNET,
          envelopePassphrase,
        }),
      ).toThrow(NetworkMismatchError);
    },
  );
});

describe("configured from VITE_STELLAR_NETWORK_PASSPHRASE", () => {
  async function load(passphrase: string) {
    vi.stubEnv("VITE_STELLAR_NETWORK_PASSPHRASE", passphrase);
    vi.resetModules();
    return import("./network");
  }

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("accepts only the configured custom network", async () => {
    const network = await load(CUSTOM);
    expect(network.EXPECTED_NETWORK_NAME).toBe("CUSTOM NETWORK");
    expect(network.isExpectedNetwork(CUSTOM)).toBe(true);
    expect(network.isExpectedNetwork(Networks.TESTNET)).toBe(false);
    expect(() =>
      network.assertSigningNetwork({
        walletPassphrase: CUSTOM,
        envelopePassphrase: CUSTOM,
      }),
    ).not.toThrow();
  });

  it('says "a different network" when both are custom', async () => {
    const network = await load(CUSTOM);
    expect(network.networkMismatchMessage("Another private net")).toBe(
      mismatch("a different network", "CUSTOM NETWORK"),
    );
  });

  it("falls back to testnet when the setting is empty", async () => {
    const network = await load("");
    expect(network.EXPECTED_NETWORK_PASSPHRASE).toBe(Networks.TESTNET);
  });
});
