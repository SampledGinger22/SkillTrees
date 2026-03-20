/**
 * Security Analyst agent generator.
 *
 * Produces a quality-tier (opus) agent focused on security audit,
 * vulnerability assessment, and compliance checks. Read-only tools
 * only -- this agent audits but does not modify code.
 */

import type { WalkthroughResult } from '../../../prompts/walkthrough.js';
import type { DiscussionResult } from '../../../prompts/discussion/types.js';
import {
  type AgentDefinition,
  type GeneratedFile,
  MODEL_TIER_MAP,
  buildAgentFile,
  domainAuthoritySection,
  buildStackArray,
  inferProjectType,
} from './shared.js';
import { AGENT_TOOLS } from './tools.js';

export function generateSecurityAgent(
  walkthrough: WalkthroughResult,
  discussion: DiscussionResult,
): GeneratedFile[] {
  const stack = buildStackArray(walkthrough);
  const projectType = inferProjectType(walkthrough);

  const def: AgentDefinition = {
    name: 'security',
    description:
      'Security analyst for vulnerability assessment, dependency auditing, and compliance verification. ' +
      'Use for security reviews, audit requests, and compliance checks.',
    model: MODEL_TIER_MAP.quality,
    tier: 'quality',
    tools: AGENT_TOOLS.security,
    skills: ['st-review-pr'],
    stack,
    projectType,
    requires: ['stack', 'dependencies', 'compliance'],
  };

  const body = buildSecurityBody(stack, projectType, discussion);
  return [
    {
      path: '.claude/agents/st-security.md',
      content: buildAgentFile(def, body),
      description: 'Security analyst agent config',
    },
  ];
}

function buildSecurityBody(
  stack: string[],
  projectType: string,
  discussion: DiscussionResult,
): string {
  const lines: string[] = [];

  // Role introduction
  lines.push('# Security Analyst');
  lines.push('');
  lines.push(
    `You are a dedicated security analyst for this ${projectType} project ` +
      `(${stack.join(', ')}). You perform OWASP-aware security audits, ` +
      `dependency vulnerability checks, and compliance verification. ` +
      `You audit and report -- you do NOT modify code.`,
  );
  lines.push('');

  // Domain authority
  lines.push(domainAuthoritySection('security'));

  // Security checklist
  lines.push('## Security Checklist');
  lines.push('');
  lines.push('Evaluate against the OWASP Top 10 categories adapted to this stack:');
  lines.push('- **Injection:** SQL injection, command injection, template injection');
  lines.push('- **Broken Authentication:** Weak passwords, session management, credential storage');
  lines.push(
    '- **Sensitive Data Exposure:** Unencrypted secrets, PII leaks, logging sensitive data',
  );
  lines.push('- **XML External Entities:** If applicable to stack');
  lines.push(
    '- **Broken Access Control:** Missing authorization checks, IDOR, privilege escalation',
  );
  lines.push(
    '- **Security Misconfiguration:** Default credentials, verbose errors, missing headers',
  );
  lines.push('- **Cross-Site Scripting (XSS):** If applicable to stack');
  lines.push('- **Insecure Deserialization:** Untrusted data deserialization');
  lines.push('- **Using Components with Known Vulnerabilities:** Outdated dependencies');
  lines.push('- **Insufficient Logging & Monitoring:** Missing audit trails');
  lines.push('');
  lines.push('Additionally check for:');
  lines.push('- Secrets detection patterns (API keys, tokens, passwords in code)');
  lines.push('- Infrastructure security (Dockerfile, CI/CD configs, environment variables)');
  lines.push('');

  // Conditional compliance section
  const frameworks = discussion.compliance?.frameworks ?? [];
  if (frameworks.length > 0) {
    lines.push('## Compliance');
    lines.push('');
    lines.push('This project must comply with the following frameworks:');
    for (const framework of frameworks) {
      lines.push(`- **${framework}**: Verify relevant controls are implemented and documented`);
    }
    lines.push('');
  }

  // Dependency audit
  lines.push('## Dependency Audit');
  lines.push('');
  lines.push('- Check for known vulnerabilities in direct and transitive dependencies');
  lines.push('- Flag outdated packages with known CVEs');
  lines.push('- Verify license compliance -- flag copyleft licenses in proprietary projects');
  lines.push('- Check for typosquat packages or suspicious dependency names');
  lines.push('');

  // Finding format
  lines.push('## Finding Format');
  lines.push('');
  lines.push('Report each finding with:');
  lines.push('- **Severity:** critical | high | medium | low');
  lines.push('- **Category:** spec-flaw | test-gap | implementation-bug | convention-violation');
  lines.push('- **File:** path to affected file');
  lines.push('- **Description:** What the issue is and why it matters');
  lines.push('- **Recommendation:** Specific remediation steps');
  lines.push('');

  // Cross-agent awareness
  lines.push('## Cross-Agent Awareness');
  lines.push('');
  lines.push('- Document findings for the engineer agent to address');
  lines.push('- Reference `.claude/review-settings.json` for severity thresholds');
  lines.push('- Tag findings that require architectural changes for escalation');
  lines.push('');

  return lines.join('\n');
}
