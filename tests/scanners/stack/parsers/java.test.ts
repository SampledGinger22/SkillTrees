import { describe, it, expect } from 'vitest';
import { parse } from '../../../../src/scanners/stack/parsers/java.js';

describe('java parser', () => {
  it('extracts groupId and artifactId', () => {
    const content = `<project>
  <groupId>com.example</groupId>
  <artifactId>myapp</artifactId>
</project>`;
    const result = parse('pom.xml', content);
    expect(result.groupId).toBe('com.example');
    expect(result.artifactId).toBe('myapp');
  });

  it('extracts dependencies', () => {
    const content = `<project>
  <groupId>com.example</groupId>
  <artifactId>myapp</artifactId>
  <dependencies>
    <dependency>
      <groupId>org.springframework</groupId>
      <artifactId>spring-web</artifactId>
    </dependency>
    <dependency>
      <groupId>com.fasterxml</groupId>
      <artifactId>jackson-core</artifactId>
    </dependency>
  </dependencies>
</project>`;
    const result = parse('pom.xml', content);
    expect(result.dependencies).toContain('spring-web');
    expect(result.dependencies).toContain('jackson-core');
  });

  it('detects Spring Boot', () => {
    const content = `<project>
  <parent>
    <artifactId>spring-boot-starter-parent</artifactId>
  </parent>
  <groupId>com.example</groupId>
  <artifactId>demo</artifactId>
</project>`;
    const result = parse('pom.xml', content);
    expect(result.hasSpringBoot).toBe(true);
  });

  it('detects Jakarta', () => {
    const content = `<project>
  <groupId>com.example</groupId>
  <artifactId>app</artifactId>
  <dependencies>
    <dependency>
      <groupId>jakarta.servlet</groupId>
      <artifactId>jakarta.servlet-api</artifactId>
    </dependency>
  </dependencies>
</project>`;
    const result = parse('pom.xml', content);
    expect(result.hasJakarta).toBe(true);
  });

  it('returns nulls for missing fields', () => {
    const content = '<project></project>';
    const result = parse('pom.xml', content);
    expect(result.groupId).toBeNull();
    expect(result.artifactId).toBeNull();
    expect(result.dependencies).toEqual([]);
    expect(result.hasSpringBoot).toBe(false);
    expect(result.hasJakarta).toBe(false);
  });
});
