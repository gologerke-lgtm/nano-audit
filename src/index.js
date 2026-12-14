import fs from 'node:fs/promises';
import path from 'node:path';

const RISKY_SCRIPTS = ['preinstall', 'install', 'postinstall', 'preuninstall', 'postuninstall'];

export async function auditPackage(targetDir = '.') {
  const root = path.resolve(targetDir);
  const findings = [];
  let pkg = null;

  try {
    const raw = await fs.readFile(path.join(root, 'package.json'), 'utf8');
    pkg = JSON.parse(raw);
  } catch {
    return {
      target: root,
      passed: false,
      score: 0,
      summary: { totalDependencies: 0, findingsCount: 1 },
      findings: [{ severity: 'high', rule: 'missing-package-json', message: 'No valid package.json found' }]
    };
  }

  // 1. Check for risky lifecycle scripts
  const scripts = pkg.scripts || {};
  for (const hook of RISKY_SCRIPTS) {
    if (typeof scripts[hook] === 'string' && scripts[hook].trim().length > 0) {
      findings.push({
        severity: 'high',
        rule: 'lifecycle-script',
        message: `Lifecycle hook "${hook}" executes automatically on install: ${scripts[hook]}`
      });
    }
  }

  // 2. Check dependency version pinning & protocols
  const depGroups = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
  let totalDependencies = 0;

  for (const group of depGroups) {
    const deps = pkg[group] || {};
    for (const [name, version] of Object.entries(deps)) {
      totalDependencies++;
      if (version === '*' || version === 'latest' || version === '') {
        findings.push({
          severity: 'high',
          rule: 'unpinned-wildcard',
          message: `Unpinned version "${version}" for ${name} in ${group}`
        });
      } else if (typeof version === 'string' && version.startsWith('http://')) {
        findings.push({
          severity: 'high',
          rule: 'insecure-tarball-url',
          message: `Insecure HTTP URL for ${name} in ${group}: ${version}`
        });
      }
    }
  }

  // 3. Check lockfile & .env hygiene
  const hasLockfile = await fileExists(path.join(root, 'package-lock.json'));
  if (totalDependencies > 0 && !hasLockfile) {
    findings.push({
      severity: 'medium',
      rule: 'missing-lockfile',
      message: 'Dependencies declared without a package-lock.json for deterministic installs'
    });
  }

  const hasEnv = await fileExists(path.join(root, '.env'));
  if (hasEnv) {
    let gitignore = '';
    try {
      gitignore = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
    } catch {}
    if (!gitignore.split(/\r?\n/).some((line) => line.trim() === '.env' || line.trim() === '*.env')) {
      findings.push({
        severity: 'high',
        rule: 'unignored-env',
        message: '.env file exists without an explicit .env entry in .gitignore'
      });
    }
  }

  // 4. Metadata hygiene
  if (!pkg.license) {
    findings.push({
      severity: 'low',
      rule: 'missing-license',
      message: 'package.json is missing a "license" field'
    });
  }

  const penalties = { high: 25, medium: 10, low: 5 };
  const deduction = findings.reduce((sum, f) => sum + (penalties[f.severity] || 5), 0);
  const score = Math.max(0, 100 - deduction);
  const hasHigh = findings.some((f) => f.severity === 'high');

  return {
    target: root,
    name: pkg.name || path.basename(root),
    passed: !hasHigh && score >= 80,
    score,
    summary: {
      totalDependencies,
      findingsCount: findings.length
    },
    findings
  };
}

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}
