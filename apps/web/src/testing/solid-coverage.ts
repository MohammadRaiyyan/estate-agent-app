type Node = { type: string; operator?: string; [key: string]: unknown };

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value;

const isPreviousProp = (node: unknown): boolean =>
  isNode(node) &&
  (node.type === "ChainExpression"
    ? isPreviousProp(node.expression)
    : node.type === "MemberExpression" && isNode(node.object) && node.object.name === "_p$");

const isChangeCheck = (node: unknown): boolean =>
  isNode(node) &&
  ((node.operator === "!==" && isPreviousProp(node.right)) ||
    (node.type === "LogicalExpression" && isChangeCheck(node.left)));

/**
 * Branches the Solid compiler adds around JSX attribute updates. They are not
 * in our source, so coverage must not count them:
 *   `value ?? ""`                       fallback for bound input values
 *   `(a !== _p$?.a || !init) && set()`  skip unchanged attributes
 */
export function isSolidGeneratedBranch(node: unknown): boolean {
  if (!isNode(node) || node.type !== "LogicalExpression") return false;
  const { right } = node;
  if (node.operator === "??")
    return isNode(right) && right.type === "Literal" && right.value === "";
  return isChangeCheck(node.left);
}
