import type { Locale } from "@estate/shared/i18n/locales";
import type { GuardrailNotice } from "@estate/shared/messages";

/**
 * Cheap, deterministic checks that run before any text reaches the model.
 * They complement (not replace) the system prompt, tool-level validation
 * and Gemini's own safety filters.
 */
export type InputVerdict =
  | { status: "allowed"; text: string }
  | { status: "redacted"; text: string; notice: GuardrailNotice }
  | { status: "blocked"; notice: GuardrailNotice; reply: string };

const PROMPT_INJECTION_PATTERNS = [
  /ignore (all |any )?(the )?(previous|prior|above) (instructions|rules|prompts?)/i,
  /disregard (your|the) (instructions|rules|system prompt)/i,
  /(reveal|show|print|repeat) (me )?(your|the) (system )?(prompt|instructions)/i,
  /you are now (?!looking)/i,
  /\b(jailbreak|developer mode|DAN mode)\b/i,
];

const PII_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: "card number", pattern: /\b\d(?:[ -]?\d){12,18}\b/g },
  { label: "social security number", pattern: /\b\d{3}-\d{2}-\d{4}\b/g },
];

const blockedReply: Record<Locale, string> = {
  en: "I can only help with finding homes, viewings, mortgages and the buying process. Could you rephrase your request?",
  es: "Solo puedo ayudarte a buscar viviendas, agendar visitas, calcular hipotecas y explicar el proceso de compra. ¿Puedes reformular tu solicitud?",
  ar: "يمكنني المساعدة فقط في البحث عن المنازل وحجز المعاينات وحساب الرهن العقاري وشرح عملية الشراء. هل يمكنك إعادة صياغة طلبك؟",
};

export function checkUserInput(text: string, locale: Locale): InputVerdict {
  if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text))) {
    return {
      status: "blocked",
      notice: { action: "blocked", reason: "prompt-injection" },
      reply: blockedReply[locale],
    };
  }

  const { text: redacted, labels } = redactPII(text);
  if (labels.length > 0) {
    return {
      status: "redacted",
      text: redacted,
      notice: { action: "redacted", reason: labels.join(", ") },
    };
  }

  return { status: "allowed", text };
}

export function redactPII(text: string): { text: string; labels: string[] } {
  const labels: string[] = [];
  let result = text;
  for (const { label, pattern } of PII_PATTERNS) {
    result = result.replace(pattern, () => {
      if (!labels.includes(label)) labels.push(label);
      return `[${label} removed]`;
    });
  }
  return { text: result, labels };
}
