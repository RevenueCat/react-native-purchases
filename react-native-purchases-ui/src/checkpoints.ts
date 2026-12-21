import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import {
  type CustomerInfo,
  type PurchasesEntitlementInfo,
  type PurchasesOffering,
  type PurchasesStoreProduct,
} from '@revenuecat/purchases-typescript-internal';
import { CustomVariableValue, convertCustomVariablesToNativeMap, type CustomVariables } from './customVariables';
import { shouldUsePreviewAPIMode } from './utils/environment';

/**
 * How the SDK presents the flow selected by a checkpoint.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export enum FLOW_PRESENTATION_MODE {
  DEFAULT = 'DEFAULT',
  MODAL_FULL_SCREEN = 'MODAL_FULL_SCREEN',
  MODAL_SHEET = 'MODAL_SHEET',
}

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface ObtainedEntitlement {
  entitlementInfo: PurchasesEntitlementInfo;
}

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface ObtainedProduct {
  product: PurchasesStoreProduct;
}

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface FlowResult {
  obtainedEntitlements: ObtainedEntitlement[];
  obtainedProducts: ObtainedProduct[];
}

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface CheckpointResult {
  /** Null when the checkpoint had nothing to present. */
  flow: FlowResult | null;
  /** Customer information after passing the checkpoint. */
  customer: CustomerInfo;
}

/**
 * Returns whether the exact entitlement identifier is active in the result's customer snapshot,
 * whether it was already held before the checkpoint or acquired during it.
 * Does not refresh customer information or inspect the flow's obtained entitlements.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export function hasEntitlement(result: CheckpointResult, entitlementIdentifier: string): boolean {
  return Object.prototype.hasOwnProperty.call(result.customer.entitlements.active, entitlementIdentifier);
}

/**
 * What kind of failure the native SDK needs an error dialog for.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export type CheckpointErrorKind = 'flowCouldNotBeShown' | 'flowActionFailed' | 'flowResultSyncFailed';

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface CheckpointError {
  kind: CheckpointErrorKind;
  code: number;
  message: string;
}

/**
 * The content of the native error dialog.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export interface CheckpointErrorDialog {
  message: string;
  primaryButtonTitle: string;
}

/**
 * What to do with a checkpoint error. The SDK owns dialog presentation and acknowledgement.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export type CheckpointErrorDialogOutcome =
  | { type: 'show'; dialog: CheckpointErrorDialog }
  | { type: 'useDefault' }
  | { type: 'suppress' };

/**
 * Chooses how the SDK handles a checkpoint error, including synchronization errors after a custom
 * paywall presenter completes. The SDK waits for a returned promise to settle. Throwing, rejecting,
 * or returning an invalid outcome uses the SDK's default dialog.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export type CheckpointErrorDialogFactory = (
  error: CheckpointError,
) => CheckpointErrorDialogOutcome | Promise<CheckpointErrorDialogOutcome>;

/**
 * How an app-owned checkpoint paywall presentation ended.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export enum PAYWALL_PRESENTATION_RESULT {
  /** The user continued. Permit checkpoint continuation after purchase synchronization. */
  CONTINUED = 'CONTINUED',
  /** The user closed the paywall. Permit checkpoint continuation after purchase synchronization. */
  CLOSED = 'CLOSED',
  /** The user navigated back. Stop the checkpoint without calling `onPassed`. */
  NAVIGATED_BACK = 'NAVIGATED_BACK',
}

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface PaywallPresentationParams {
  checkpointIdentifier: string;
  customVariables: CustomVariables;
  presentationMode: FLOW_PRESENTATION_MODE;
  offering: PurchasesOffering;
}

/**
 * Presents a checkpoint-selected offering. Dismiss the app-owned UI, then call completion.
 * Throwing or rejecting a returned promise reports NAVIGATED_BACK. Resolving a promise alone
 * does not complete presentation; the completion callback determines the outcome.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export type PaywallPresenter = (
  params: PaywallPresentationParams,
  completion: (result: PAYWALL_PRESENTATION_RESULT) => void,
) => void | Promise<void>;

type NativeCheckpointErrorDialogOutcome =
  | { type: 'show'; dialog: { message: string; buttonTitle: string } }
  | { type: 'useDefault' }
  | { type: 'suppress' };

/** @experimental This API is experimental and may be changed or removed in a future release. */
export interface CheckpointParams {
  customVariables?: CustomVariables;
  presentationMode?: FLOW_PRESENTATION_MODE;
  /**
   * Overrides the global factory. Omit or pass `undefined` to inherit it.
   */
  errorDialogFactory?: CheckpointErrorDialogFactory | undefined;
  /** Overrides the global presenter. Use `undefined` for the global default or `null` for the SDK presenter. */
  paywallPresenter?: PaywallPresenter | null;
}

const PASSED_EVENT = 'Checkpoints-onPassed';
const ERROR_DIALOG_REQUESTED_EVENT = 'Checkpoints-onErrorDialogRequested';
const ERROR_EVENT = 'Checkpoints-onError';
const PRESENT_PAYWALL_EVENT = 'Checkpoints-onPaywallPresentation';

type CheckpointEvents = {
  [PASSED_EVENT]: [{ callId: string; result: CheckpointResult }];
  [ERROR_EVENT]: [{ callId: string }];
  [ERROR_DIALOG_REQUESTED_EVENT]: [{ callId: string; requestId: string; error: CheckpointError }];
  [PRESENT_PAYWALL_EVENT]: [{
    callId: string;
    requestId: string;
    params: Omit<PaywallPresentationParams, 'customVariables'> & { customVariables?: Record<string, unknown> | null };
  }];
};

let nextCallId = 0;
const callIdPrefix = `${Date.now()}-${Math.random()}`;
let globalPaywallPresenter: PaywallPresenter | null = null;
let globalErrorDialogFactory: CheckpointErrorDialogFactory | null = null;

function nativeCheckpoints() {
  if (shouldUsePreviewAPIMode() || (Platform.OS !== 'ios' && Platform.OS !== 'android')) {
    throw new Error('[RevenueCatUI] Checkpoints require a native iOS or Android development build.');
  }
  if (Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 15) {
    throw new Error('[RevenueCatUI] Checkpoints require iOS 15 or later.');
  }
  const native = NativeModules.RNCheckpoints;
  if (!native) {
    throw new Error('[RevenueCatUI] Checkpoint native module not found. Rebuild your app after installing react-native-purchases-ui.');
  }
  return native;
}

function toErrorDialogOutcome(value: unknown): CheckpointErrorDialogOutcome {
  if (typeof value === 'object' && value !== null) {
    const outcome = value as { type?: unknown; dialog?: unknown };
    if (outcome.type === 'useDefault' || outcome.type === 'suppress') {
      return { type: outcome.type };
    }
    if (outcome.type === 'show' && typeof outcome.dialog === 'object' && outcome.dialog !== null) {
      const { message, primaryButtonTitle } = outcome.dialog as Partial<CheckpointErrorDialog>;
      if (typeof message === 'string' && message.length > 0 &&
          typeof primaryButtonTitle === 'string' && primaryButtonTitle.length > 0) {
        return { type: 'show', dialog: { message, primaryButtonTitle } };
      }
    }
  }
  throw new Error('errorDialogFactory must return a show outcome with non-empty message and primaryButtonTitle, useDefault, or suppress.');
}

function toNativeErrorDialogOutcome(outcome: CheckpointErrorDialogOutcome): NativeCheckpointErrorDialogOutcome {
  if (outcome.type !== 'show') {
    return outcome;
  }
  return {
    type: 'show',
    dialog: { message: outcome.dialog.message, buttonTitle: outcome.dialog.primaryButtonTitle },
  };
}

/**
 * Calls onPassed only when the app can continue past the checkpoint. It is not called when
 * the user backs out, a blocking error occurs, or another checkpoint owns presentation.
 * Requires iOS 15+ or Android and a native development build, including when using Expo.
 * Not supported in Expo Go, Preview API Mode, or on Web.
 *
 * Returns a function that removes the callback. Call it when the owning screen unmounts;
 * cleanup cancels custom presentation if its handler has not run yet. Already shown UI stays
 * open; dismiss it and call its presentation completion as usual.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export function checkpoint(
  identifier: string,
  onPassed: (result: CheckpointResult) => void,
  params: CheckpointParams = {},
): () => void {
  const native = nativeCheckpoints();
  const callId = `${callIdPrefix}-${++nextCallId}`;
  const paywallPresenter = params.paywallPresenter === undefined ? globalPaywallPresenter : params.paywallPresenter;
  const errorDialogFactory = params.errorDialogFactory ?? globalErrorDialogFactory;
  const hasErrorDialogFactory = errorDialogFactory != null;
  const emitter = new NativeEventEmitter<CheckpointEvents>(native);
  let isCallbackActive = true;
  let detached = false;
  let activePaywallRequestId: string | null = null;
  const subscriptions: Array<{ remove: () => void }> = [];
  const removeSubscriptions = () => subscriptions.splice(0).forEach(subscription => subscription.remove());

  subscriptions.push(emitter.addListener(PASSED_EVENT, event => {
    if (event.callId !== callId) {
      return;
    }
    removeSubscriptions();
    if (isCallbackActive) {
      onPassed(event.result);
    }
  }));
  subscriptions.push(emitter.addListener(ERROR_EVENT, event => {
    if (event.callId === callId) {
      removeSubscriptions();
    }
  }));
  if (hasErrorDialogFactory) {
    subscriptions.push(emitter.addListener(ERROR_DIALOG_REQUESTED_EVENT, async event => {
      if (event.callId !== callId) {
        return;
      }
      let outcome: CheckpointErrorDialogOutcome = { type: 'useDefault' };
      try {
        outcome = toErrorDialogOutcome(await errorDialogFactory(event.error));
      } catch (error) {
        // tslint:disable-next-line:no-console
        console.warn('[RevenueCatUI] Using the default checkpoint error dialog because errorDialogFactory failed:', error);
      }
      if (!detached) {
        native.resolveErrorDialog(event.requestId, toNativeErrorDialogOutcome(outcome));
      }
    }));
  }
  if (paywallPresenter) {
    subscriptions.push(emitter.addListener(PRESENT_PAYWALL_EVENT, event => {
      if (event.callId !== callId) {
        return;
      }
      activePaywallRequestId = event.requestId;
      let didComplete = false;
      const customVariables: CustomVariables = {};
      Object.entries(event.params.customVariables ?? {}).forEach(([key, value]) => {
        if (typeof value === 'string') {
          customVariables[key] = CustomVariableValue.string(value);
        } else if (typeof value === 'number') {
          customVariables[key] = CustomVariableValue.number(value);
        } else if (typeof value === 'boolean') {
          customVariables[key] = CustomVariableValue.boolean(value);
        }
      });
      const complete = (result: PAYWALL_PRESENTATION_RESULT) => {
        if (didComplete) {
          return;
        }
        didComplete = true;
        activePaywallRequestId = null;
        native.completePaywallPresentation(event.requestId, result);
        if (result === PAYWALL_PRESENTATION_RESULT.NAVIGATED_BACK) {
          removeSubscriptions();
        }
      };
      try {
        Promise.resolve(paywallPresenter({ ...event.params, customVariables }, complete))
          .catch(() => complete(PAYWALL_PRESENTATION_RESULT.NAVIGATED_BACK));
      } catch {
        complete(PAYWALL_PRESENTATION_RESULT.NAVIGATED_BACK);
      }
    }));
  }
  try {
    native.checkpoint(identifier, convertCustomVariablesToNativeMap(params.customVariables),
      params.presentationMode ?? FLOW_PRESENTATION_MODE.DEFAULT, callId,
      hasErrorDialogFactory, paywallPresenter != null);
  } catch (error) {
    removeSubscriptions();
    throw error;
  }
  return () => {
    isCallbackActive = false;
    removeSubscriptions();
    if (paywallPresenter && !detached) {
      native.detachPaywallPresenter(callId, activePaywallRequestId);
    }
    if (hasErrorDialogFactory && !detached) {
      native.detachErrorDialogFactory(callId);
    }
    detached = true;
  };
}

/**
 * Sets the default app-owned presenter for checkpoint-selected offerings. A per-checkpoint
 * `paywallPresenter` overrides this handler. Pass `null` to restore the SDK presenter.
 * Changes affect future checkpoint calls. Each call captures its presenter when `checkpoint` is called,
 * even if presentation starts after the global presenter changes.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export function setPaywallPresenter(presenter: PaywallPresenter | null): void {
  globalPaywallPresenter = presenter;
}

/**
 * Sets the default error dialog factory for checkpoints. Pass `null` to clear it. Each call
 * captures its factory when `checkpoint` is called, so changes apply to future calls.
 * @experimental This API is experimental and may be changed or removed in a future release.
 */
export function setErrorDialogFactory(factory: CheckpointErrorDialogFactory | null): void {
  globalErrorDialogFactory = factory;
}
