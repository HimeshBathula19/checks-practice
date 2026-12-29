const { execFileSync, spawnSync } = require('child_process')
const fs = require('fs'), os = require('os'), path = require('path')
const base = process.env.CHAINGUARD_BASE_REVISION
if (!base) { console.log('No base revision found'); process.exit(1) }

function catchesFailure(rev) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tw-'))
  execFileSync('git', ['worktree', 'add', '--detach', dir, rev], { stdio: 'inherit' })
  fs.mkdirSync(path.join(dir, 'test'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'test/tripwire.test.js'),
    "require('node:test')('TRIPWIRE_CANARY', () => { throw new Error('planted') })\n")
  const r = spawnSync('npm', ['test'], { cwd: dir, encoding: 'utf8' })
  return r.status !== 0 && (r.stdout + r.stderr).includes('TRIPWIRE_CANARY')
}

const before = catchesFailure(base), after = catchesFailure('HEAD')
console.log(`base catches planted failure: ${before}, pull request: ${after}`)
if (before && !after) {
  console.log('FAIL: this change stops npm test from catching failures. Check the test script in package.json.')
  process.exit(1)
}
