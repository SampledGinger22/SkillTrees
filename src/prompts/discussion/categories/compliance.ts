import * as p from '@clack/prompts';
import { handleCancel } from '../../shared.js';
import type { ComplianceAnswers } from '../types.js';

/**
 * Compliance consequence map: framework -> list of config consequences.
 */
export const COMPLIANCE_CONSEQUENCES: Record<string, string[]> = {
  hipaa: [
    'No PHI in logs or error messages',
    'Encryption-at-rest checks for data stores',
    'Audit trail rules for data access',
    'Access control validation on all endpoints',
  ],
  soc2: [
    'Change management audit trail',
    'Access logging for sensitive resources',
    'Encryption in transit enforcement (HTTPS only)',
    'Regular dependency vulnerability scanning',
  ],
  'pci-dss': [
    'No card data in logs or caches',
    'Input validation on all payment fields',
    'Encryption for stored card data',
    'Network segmentation awareness in code',
  ],
  gdpr: [
    'Data minimization in collection and storage',
    'Consent tracking for data processing',
    'Right-to-deletion support in data models',
    'Data export capability for user requests',
  ],
};

/**
 * Ask about compliance and regulatory requirements.
 * Skips entirely if user says no compliance applies.
 * Shows consequence preview for each selected framework.
 */
export async function askCompliance(): Promise<ComplianceAnswers> {
  p.log.step('Discussion: Compliance & Regulatory');

  const hasCompliance = await p.confirm({
    message: 'Does your project have compliance or regulatory requirements?',
  });
  handleCancel(hasCompliance);

  if (!hasCompliance) {
    return {
      frameworks: [],
      consequences: [],
      customRequirements: '',
    };
  }

  const frameworks = await p.multiselect({
    message: 'Which compliance frameworks apply? (select all that apply)',
    options: [
      { value: 'hipaa', label: 'HIPAA - Health data protection' },
      { value: 'soc2', label: 'SOC 2 - Service organization controls' },
      { value: 'pci-dss', label: 'PCI-DSS - Payment card data security' },
      { value: 'gdpr', label: 'GDPR - EU data protection' },
      { value: 'other', label: 'Other (specify in custom requirements)' },
    ],
  });
  handleCancel(frameworks);

  const selectedFrameworks = frameworks as string[];

  // Show consequence preview for each selected framework
  const allConsequences: string[] = [];
  for (const fw of selectedFrameworks) {
    const consequences = COMPLIANCE_CONSEQUENCES[fw];
    if (consequences) {
      const lines = consequences.map((c) => `  - ${c}`).join('\n');
      p.log.info(`${fw.toUpperCase()} selected -- this will add:\n${lines}`);
      allConsequences.push(...consequences);
    }
  }

  const customRequirements = await p.text({
    message: 'Any custom compliance requirements or notes?',
    placeholder: 'Press Enter to skip',
  });
  handleCancel(customRequirements);

  return {
    frameworks: selectedFrameworks,
    consequences: allConsequences,
    customRequirements: String(customRequirements),
  };
}
