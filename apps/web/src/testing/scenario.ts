import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { isUiSdkTimingAdvice } from "./ui-sdk-advice.ts";

/**
 * Runs a scenario under Solid's dev diagnostics and fails on any finding.
 * The wall-clock budget (hotTime) is off: under coverage instrumentation it
 * measures the machine, not the code. Count-based checks stay on.
 */
export async function scenario(name: string, run: () => Promise<void>) {
  const { artifact } = await captureArtifact(run, {
    scenario: name,
    attribution: { log: false, hotTime: false },
  });
  expectNoDiagnostics({
    ...artifact,
    diagnostics: artifact.diagnostics.filter((entry) => !isUiSdkTimingAdvice(entry.message)),
  });
}
