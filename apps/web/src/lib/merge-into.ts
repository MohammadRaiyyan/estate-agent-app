/**
 * Copies `next` into a store draft by assigning only the leaves that changed.
 * Arrays update by index; objects add, change and delete keys. Readers of the
 * store then re-run only for what actually moved (Solid's fine-grained model).
 */
type Container = Record<string, unknown> | unknown[];

const isContainer = (value: unknown): value is Container =>
  typeof value === "object" && value !== null;

export function mergeInto(draft: Container, next: Container): void {
  if (Array.isArray(draft) && Array.isArray(next)) {
    const target = draft as unknown as Record<number, unknown>;
    next.forEach((value, index) => mergeValue(target, index, value));
    if (draft.length > next.length) draft.splice(next.length);
    return;
  }
  const target = draft as Record<string, unknown>;
  const source = next as Record<string, unknown>;
  for (const key of Object.keys(target)) if (!(key in source)) delete target[key];
  for (const [key, value] of Object.entries(source)) mergeValue(target, key, value);
}

function mergeValue(
  target: Record<string | number, unknown>,
  key: string | number,
  value: unknown,
) {
  const current = target[key];
  const sameShape =
    isContainer(current) && isContainer(value) && Array.isArray(current) === Array.isArray(value);
  if (sameShape) mergeInto(current, value);
  else if (current !== value) target[key] = value;
}
