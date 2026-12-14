# nano-audit

[![CI](https://github.com/gologerke-lgtm/nano-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/gologerke-lgtm/nano-audit/actions/workflows/ci.yml)

**Zero-dependency Node.js supply-chain, `package.json`, and lockfile security auditor.**

Part of the zero-dependency **[nano-ops-cli](https://github.com/gologerke-lgtm/nano-ops-cli)** DevSecOps ecosystem.

## Installation

~~~bash
git clone https://github.com/gologerke-lgtm/nano-audit.git
cd nano-audit
npm link
~~~

## Usage

~~~js
import { auditPackage } from "nano-audit";

const report = await auditPackage(".");
console.log(report.passed, report.score, report.findings);
~~~

## Key Exports

* `auditPackage`

## Testing

~~~bash
npm test
~~~

## License

MIT
