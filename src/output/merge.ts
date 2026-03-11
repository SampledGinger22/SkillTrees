/**
 * Marker-based markdown merge and settings.json key-level merge.
 *
 * Both functions are pure (no file I/O) -- they take strings in and return strings out.
 */

export const MARKER_START = '<!-- skilltrees:generated -->';
export const MARKER_END = '<!-- /skilltrees:generated -->';

/**
 * Merge generated content into an existing markdown file using markers.
 *
 * - If no markers in existing: append generated wrapped in markers
 * - If markers present: replace content between markers with new generated content
 * - Content before MARKER_START and after MARKER_END is preserved exactly
 */
export function mergeMarkedContent(existing: string, generated: string): string {
  const startIdx = existing.indexOf(MARKER_START);
  const endIdx = existing.indexOf(MARKER_END);

  if (startIdx === -1 || endIdx === -1) {
    // No markers found -- append with markers
    const separator = existing.length > 0 ? '\n\n' : '';
    return `${existing}${separator}${MARKER_START}\n${generated}\n${MARKER_END}`;
  }

  // Replace content between markers
  const before = existing.substring(0, startIdx);
  const after = existing.substring(endIdx + MARKER_END.length);

  return `${before}${MARKER_START}\n${generated}\n${MARKER_END}${after}`;
}

/**
 * Merge generated settings into an existing settings.json.
 *
 * - Only updates keys present in the generated object (SkillTrees-managed keys)
 * - Preserves all other keys untouched (MCP configs, custom settings)
 * - Returns formatted JSON string with 2-space indent
 * - If existing is empty/invalid: returns just the generated object as JSON
 */
export function mergeSettingsJson(
  existing: string,
  generated: Record<string, unknown>,
): string {
  let parsed: Record<string, unknown> = {};

  if (existing.trim()) {
    try {
      parsed = JSON.parse(existing) as Record<string, unknown>;
    } catch {
      // Invalid JSON -- start fresh
      parsed = {};
    }
  }

  // Only update keys present in generated object
  for (const key of Object.keys(generated)) {
    parsed[key] = generated[key];
  }

  return JSON.stringify(parsed, null, 2);
}
