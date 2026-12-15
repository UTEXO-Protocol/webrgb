/**
 * An in-memory `window.rgb` for building and testing a dApp without a wallet
 * installed. It enforces the same rules a real provider does — `NOT_ENABLED`
 * before `enable()`, `METHOD_NOT_SUPPORTED` for anything absent from
 * `getInfo().methods` — so code written against it works against a wallet.
 */

import type {
  RgbAsset,
  RgbEvent,
  RgbBurnAssetArgs,
  RgbBurnAssetResult,
  RgbGetConsignmentArgs,
  RgbGetConsignmentResult,
  RgbGetReceivedMintArgs,
  RgbMethod,
  RgbProtocol,
  RgbProvider,
  RgbProviderInfo,
  RgbReceivedMint,
  RgbTransfer,
} from "./index.js";

export interface MockProviderOptions {
  network?: string;
  /** Default `"RGB_L1"`. `"RGB_LN"` adds the Lightning methods. */
  protocol?: RgbProtocol;
  /** `getInfo().ready`. Default `true`. */
  ready?: boolean;
  /** Override the served method list; by default it follows `protocol`. */
  methods?: RgbMethod[];
  /** `false` makes `enable()` reject with `USER_REJECTED`. Default `true`. */
  autoEnable?: boolean;
  /** Make every confirmation-gated call reject with `USER_REJECTED`. */
  rejectConfirmations?: boolean;
  /**
   * Fixture for `getReceivedMint`, which the mock then lists in `methods`. It
   * runs after the access and invoice checks; the mock cannot validate a real
   * consignment.
   */
  getReceivedMint?: (args: RgbGetReceivedMintArgs) => Promise<RgbReceivedMint | null>;
  /**
   * Fixture for `burnAsset`, which the mock then lists in `methods`. It runs
   * after the argument checks and the confirmation; the mock cannot burn.
   */
  burnAsset?: (args: RgbBurnAssetArgs) => Promise<RgbBurnAssetResult>;
  /** Fixture for `getConsignment`, listed in `methods` when set. Runs after the confirmation. */
  getConsignment?: (args: RgbGetConsignmentArgs) => Promise<RgbGetConsignmentResult>;
  /** Assets the wallet starts with. Balances default to 0. */
  assets?: Array<RgbAsset & { balance?: number }>;
  /** Delay every call by this many milliseconds, to shake out missing awaits. */
  latencyMs?: number;
  /**
   * The fewest confirmations `blindReceive` will accept; a lower request is
   * raised to it. Default `1`. The KaleidoSwap extension uses `3`.
   */
  minConfirmationsFloor?: number;
  /**
   * Free colorable UTXOs the wallet starts with. Default `5`; each blinded
   * receive reserves one, and at `0` `blindReceive` rejects with
   * `NO_AVAILABLE_UTXOS` until `createUtxos` adds more.
   */
  freeColorableUtxos?: number;
  /** Uncolored sats `createUtxos` spends from. Default `100000`. */
  vanillaSats?: number;
}

/**
 * The mock's stand-in for a PSBT — it cannot sign Bitcoin. `signPsbt` takes
 * {@link mockPsbt}'s output and rejects with `UNSAFE_PSBT` when an input it
 * owns is `colored`.
 */
export interface MockPsbt {
  inputs: Array<{ mine: boolean; colored?: boolean; signed?: boolean }>;
  outputs?: Array<{ address: string; amount: number }>;
  fee?: number;
  finalized?: boolean;
}

export interface MockCall {
  method: RgbMethod;
  args: unknown[];
}

export interface MockRgbProvider extends RgbProvider {
  /** Every call made, in order — assert against this in tests. */
  readonly calls: readonly MockCall[];
  /** Push an event to the page's listeners. */
  emit(event: RgbEvent, transfer: RgbTransfer): void;
  /** Move a transfer to `Settled` and emit `transferSettled`. */
  settle(transferId: string | number): void;
  /** Back to a fresh, un-enabled provider; keeps the assets and options. */
  reset(): void;
}

/** Encode a {@link MockPsbt} as the base64 string the mock's `signPsbt` reads. */
export declare function mockPsbt(spec: MockPsbt): string;

export declare function createMockProvider(options?: MockProviderOptions): MockRgbProvider;

export interface InstallMockProviderResult {
  provider: MockRgbProvider;
  info: RgbProviderInfo;
  /** Remove `window.rgb` and stop answering discovery. */
  uninstall(): void;
}

/**
 * Put a mock on `window.rgb`, announce it and fire `rgb:ready`, so
 * `requestProvider()` and `listProviders()` find it like a real wallet.
 * Throws outside a browser-like environment.
 */
export declare function installMockProvider(
  options?: MockProviderOptions & { info?: Partial<RgbProviderInfo> },
): InstallMockProviderResult;
