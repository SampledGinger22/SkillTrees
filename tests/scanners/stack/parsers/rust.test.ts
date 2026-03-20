import { describe, it, expect } from 'vitest';
import { parse } from '../../../../src/scanners/stack/parsers/rust.js';

describe('rust parser', () => {
  it('extracts deps, edition, and features', () => {
    const content = `[package]
name = "myapp"
edition = "2021"

[dependencies]
serde = "1.0"
tokio = { version = "1", features = ["full"] }

[features]
default = ["serde"]
extra = []
`;
    const result = parse('Cargo.toml', content);
    expect(result.dependencies).toContain('serde');
    expect(result.dependencies).toContain('tokio');
    expect(result.edition).toBe('2021');
    expect(result.features).toContain('default');
    expect(result.features).toContain('extra');
  });

  it('handles minimal Cargo.toml', () => {
    const content = `[package]
name = "minimal"
`;
    const result = parse('Cargo.toml', content);
    expect(result.dependencies).toEqual([]);
    expect(result.edition).toBeNull();
    expect(result.features).toEqual([]);
  });

  it('handles empty features section', () => {
    const content = `[package]
name = "app"
edition = "2021"

[features]
`;
    const result = parse('Cargo.toml', content);
    expect(result.features).toEqual([]);
  });
});
