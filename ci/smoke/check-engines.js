// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readdirSync } = require('node:fs');
const path = require('node:path');

const packageNames = [
  'duroxide',
  'duroxide-darwin-arm64',
  'duroxide-darwin-x64',
  'duroxide-linux-arm64-gnu',
  'duroxide-linux-x64-gnu',
  'duroxide-windows-x64',
];

function checkPackedEngines(directory) {
  const manifests = readdirSync(directory)
    .filter((name) => name.endsWith('.tgz'))
    .map((name) => JSON.parse(execFileSync(
      'tar', ['-xOf', path.resolve(directory, name), 'package/package.json'],
      { encoding: 'utf8' },
    )));

  assert.deepEqual(
    manifests.map((manifest) => manifest.name).sort(),
    packageNames,
    'Expected exactly the main package and all five platform tarballs',
  );
  const main = manifests.find((manifest) => manifest.name === 'duroxide');
  assert.equal(main.engines?.node, '>=22', 'duroxide must declare engines.node >=22');
  for (const manifest of manifests) {
    assert.equal(
      manifest.engines?.node, main.engines.node,
      `${manifest.name} engines.node must match duroxide (>=22)`,
    );
  }
}

if (require.main === module) {
  assert.equal(process.argv.length, 3, 'Usage: node ci/smoke/check-engines.js <tarball-directory>');
  checkPackedEngines(process.argv[2]);
  console.log('All six packed engines.node values match >=22');
}

module.exports = { checkPackedEngines };
