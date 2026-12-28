/**
 * Makes `count` parallel calls of a method wait for each other before they return. Every
 * request has then read the same state and none has written yet: the moment a race needs,
 * on every run instead of on an unlucky one.
 */
export function meetAt<T extends object>(target: T, method: keyof T & string, count: number): void {
  const methods = target as Record<string, (...args: unknown[]) => Promise<unknown>>;
  const original = methods[method].bind(target);
  const { promise: everyone, resolve: release } = Promise.withResolvers<void>();
  let arrived = 0;

  jest.spyOn(methods, method).mockImplementation(async (...args) => {
    const result = await original(...args);
    if (++arrived === count) release();
    await everyone;
    return result;
  });
}
