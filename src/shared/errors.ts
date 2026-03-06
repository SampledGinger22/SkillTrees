export class ScannerError extends Error {
  public readonly scannerName: string;

  constructor(scannerName: string, message: string) {
    super(message);
    this.name = 'ScannerError';
    this.scannerName = scannerName;
  }
}

export class PipelineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PipelineError';
  }
}

export function isUserCancel(error: unknown): boolean {
  if (error && typeof error === 'object' && 'isCancel' in error) {
    return Boolean(error.isCancel);
  }
  return false;
}
