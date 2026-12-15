// UI SDK names its internal memos with spaces ("root attrs", "synced keys"); ours never contain one.
export const isUiSdkTimingAdvice = (message: string) =>
  /^\[WASTED_RECOMPUTE\] memo "[a-z]+(?: [a-z]+)+"/.test(message);
