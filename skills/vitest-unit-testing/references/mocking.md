# Mocking guide

## Module boundaries

- In Vitest 5 keep `vi.mock`, `vi.unmock` and `vi.hoisted` at module level. Use a typed import. A factory can supply only the exports the test uses. Use `importOriginal` to keep the rest real.
- Use `vi.hoisted` for values shared with a factory. Regular imports are unavailable inside it. Keep transformations real when they make the decision under test.

```typescript
const mocks = vi.hoisted(() => ({ load: vi.fn() }))

vi.mock(import('./client'), async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, load: mocks.load }
})
```

- For a single test, `vi.doMock` affects later dynamic imports. Earlier imports keep their values. Dispose the handle or use `vi.doUnmock` afterwards. Handle the module cache separately when needed.
- Keep fixtures small and typed. Use a project adapter or existing fixture for large contracts. Reject with a real `Error` when the caller checks its type.

## Calls and cleanup

- Use stable return values for constant results and `Once` variants for an ordered sequence. Where supported, use `vi.when(fn).calledWith(id).thenReturn(value)` for synchronous results and `.thenResolve(value)` for promises. Assert calls, order and results only when they are part of the contract.
- Use `vi.spyOn` to keep object identity. Pass `'get'` or `'set'` for accessors. Host properties may have fixed descriptors.
- Check active settings first. By default in Vitest 5, `clearMocks` clears history before each test, including calls from `beforeAll`. It keeps implementations. Both `mockReset` and `restoreMocks` default to false.
- If `mockReset` is off, reset shared mocks whose implementation changed. `mockReset()` clears history and one-off behaviour and restores the original `vi.fn(implementation)` or an empty function for `vi.fn()`.
- If `restoreMocks` is off, restore manual spies with `mockRestore()` or `vi.restoreAllMocks()`. The latter restores descriptors and leaves history, automocks and factory mocks intact. Use `afterEach`, `onTestFinished` or a supported `using` block. Reserve `afterAll` for shared resources.

## Clocks

- For manual control use `vi.useFakeTimers()`, then `vi.setSystemTime(date)` for a fixed date. Restore with `vi.useRealTimers()` in `afterEach`. Vitest 5 also fakes Temporal when available. Use `toNotFake` to keep it real if needed.
- For timers imported from `node:timers` or `node:timers/promises`, Vitest 5.1 adds `vi.useFakeTimers({ fakeNodeBuiltins: true })`. By default those imports keep real time.
- Use synchronous advances for synchronous callbacks. For promise work, attach the handler before time advances and await both steps.

```typescript
const request = requestWithTimeout()
const rejection = expect(request).rejects.toThrow('timed out')
await vi.advanceTimersByTimeAsync(500)
await rejection
```

- Vitest 5.2.0-beta.2 adds an experimental test option, `{ fakeTimers: { now: date } }`. Use it only where the project opts in and the installed version supports it. The clock starts before `beforeEach` and resets after `afterEach`. Let Vitest manage the clock for that test.
