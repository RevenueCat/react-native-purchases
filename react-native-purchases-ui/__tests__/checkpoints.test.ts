type Listener = (event: any) => void;
const mockListeners = new Map<string, Set<Listener>>();
const mockNative = {
  checkpoint: jest.fn(),
  resolveErrorDialog: jest.fn(),
  detachErrorDialogFactory: jest.fn(),
  detachPaywallPresenter: jest.fn(),
  completePaywallPresentation: jest.fn(),
};
let mockPreview = false;
const mockPlatform = { OS: 'ios', Version: '18.0' };

jest.mock('react-native', () => ({
  NativeModules: { RNCheckpoints: mockNative },
  NativeEventEmitter: class {
    addListener(name: string, listener: Listener) {
      if (!mockListeners.has(name)) mockListeners.set(name, new Set());
      mockListeners.get(name)!.add(listener);
      return { remove: () => mockListeners.get(name)!.delete(listener) };
    }
  },
  Platform: mockPlatform,
  UIManager: { getViewManagerConfig: () => null },
}));
jest.mock('../src/utils/environment', () => ({ shouldUsePreviewAPIMode: () => mockPreview }));
jest.mock('../src/preview/nativeModules', () => ({ previewNativeModuleRNPaywalls: {}, previewNativeModuleRNCustomerCenter: {} }));
jest.mock('../src/preview/previewComponents', () => ({ PreviewPaywall: () => null, PreviewCustomerCenter: () => null }));

import RevenueCatUI, { checkpoint, type CheckpointResult, FLOW_PRESENTATION_MODE, hasEntitlement, PAYWALL_PRESENTATION_RESULT, setErrorDialogFactory, setPaywallPresenter } from '../src/index';
import { type CustomerInfo, type PurchasesEntitlementInfo, VERIFICATION_RESULT } from '@revenuecat/purchases-typescript-internal';
import { CustomVariableValue } from '../src/customVariables';

const emit = (name: string, event: any) => mockListeners.get(name)?.forEach(listener => listener(event));
const listenerCount = (name: string) => mockListeners.get(name)?.size ?? 0;
const callId = (index: number) => mockNative.checkpoint.mock.calls[index]![3];
const result = { flow: null, customer: { originalAppUserId: 'user' } };

const entitlement: PurchasesEntitlementInfo = {
  identifier: 'premium', isActive: true, willRenew: false, periodType: 'NORMAL',
  latestPurchaseDate: '2026-01-01T00:00:00Z', latestPurchaseDateMillis: 1767225600000,
  originalPurchaseDate: '2026-01-01T00:00:00Z', originalPurchaseDateMillis: 1767225600000,
  expirationDate: null, expirationDateMillis: null, store: 'APP_STORE',
  productIdentifier: 'lifetime', productPlanIdentifier: null, isSandbox: true,
  unsubscribeDetectedAt: null, unsubscribeDetectedAtMillis: null,
  billingIssueDetectedAt: null, billingIssueDetectedAtMillis: null,
  ownershipType: 'PURCHASED', verification: VERIFICATION_RESULT.NOT_REQUESTED,
};
const customer: CustomerInfo = {
  entitlements: {
    all: { premium: entitlement }, active: { premium: entitlement },
    verification: VERIFICATION_RESULT.NOT_REQUESTED,
  },
  activeSubscriptions: [], allPurchasedProductIdentifiers: ['lifetime'], latestExpirationDate: null,
  firstSeen: '2026-01-01T00:00:00Z', originalAppUserId: 'user', requestDate: '2026-01-01T00:00:00Z',
  allExpirationDates: { lifetime: null }, allPurchaseDates: { lifetime: '2026-01-01T00:00:00Z' },
  originalApplicationVersion: null, originalPurchaseDate: null, managementURL: null,
  nonSubscriptionTransactions: [], subscriptionsByProductIdentifier: {},
};

beforeEach(() => {
  mockPlatform.OS = 'ios';
  mockPlatform.Version = '18.0';
  mockPreview = false;
  mockListeners.clear();
  setErrorDialogFactory(null);
  setPaywallPresenter(null);
  jest.clearAllMocks();
});

describe('hasEntitlement', () => {
  it.each([
    ['pre-existing', null],
    ['newly acquired', { obtainedEntitlements: [{ entitlementInfo: entitlement }], obtainedProducts: [] }],
  ] as const)('finds %s access in plain callback results without changing their identity or JSON', (_name, flow) => {
    for (const publicCheckpoint of [checkpoint, RevenueCatUI.checkpoint]) {
      // Native events contain plain bridge objects, with no methods or class hydration.
      const payload: CheckpointResult = JSON.parse(JSON.stringify({ flow, customer }));
      const serialized = JSON.stringify(payload);
      Object.freeze(payload);
      const passed = jest.fn((value: CheckpointResult) => {
        expect(value).toBe(payload);
        expect(hasEntitlement(value, 'premium')).toBe(true);
        expect(JSON.stringify(value)).toBe(serialized);
        expect(hasEntitlement(JSON.parse(serialized), 'premium')).toBe(true);
      });
      publicCheckpoint('upgrade', passed);
      const id = callId(mockNative.checkpoint.mock.calls.length - 1);
      emit('Checkpoints-onPassed', { callId: id, result: payload });
      emit('Checkpoints-onPassed', { callId: id, result: payload });
      expect(passed).toHaveBeenCalledTimes(1);
      expect(listenerCount('Checkpoints-onPassed')).toBe(0);
    }
  });

  it('returns false for inactive access even if the flow lists that entitlement', () => {
    const inactive = { ...entitlement, isActive: false };
    const payload: CheckpointResult = {
      flow: { obtainedEntitlements: [{ entitlementInfo: inactive }], obtainedProducts: [] },
      customer: { ...customer, entitlements: { ...customer.entitlements, active: {}, all: { premium: inactive } } },
    };
    expect(hasEntitlement(payload, 'premium')).toBe(false);
  });

  it.each(['missing', 'Premium', 'PREMIUM', 'prem', ' premium ', '', 'toString', 'constructor', '__proto__'])(
    'does not match missing, partial, case-changed, or inherited identifier %s', identifier => {
      expect(hasEntitlement({ flow: null, customer }, identifier)).toBe(false);
    },
  );

  it('does not count inherited entitlements', () => {
    const active = Object.create({ premium: entitlement });
    expect(hasEntitlement({
      flow: null, customer: { ...customer, entitlements: { ...customer.entitlements, active } },
    }, 'premium')).toBe(false);
  });

  it.each(['toString', 'constructor', '__proto__', 'hasOwnProperty'])('supports own entitlement identifier %s', identifier => {
    const active = JSON.parse(JSON.stringify({ [identifier]: { ...entitlement, identifier } }));
    expect(hasEntitlement({
      flow: null, customer: { ...customer, entitlements: { ...customer.entitlements, active } },
    }, identifier)).toBe(true);
  });
});

it('preserves typed custom variables and the presentation mode', () => {
  const remove = checkpoint('upgrade', jest.fn(), {
    customVariables: {
      name: CustomVariableValue.string('Taylor'),
      level: CustomVariableValue.number(12),
      premium: CustomVariableValue.boolean(false),
    },
    presentationMode: FLOW_PRESENTATION_MODE.MODAL_FULL_SCREEN,
  });
  expect(mockNative.checkpoint).toHaveBeenCalledWith('upgrade',
    { name: 'Taylor', level: 12, premium: false }, 'MODAL_FULL_SCREEN', expect.any(String), false, false);
  remove();
});

it('routes each result once and removes its listener before calling the app', () => {
  const first = jest.fn();
  const second = jest.fn();
  checkpoint('first', first);
  checkpoint('second', second);
  expect(mockNative.checkpoint.mock.calls[0]!.slice(0, 3)).toEqual(['first', null, 'DEFAULT']);
  emit('Checkpoints-onPassed', { callId: 'unrelated', result });
  expect(first).not.toHaveBeenCalled();
  emit('Checkpoints-onPassed', { callId: callId(0), result });
  emit('Checkpoints-onPassed', { callId: callId(0), result });
  expect(first).toHaveBeenCalledTimes(1);
  expect(first).toHaveBeenCalledWith(result);
  expect(second).not.toHaveBeenCalled();
  expect(listenerCount('Checkpoints-onPassed')).toBe(1);
  emit('Checkpoints-onPassed', { callId: callId(1), result });
  expect(second).toHaveBeenCalledWith(result);
  expect(listenerCount('Checkpoints-onPassed')).toBe(0);
});

it('lets an unmounted screen stop receiving results without passing the checkpoint', () => {
  const passed = jest.fn();
  const remove = checkpoint('upgrade', passed);
  remove();
  remove();
  emit('Checkpoints-onPassed', { callId: callId(0), result });
  expect(passed).not.toHaveBeenCalled();
  expect(listenerCount('Checkpoints-onPassed')).toBe(0);
});

it('removes the listener if invoking native code fails', () => {
  mockNative.checkpoint.mockImplementationOnce(() => { throw new Error('bridge unavailable'); });
  expect(() => checkpoint('upgrade', jest.fn())).toThrow('bridge unavailable');
  expect(listenerCount('Checkpoints-onPassed')).toBe(0);
});

it('does not pass automatically when no native result arrives', () => {
  const passed = jest.fn();
  const remove = checkpoint('upgrade', passed);
  expect(passed).not.toHaveBeenCalled();
  remove();
});

it('removes all subscriptions only for the checkpoint that reports a terminal error', () => {
  const failed = jest.fn();
  const passed = jest.fn();
  const params = {
    paywallPresenter: jest.fn(),
    errorDialogFactory: jest.fn(),
  };
  checkpoint('first', failed, params);
  checkpoint('second', passed, params);
  const events = [
    'Checkpoints-onPassed', 'Checkpoints-onError',
    'Checkpoints-onErrorDialogRequested', 'Checkpoints-onPaywallPresentation',
  ];
  events.forEach(event => expect(listenerCount(event)).toBe(2));

  emit('Checkpoints-onError', { callId: 'unrelated' });
  events.forEach(event => expect(listenerCount(event)).toBe(2));
  emit('Checkpoints-onError', { callId: callId(0) });
  events.forEach(event => expect(listenerCount(event)).toBe(1));
  emit('Checkpoints-onPassed', { callId: callId(0), result });
  expect(failed).not.toHaveBeenCalled();

  emit('Checkpoints-onPassed', { callId: callId(1), result });
  expect(passed).toHaveBeenCalledWith(result);
  events.forEach(event => expect(listenerCount(event)).toBe(0));
});

it.each(['web', 'preview', 'ios13'])('rejects unsupported environment %s without installing listeners', environment => {
  if (environment === 'web') mockPlatform.OS = 'web';
  if (environment === 'preview') mockPreview = true;
  if (environment === 'ios13') mockPlatform.Version = '13.0';
  setErrorDialogFactory(() => ({ type: 'suppress' }));
  expect(() => checkpoint('upgrade', jest.fn())).toThrow(/Checkpoints require/);
  expect(mockNative.checkpoint).not.toHaveBeenCalled();
  expect(listenerCount('Checkpoints-onPassed')).toBe(0);
  expect(listenerCount('Checkpoints-onErrorDialogRequested')).toBe(0);
});

describe('errorDialogFactory', () => {
  const REQUESTED = 'Checkpoints-onErrorDialogRequested';
  const error = { kind: 'flowActionFailed', code: 7, message: 'offline' };
  const dialog = { message: 'Try again later', primaryButtonTitle: 'Got it' };
  const nativeOutcome = (outcome: any) => outcome.type === 'show'
    ? { type: 'show', dialog: { message: outcome.dialog.message, buttonTitle: outcome.dialog.primaryButtonTitle } }
    : outcome;
  const request = (index: number, requestId: string, callIndex = 0) =>
    emit(REQUESTED, { callId: callId(callIndex), requestId, error: { ...error, code: index } });
  const flush = () => new Promise(resolve => setImmediate(resolve));
  let warn: jest.SpyInstance;

  beforeEach(() => { warn = jest.spyOn(console, 'warn').mockImplementation(() => {}); });
  afterEach(() => warn.mockRestore());

  it('does not install a request listener or tell native about a factory when none is given', () => {
    const remove = checkpoint('upgrade', jest.fn());
    expect(mockNative.checkpoint.mock.calls[0]![4]).toBe(false);
    expect(listenerCount(REQUESTED)).toBe(0);
    remove();
    expect(mockNative.detachErrorDialogFactory).not.toHaveBeenCalled();
  });

  it('inherits the global factory when omitted or undefined and prefers a per-call factory', async () => {
    const globalFactory = jest.fn().mockReturnValue({ type: 'suppress' });
    const localFactory = jest.fn().mockReturnValue({ type: 'show', dialog });
    setErrorDialogFactory(globalFactory);
    checkpoint('omitted', jest.fn());
    checkpoint('undefined', jest.fn(), { errorDialogFactory: undefined });
    checkpoint('override', jest.fn(), { errorDialogFactory: localFactory });
    expect(mockNative.checkpoint.mock.calls.map(call => call[4])).toEqual([true, true, true]);

    request(1, 'omitted', 0);
    request(2, 'undefined', 1);
    request(3, 'override', 2);
    await flush();

    expect(globalFactory.mock.calls).toEqual([[{ ...error, code: 1 }], [{ ...error, code: 2 }]]);
    expect(localFactory.mock.calls).toEqual([[{ ...error, code: 3 }]]);
    expect(mockNative.resolveErrorDialog.mock.calls).toEqual([
      ['omitted', { type: 'suppress' }],
      ['undefined', { type: 'suppress' }],
      ['override', nativeOutcome({ type: 'show', dialog })],
    ]);
  });

  it('preserves selected factories and pending responses across replacement and reset', async () => {
    let resolve: (value: { type: 'suppress' }) => void = () => {};
    const first = jest.fn(() => new Promise<{ type: 'suppress' }>(r => { resolve = r; }));
    const replacement = jest.fn().mockReturnValue({ type: 'useDefault' });
    setErrorDialogFactory(first);
    const removeFirst = checkpoint('upgrade', jest.fn());
    setErrorDialogFactory(replacement);
    checkpoint('upgrade', jest.fn());
    request(1, 'first');
    expect(first).toHaveBeenCalledWith({ ...error, code: 1 });
    expect(replacement).not.toHaveBeenCalled();
    expect(mockNative.resolveErrorDialog).not.toHaveBeenCalled();

    setErrorDialogFactory(null);
    checkpoint('upgrade', jest.fn());
    expect(mockNative.checkpoint.mock.calls.map(call => call[4])).toEqual([true, true, false]);
    expect(listenerCount(REQUESTED)).toBe(2);
    expect(mockNative.detachErrorDialogFactory).not.toHaveBeenCalled();
    request(2, 'replacement', 1);
    resolve({ type: 'suppress' });
    await flush();

    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('first', { type: 'suppress' });
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('replacement', { type: 'useDefault' });
    removeFirst();
    expect(mockNative.detachErrorDialogFactory).toHaveBeenCalledWith(callId(0));
  });

  it('uses the SDK dialog when the per-call override rejects', async () => {
    const globalFactory = jest.fn().mockReturnValue({ type: 'suppress' });
    setErrorDialogFactory(globalFactory);
    checkpoint('upgrade', jest.fn(), {
      errorDialogFactory: () => Promise.reject(new Error('override failed')),
    });
    request(1, 'override');
    await flush();
    expect(globalFactory).not.toHaveBeenCalled();
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('override', { type: 'useDefault' });
  });

  it.each([
    { type: 'show', dialog },
    { type: 'useDefault' },
    { type: 'suppress' },
  ])('answers with the explicit $type outcome', async outcome => {
    const factory = jest.fn().mockReturnValue({ ...outcome, ignored: true });
    checkpoint('upgrade', jest.fn(), { errorDialogFactory: factory });
    expect(mockNative.checkpoint.mock.calls[0]![4]).toBe(true);
    emit(REQUESTED, { callId: callId(0), requestId: 'r1', error });
    await flush();
    expect(factory).toHaveBeenCalledWith(error);
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledTimes(1);
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('r1', nativeOutcome(outcome));
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    { type: 'show', dialog },
    { type: 'useDefault' },
    { type: 'suppress' },
  ])('awaits asynchronous $type outcomes', async outcome => {
    let resolve: (value: any) => void = () => {};
    checkpoint('upgrade', jest.fn(), {
      errorDialogFactory: () => new Promise<any>(r => { resolve = r; }),
    });
    request(1, 'r1');
    await flush();
    expect(mockNative.resolveErrorDialog).not.toHaveBeenCalled();

    resolve(outcome);
    await flush();

    expect(mockNative.resolveErrorDialog).toHaveBeenCalledTimes(1);
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('r1', nativeOutcome(outcome));
  });

  it('strips extra properties from custom dialog content', async () => {
    checkpoint('upgrade', jest.fn(), {
      errorDialogFactory: () => ({ type: 'show', dialog: { ...dialog, ignored: true } }),
    });
    request(1, 'r1');
    await flush();
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('r1', {
      type: 'show', dialog: { message: dialog.message, buttonTitle: dialog.primaryButtonTitle },
    });
  });

  it.each([
    ['throws', () => { throw new Error('boom'); }],
    ['rejects', () => Promise.reject(new Error('boom'))],
    ['returns null', () => null],
    ['returns undefined', () => undefined],
    ['returns a non-object', () => 'oops'],
    ['returns an unknown outcome', () => ({ type: 'unknown' })],
    ['returns no dialog', () => ({ type: 'show' })],
    ['returns a null dialog', () => ({ type: 'show', dialog: null })],
    ['returns no primary button title', () => ({ type: 'show', dialog: { message: 'x' } })],
    ['returns a non-string message', () => ({ type: 'show', dialog: { message: 1, primaryButtonTitle: 'OK' } })],
    ['returns an empty message', () => ({ type: 'show', dialog: { message: '', primaryButtonTitle: 'OK' } })],
    ['returns an empty primary button title', () => ({ type: 'show', dialog: { message: 'Oops', primaryButtonTitle: '' } })],
  ])('answers useDefault and warns when the factory %s', async (_name, factory) => {
    checkpoint('upgrade', jest.fn(), { errorDialogFactory: factory as any });
    request(1, 'r1');
    await flush();
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledTimes(1);
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('r1', { type: 'useDefault' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toMatch(/\[RevenueCatUI\]/);
  });

  it('ignores requests addressed to another checkpoint call', async () => {
    const factory = jest.fn().mockReturnValue({ type: 'show', dialog });
    checkpoint('first', jest.fn(), { errorDialogFactory: factory });
    emit(REQUESTED, { callId: 'unrelated', requestId: 'r1', error });
    await flush();
    expect(factory).not.toHaveBeenCalled();
    expect(mockNative.resolveErrorDialog).not.toHaveBeenCalled();
  });

  it('answers several errors in one flow once each, matched by requestId', async () => {
    const resolvers: Array<(value: any) => void> = [];
    const factory = jest.fn(() => new Promise<any>(resolve => resolvers.push(resolve)));
    checkpoint('upgrade', jest.fn(), { errorDialogFactory: factory });
    request(1, 'r1');
    request(2, 'r2');
    expect(factory.mock.calls.map(call => (call as any)[0].code)).toEqual([1, 2]);
    resolvers[1]!({ type: 'show', dialog: { message: 'second', primaryButtonTitle: 'OK' } });
    resolvers[0]!({ type: 'show', dialog: { message: 'first', primaryButtonTitle: 'OK' } });
    await flush();
    expect(mockNative.resolveErrorDialog.mock.calls).toEqual([
      ['r2', { type: 'show', dialog: { message: 'second', buttonTitle: 'OK' } }],
      ['r1', { type: 'show', dialog: { message: 'first', buttonTitle: 'OK' } }],
    ]);
  });

  it.each(['per-call', 'global'])('detaches and drops a pending %s factory answer when removed', async source => {
    let resolve: (value: any) => void = () => {};
    const factory = jest.fn(() => new Promise<any>(r => { resolve = r; }));
    const params = source === 'global' ? undefined : { errorDialogFactory: factory };
    if (source === 'global') setErrorDialogFactory(factory);
    const remove = checkpoint('upgrade', jest.fn(), params);
    request(1, 'r1');
    setErrorDialogFactory(null);
    remove();
    remove();
    expect(mockNative.detachErrorDialogFactory).toHaveBeenCalledTimes(1);
    expect(mockNative.detachErrorDialogFactory).toHaveBeenCalledWith(callId(0));
    expect(listenerCount(REQUESTED)).toBe(0);
    resolve({ type: 'show', dialog });
    await flush();
    expect(mockNative.resolveErrorDialog).not.toHaveBeenCalled();
    request(2, 'r2');
    await flush();
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('stops listening for requests once the checkpoint passes', () => {
    checkpoint('upgrade', jest.fn(), { errorDialogFactory: () => ({ type: 'show', dialog }) });
    expect(listenerCount(REQUESTED)).toBe(1);
    emit('Checkpoints-onPassed', { callId: callId(0), result });
    expect(listenerCount(REQUESTED)).toBe(0);
  });

  it('removes both listeners if invoking native code fails', () => {
    mockNative.checkpoint.mockImplementationOnce(() => { throw new Error('bridge unavailable'); });
    expect(() => checkpoint('upgrade', jest.fn(), { errorDialogFactory: () => ({ type: 'show', dialog }) })).toThrow('bridge unavailable');
    expect(listenerCount(REQUESTED)).toBe(0);
    expect(listenerCount('Checkpoints-onPassed')).toBe(0);
  });
});


describe('paywallPresenter', () => {
  const PRESENT = 'Checkpoints-onPaywallPresentation';
  const offering = { identifier: 'premium', availablePackages: [] };
  const params = {
    checkpointIdentifier: 'upgrade',
    customVariables: { name: 'Taylor', level: 12, premium: false },
    presentationMode: 'MODAL_SHEET',
    offering,
  };
  const present = (requestId = 'p1', index = 0) =>
    emit(PRESENT, { callId: callId(index), requestId, params });

  it('uses the per-call presenter ahead of the global presenter and converts its parameters', () => {
    const global = jest.fn();
    const local = jest.fn();
    setPaywallPresenter(global);
    checkpoint('upgrade', jest.fn(), { paywallPresenter: local });
    present();
    expect(mockNative.checkpoint.mock.calls[0]![5]).toBe(true);
    expect(local).toHaveBeenCalledWith({
      ...params,
      customVariables: {
        name: CustomVariableValue.string('Taylor'),
        level: CustomVariableValue.number(12),
        premium: CustomVariableValue.boolean(false),
      },
    }, expect.any(Function));
    expect(global).not.toHaveBeenCalled();
  });

  it('captures the global presenter per call and restores the native presenter with null', () => {
    const presenter = jest.fn();
    setPaywallPresenter(presenter);
    checkpoint('upgrade', jest.fn());
    setPaywallPresenter(null);
    checkpoint('native', jest.fn());
    present();
    expect(presenter).toHaveBeenCalledTimes(1);
    expect(mockNative.checkpoint.mock.calls.map(call => call[5])).toEqual([true, false]);
  });

  it('uses the native presenter for a null override without changing the global default', () => {
    const global = jest.fn();
    setPaywallPresenter(global);
    const remove = checkpoint('native', jest.fn(), { paywallPresenter: null });
    expect(mockNative.checkpoint.mock.calls[0]![5]).toBe(false);
    expect(listenerCount(PRESENT)).toBe(0);
    remove();
    expect(mockNative.detachPaywallPresenter).not.toHaveBeenCalled();

    checkpoint('global', jest.fn(), { paywallPresenter: undefined });
    expect(mockNative.checkpoint.mock.calls[1]![5]).toBe(true);
    present('p2', 1);
    expect(global).toHaveBeenCalledTimes(1);
  });

  it('keeps the selected global presenter when the default changes before presentation', () => {
    const first = jest.fn();
    const second = jest.fn();
    setPaywallPresenter(first);
    checkpoint('first', jest.fn());
    setPaywallPresenter(second);
    checkpoint('second', jest.fn());
    present('p1', 0);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    present('p2', 1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('routes concurrent presentation requests to their owning calls', () => {
    const first = jest.fn();
    const second = jest.fn();
    checkpoint('upgrade', jest.fn(), { paywallPresenter: first });
    checkpoint('upgrade', jest.fn(), { paywallPresenter: second });
    present('p2', 1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it.each(Object.values(PAYWALL_PRESENTATION_RESULT))('reports %s only once without passing early', outcome => {
    const passed = jest.fn();
    const presenter = jest.fn();
    checkpoint('upgrade', passed, { paywallPresenter: presenter });
    present();
    const complete = presenter.mock.calls[0]![1];
    complete(outcome);
    complete(PAYWALL_PRESENTATION_RESULT.NAVIGATED_BACK);
    expect(mockNative.completePaywallPresentation.mock.calls).toEqual([['p1', outcome]]);
    expect(passed).not.toHaveBeenCalled();
    if (outcome !== PAYWALL_PRESENTATION_RESULT.NAVIGATED_BACK) {
      emit('Checkpoints-onPassed', { callId: callId(0), result });
      expect(passed).toHaveBeenCalledWith(result);
    } else {
      expect(listenerCount(PRESENT)).toBe(0);
    }
  });

  it('finishes a throwing presenter as navigated back', () => {
    checkpoint('upgrade', jest.fn(), { paywallPresenter: () => { throw new Error('render failed'); } });
    present();
    expect(mockNative.completePaywallPresentation).toHaveBeenCalledWith('p1', 'NAVIGATED_BACK');
    expect(listenerCount(PRESENT)).toBe(0);
  });

  it('finishes a rejected async presenter as navigated back', async () => {
    checkpoint('upgrade', jest.fn(), { paywallPresenter: async () => { throw new Error('navigation failed'); } });
    present();
    await new Promise(resolve => setImmediate(resolve));
    expect(mockNative.completePaywallPresentation).toHaveBeenCalledWith('p1', 'NAVIGATED_BACK');
  });

  it('waits for the explicit completion after an async presenter resolves', async () => {
    checkpoint('upgrade', jest.fn(), { paywallPresenter: async () => {} });
    present();
    await new Promise(resolve => setImmediate(resolve));
    expect(mockNative.completePaywallPresentation).not.toHaveBeenCalled();
  });

  it('keeps an explicit completion when the async presenter subsequently rejects', async () => {
    checkpoint('upgrade', jest.fn(), {
      paywallPresenter: async (_params, complete) => {
        complete(PAYWALL_PRESENTATION_RESULT.CONTINUED);
        throw new Error('navigation failed after completion');
      },
    });
    present();
    await new Promise(resolve => setImmediate(resolve));
    expect(mockNative.completePaywallPresentation.mock.calls).toEqual([['p1', 'CONTINUED']]);
  });

  it('detaches future native presentation when removed before the offering resolves', () => {
    const presenter = jest.fn();
    const remove = checkpoint('upgrade', jest.fn(), { paywallPresenter: presenter });
    remove();
    remove();
    expect(mockNative.detachPaywallPresenter.mock.calls).toEqual([[callId(0), null]]);
    present();
    expect(presenter).not.toHaveBeenCalled();
    expect(listenerCount(PRESENT)).toBe(0);
  });

  it('lets an already shown paywall complete after the owning screen unmounts', () => {
    const presenter = jest.fn();
    const passed = jest.fn();
    const remove = checkpoint('upgrade', passed, { paywallPresenter: presenter });
    present();
    remove();
    expect(mockNative.detachPaywallPresenter).toHaveBeenCalledWith(callId(0), 'p1');
    presenter.mock.calls[0]![1](PAYWALL_PRESENTATION_RESULT.CONTINUED);
    expect(mockNative.completePaywallPresentation).toHaveBeenCalledWith('p1', 'CONTINUED');
    emit('Checkpoints-onPassed', { callId: callId(0), result });
    expect(passed).not.toHaveBeenCalled();
  });

  it('still answers a sync error after completing custom presentation', async () => {
    const factory = jest.fn().mockReturnValue({ type: 'suppress' });
    checkpoint('upgrade', jest.fn(), {
      paywallPresenter: (_params, complete) => complete(PAYWALL_PRESENTATION_RESULT.CONTINUED),
      errorDialogFactory: factory,
    });
    present();
    const error = { kind: 'flowResultSyncFailed', code: 10, message: 'offline' };
    emit('Checkpoints-onErrorDialogRequested', { callId: callId(0), requestId: 'e1', error });
    await new Promise(resolve => setImmediate(resolve));
    expect(factory).toHaveBeenCalledWith(error);
    expect(mockNative.resolveErrorDialog).toHaveBeenCalledWith('e1', { type: 'suppress' });
  });
});
