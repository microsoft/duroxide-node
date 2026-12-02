// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { checkPackedEngines } = require('../ci/smoke/check-engines');
const { name, optionalDependencies } = require('../package.json');

function packedManifests(t, change = () => {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'duroxide-engines-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const directory = path.join(root, 'tarballs');
  const packageDirectory = path.join(root, 'package');
  mkdirSync(directory);
  mkdirSync(packageDirectory);
  const manifests = [name, ...Object.keys(optionalDependencies)]
    .map((name) => ({ name, version: '0.4.0', engines: { node: '>=22' } }));
  change(manifests);
  for (const [index, manifest] of manifests.entries()) {
    writeFileSync(path.join(packageDirectory, 'package.json'), JSON.stringify(manifest));
    execFileSync('tar', [
      '-czf', path.join('tarballs', `${index}.tgz`), 'package/package.json',
    ], { cwd: root });
  }
  return directory;
}

describe('packed runtime requirements', () => {
  it('the CLI succeeds on valid tarballs and fails when all six have the wrong floor', (t) => {
    const checker = path.join(__dirname, '..', 'ci', 'smoke', 'check-engines.js');
    for (const floor of ['>=22', '>=18']) {
      const directory = packedManifests(t, (manifests) => {
        for (const manifest of manifests) manifest.engines.node = floor;
      });
      const child = spawnSync(process.execPath, [checker, path.basename(directory)], {
        cwd: path.dirname(directory), encoding: 'utf8', timeout: 10000,
      });
      assert.ifError(child.error);
      if (floor === '>=22') {
        assert.equal(child.status, 0, child.stderr);
        assert.match(child.stdout, /All six packed engines.node values match >=22/);
      } else {
        assert.notEqual(child.status, 0);
        assert.match(child.stderr, /must declare engines.node >=22/);
      }
    }
  });

  it('accepts all six tarballs with engines.node >=22', (t) => {
    checkPackedEngines(packedManifests(t));
  });

  for (const floor of ['>=18', '>=20', '>=24']) {
    it(`rejects all six agreeing on the wrong floor ${floor}`, (t) => {
      const directory = packedManifests(t, (manifests) => {
        for (const manifest of manifests) manifest.engines.node = floor;
      });
      assert.throws(() => checkPackedEngines(directory), /must declare engines.node >=22/);
    });
  }

  it('rejects all six missing engines', (t) => {
    const directory = packedManifests(t, (manifests) => {
      for (const manifest of manifests) delete manifest.engines;
    });
    assert.throws(() => checkPackedEngines(directory), /must declare engines.node >=22/);
  });

  for (const name of Object.keys(optionalDependencies)) {
    it(`rejects a missing floor in ${name}`, (t) => {
      const directory = packedManifests(t, (manifests) => {
        manifests.find((manifest) => manifest.name === name).engines = {};
      });
      assert.throws(() => checkPackedEngines(directory), /engines.node must match/);
    });
  }

  it('rejects a platform floor that differs from the main package', (t) => {
    const directory = packedManifests(t, (manifests) => {
      manifests[1].engines.node = '>=18';
    });
    assert.throws(() => checkPackedEngines(directory), /engines.node must match/);
  });

  it('rejects a missing platform tarball', (t) => {
    const directory = packedManifests(t, (manifests) => manifests.pop());
    assert.throws(() => checkPackedEngines(directory), /all five platform tarballs/);
  });

  it('rejects a duplicate platform in place of another', (t) => {
    const directory = packedManifests(t, (manifests) => {
      manifests[1].name = manifests[2].name;
    });
    assert.throws(() => checkPackedEngines(directory), /all five platform tarballs/);
  });
});
