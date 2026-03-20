import { buildMapFrontmatter } from './frontmatter.js';
import { detectPurityDrift } from './drift.js';
import type { PurityResult } from '../scanners/purity/classifier.js';
import type { EffectCategory } from '../scanners/purity/classifier.js';

/**
 * Render a Claude-agent-optimized markdown purity map from scanner results.
 */
export function renderPurityMap(
  result: PurityResult,
  triggeredBy: string,
  adoptedPatterns: string[],
): string {
  const lines: string[] = [];

  // Frontmatter
  lines.push(
    buildMapFrontmatter({
      domain: 'purity',
      triggeredBy,
      scannerVersion: '1.0.0',
    }),
  );
  lines.push('');

  // Title
  lines.push('# Purity Map');
  lines.push('');

  // Summary stats
  lines.push('## Summary');
  lines.push('');
  lines.push(`- **Pure modules:** ${result.summary.pure}`);
  lines.push(`- **Effectful modules:** ${result.summary.effectful}`);
  lines.push(`- **Purity:** ${result.summary.percentage}%`);
  lines.push('');

  // Effectful modules grouped by effect category
  const effectfulModules = result.modules.filter((m) => m.classification === 'effectful');

  if (effectfulModules.length > 0) {
    // Group by category
    const byCategory = new Map<EffectCategory, typeof effectfulModules>();
    for (const mod of effectfulModules) {
      const categories = mod.effectCategories ?? ['state-mutation'];
      for (const cat of categories) {
        const existing = byCategory.get(cat) ?? [];
        existing.push(mod);
        byCategory.set(cat, existing);
      }
    }

    lines.push('## Effectful Modules');
    lines.push('');

    for (const [category, mods] of byCategory) {
      lines.push(`### ${category}`);
      lines.push('');
      for (const mod of mods) {
        lines.push(`- ${mod.file}: ${mod.reasons.join(', ')}`);
      }
      lines.push('');
    }
  }

  // Pure modules list
  const pureModules = result.modules.filter((m) => m.classification === 'pure');
  if (pureModules.length > 0) {
    lines.push('## Pure Modules');
    lines.push('');
    for (const mod of pureModules) {
      lines.push(`- ${mod.file}`);
    }
    lines.push('');
  }

  // Boundary crossings
  if (result.boundaries && result.boundaries.length > 0) {
    lines.push('## Boundary Crossings');
    lines.push('');
    lines.push('Pure modules importing effectful modules (refactoring risk):');
    lines.push('');
    for (const boundary of result.boundaries) {
      lines.push(`- ${boundary.pureModule} imports ${boundary.effectfulImport}`);
    }
    lines.push('');
  }

  // Drift section (conditional)
  const drift = detectPurityDrift(result, adoptedPatterns);
  if (drift.length > 0) {
    lines.push('## Drift');
    lines.push('');
    for (const d of drift) {
      lines.push(`- ${d}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
