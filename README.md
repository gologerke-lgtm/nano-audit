# nano-audit

[![CI](https://github.com)](https://github.com)

**Zero-dependency Node.js supply-chain, \`package.json\`, and lockfile security auditor.**

Part of the zero-dependency **[nano-ops-cli](https://github.com)** DevSecOps ecosystem.

## Installation

~~~bash
git clone https://github.com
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

* \`auditPackage\`

## Testing

~~~bash
npm test
~~~

## License

MIT
