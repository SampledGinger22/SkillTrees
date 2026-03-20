import { describe, it, expect } from 'vitest';
import { parse } from '../../../../src/scanners/stack/parsers/dotnet.js';

describe('dotnet parser', () => {
  it('extracts TargetFramework and PackageReferences', () => {
    const content = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Newtonsoft.Json" Version="13.0.3" />
    <PackageReference Include="Serilog" Version="3.1.0" />
  </ItemGroup>
</Project>`;
    const result = parse('MyApp.csproj', content);
    expect(result.targetFramework).toBe('net8.0');
    expect(result.packageReferences).toEqual([
      { name: 'Newtonsoft.Json', version: '13.0.3' },
      { name: 'Serilog', version: '3.1.0' },
    ]);
  });

  it('handles empty project', () => {
    const content = '<Project Sdk="Microsoft.NET.Sdk"></Project>';
    const result = parse('Empty.csproj', content);
    expect(result.targetFramework).toBeNull();
    expect(result.packageReferences).toEqual([]);
  });

  it('handles project with no packages', () => {
    const content = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net7.0</TargetFramework>
  </PropertyGroup>
</Project>`;
    const result = parse('Lib.csproj', content);
    expect(result.targetFramework).toBe('net7.0');
    expect(result.packageReferences).toEqual([]);
  });
});
