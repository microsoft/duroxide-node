// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = readFileSync(path.join(root, 'lib', 'duroxide.js'), 'utf8');
const manifest = require('../package.json');

describe('native loader diagnostics', () => {
  it('still exports the SDK when native bindings load successfully', () => {
    const context = {
      module: { exports: {} },
      require(name) {
        assert.equal(name, '../index.js');
        return {};
      },
    };
    vm.runInNewContext(source, context);
    for (const name of ['SqliteProvider', 'PostgresProvider', 'Client', 'Runtime']) {
      assert.equal(typeof context.module.exports[name], 'function');
    }
  });

  it('explains a missing optional package through the real generated loader', (t) => {
    const directory = mkdtempSync(path.join(os.tmpdir(), 'duroxide-loader-'));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    mkdirSync(path.join(directory, 'lib'));
    copyFileSync(path.join(root, 'index.js'), path.join(directory, 'index.js'));
    copyFileSync(path.join(root, 'package.json'), path.join(directory, 'package.json'));
    copyFileSync(path.join(root, 'lib', 'duroxide.js'), path.join(directory, 'lib', 'duroxide.js'));
    const script = `
      const assert = require('node:assert/strict');
      assert.throws(() => require('./lib/duroxide'), (error) => {
        assert.match(error.message, /Cannot find module 'duroxide-/);
        assert.match(error.message, /running on Node.js older than 22/);
        assert.match(error.message, /installing with Node.js older than 22/);
        assert.match(error.message, /install-time Node.js version/);
        assert.match(error.message, /Other causes include omitted optional dependencies/);
        assert.match(error.message, /reinstall with optional dependencies enabled/);
        assert.equal(error.cause.code, 'MODULE_NOT_FOUND');
        assert.equal(error.code, 'MODULE_NOT_FOUND');
        assert.equal(error.requireStack, error.cause.requireStack);
        assert.ok(error.message.startsWith(error.cause.message));
        assert.match(error.cause.stack, /index.js/);
        assert.ok(error.cause.requireStack.some((file) => file.endsWith('index.js')));
        return true;
      });
    `;
    const child = spawnSync(process.execPath, ['-e', script], {
      cwd: directory, encoding: 'utf8', env: { ...process.env, NODE_PATH: '' }, timeout: 10000,
    });
    assert.equal(child.status, 0, child.stderr || String(child.error));
  });

  it('keeps the original error and its existing cause', () => {
    const cause = new Error('underlying failure');
    const original = new Error("Cannot find module 'duroxide-linux-x64-gnu'", { cause });
    original.code = 'MODULE_NOT_FOUND';
    original.requireStack = ['index.js', 'lib/duroxide.js'];
    assert.throws(() => vm.runInNewContext(source, {
      require(name) {
        if (name === '../package.json') return manifest;
        throw original;
      },
    }), (error) => {
      assert.equal(error.cause, original);
      assert.equal(error.cause.cause, cause);
      assert.equal(error.code, original.code);
      assert.equal(error.requireStack, original.requireStack);
      return true;
    });
  });

  for (const packageName of ['duroxide-linux-x64-musl', 'duroxide-win32-arm64', 'duroxide-freebsd-x64']) {
    it(`does not give reinstall or Node-version advice for unpublished ${packageName}`, () => {
      const original = new Error(`Cannot find module '${packageName}'`);
      original.code = 'MODULE_NOT_FOUND';
      assert.throws(() => vm.runInNewContext(source, {
        require(name) {
          if (name === '../package.json') return manifest;
          throw original;
        },
      }), (error) => {
        assert.equal(error, original);
        assert.doesNotMatch(error.message, /Node.js|reinstall/);
        return true;
      });
    });
  }

  it('preserves the native error when the package manifest cannot be read', () => {
    const original = new Error("Cannot find module 'duroxide-linux-x64-gnu'");
    original.code = 'MODULE_NOT_FOUND';
    assert.throws(() => vm.runInNewContext(source, {
      require(name) {
        if (name === '../package.json') throw new SyntaxError('Invalid package manifest');
        throw original;
      },
    }), (error) => error === original);
  });

  it('preserves the native error when the manifest has no optional dependencies', () => {
    const original = new Error("Cannot find module 'duroxide-linux-x64-gnu'");
    original.code = 'MODULE_NOT_FOUND';
    assert.throws(() => vm.runInNewContext(source, {
      require(name) {
        if (name === '../package.json') return {};
        throw original;
      },
    }), (error) => error === original);
  });

  for (const [code, message] of [
    ['MODULE_NOT_FOUND', "Cannot find module 'unrelated-dependency'"],
    ['MODULE_NOT_FOUND', "Cannot find module '../index.js'"],
    ['ERR_DLOPEN_FAILED', 'Native library could not be opened'],
    [undefined, 'Unsupported architecture'],
  ]) {
    it(`does not replace unrelated load errors: ${message}`, () => {
      const original = new Error(message);
      original.code = code;
      assert.throws(() => vm.runInNewContext(source, {
        require() { throw original; },
      }), (error) => error === original);
    });
  }
});
