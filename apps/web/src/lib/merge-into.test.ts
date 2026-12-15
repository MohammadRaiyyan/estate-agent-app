import { createRoot, createStore, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { mergeInto } from "./merge-into.ts";

describe("mergeInto", () => {
  it("changes only what moved and keeps identities", () => {
    const [store, setStore] = createRoot(() =>
      createStore({
        list: [{ id: "m", parts: [{ type: "t", approval: { id: "a" } }], old: 1 }] as object[],
      }),
    );
    const approvalBefore = (store.list[0] as { parts: { approval: object }[] }).parts[0]!.approval;

    setStore((draft) =>
      mergeInto(draft.list, [
        { id: "m", parts: [{ type: "t", approval: { id: "a", approved: true } }] },
      ]),
    );
    flush();

    const message = store.list[0] as {
      parts: { approval: { approved?: boolean } }[];
      old?: number;
    };
    expect(message.parts[0]!.approval).toBe(approvalBefore);
    expect(message.parts[0]!.approval.approved).toBe(true);
    expect("old" in message).toBe(false);
  });

  it("grows, shrinks and replaces values whose shape changed", () => {
    const [store, setStore] = createRoot(() =>
      createStore({ list: [1, { a: 1 }, 3] as unknown[] }),
    );
    setStore((draft) => mergeInto(draft.list, [1, [9]]));
    flush();
    expect(store.list).toEqual([1, [9]]);

    setStore((draft) => mergeInto(draft.list, [1, [9], "new"]));
    flush();
    expect(store.list).toEqual([1, [9], "new"]);
  });
});
