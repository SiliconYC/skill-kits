const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync, existsSync } = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const root = __dirname
const script = readFileSync(path.join(root, 'vitro/vitro-test-scope/scripts/web.cjs'), 'utf8')

function launch(args, status = 0, windowsDefault = false) {
  const calls = []
  const target = path.join(root, '测试 工作树')
  const proc = {
    env: { VITRO_SCOPE_PYTHON: process.execPath, VITRO_SCOPE_CLI: __filename },
    argv: ['node', ...args],
    platform: process.platform,
    cwd: () => target,
  }
  if (windowsDefault) {
    proc.platform = 'win32'
    delete proc.env.VITRO_SCOPE_CLI
  }
  vm.runInNewContext(script, {
    process: proc,
    console: { error() {} },
    require(name) {
      if (windowsDefault && name === 'node:path') return path.win32
      if (windowsDefault && name === 'node:fs') return { existsSync: () => true }
      if (name !== 'node:child_process') return require(name)
      return {
        spawnSync(file, argv, options) {
          calls.push({ file, argv: Array.from(argv), options })
          return { status }
        },
      }
    },
  })
  return { calls, code: proc.exitCode, target }
}

test('提交验证只使用当前工作树，保留退出码并将标准流交给调用方', () => {
  const { calls, code, target } = launch(['verify', '--', '--output', '结果.json'], 4)
  assert.equal(code, 4)
  assert.equal(calls.length, 1)
  const { file, argv, options } = calls[0]
  assert.equal(file, process.execPath)
  assert.deepEqual(argv, ['-I', '-B', '-X', 'utf8', __filename, 'verify', '--root', target,
    '--output', '结果.json', '--staged', '--progress'])
  assert.equal(options.shell, false)
  assert.equal(options.stdio, 'inherit')
})

test('核验和预览不会附加工作树比较基准或重复执行开关', () => {
  for (const args of [['--check', 'receipt'], ['--plan']]) {
    const { calls } = launch(['verify', '--staged', '--progress', ...args])
    const argv = calls[0].argv
    assert.equal(argv.filter(x => x === '--staged').length, 1)
    assert.equal(argv.filter(x => x === '--progress').length, 1)
    assert.ok(args.every(x => argv.includes(x)))
    assert.ok(!argv.includes('--base') && !argv.includes('--run'))
  }
})

test('跨仓库验证级别和回执约束原样转交可信入口', () => {
  for (const tier of ['auto', 'affected', 'audit']) {
    for (const extra of [[], ['--check', 'verified']]) {
      const { argv, options } = launch(['verify', '--tier', tier, ...extra]).calls[0]
      assert.deepEqual(argv.slice(-4 - extra.length), ['--tier', tier, ...extra, '--staged', '--progress'])
      assert.equal(options.shell, false)
    }
  }
})

test('统一模式和诊断入口保持各自的工作树参数', () => {
  const { argv } = launch(['verify', '--mode', 'audit']).calls[0]
  assert.deepEqual(argv.slice(-4), ['--mode', 'audit', '--staged', '--progress'])
  const diag = launch(['diagnose', '--run-id', 'abc']).calls[0].argv
  assert.deepEqual(diag.slice(-5), ['diagnose', '--root', path.join(root, '测试 工作树'), '--run-id', 'abc'])
  assert.equal(launch(['diagnose', '--root', 'other']).code, 2)
})

test('日常查询与原有网页动作保留原义，拒绝改写工作树', () => {
  assert.deepEqual(launch(['select']).calls[0].argv.slice(-2), ['--base', 'HEAD'])
  const check = launch(['check', '--changed', 'src/游戏.ts']).calls[0].argv
  assert.deepEqual(check.slice(-6), ['--changed', 'src/游戏.ts', '--stage', 'check', '--run', '--progress'])
  for (const args of [['verify', '--root=elsewhere'], ['verify', '--run'], ['plan', '--run'], ['unknown']]) {
    const { calls, code } = launch(args)
    assert.equal(code, 2)
    assert.equal(calls.length, 0)
  }
})

test('参与提交验证的 Skill 身份与文内相对链接有效', () => {
  const skills = ['tenet-git-branch-workflow', 'tenet-github-repo-init', 'tenet-python-testing',
    'tenet-test-architecture', 'tenet-react-testing', 'tenet-repository-test-gate', 'vitro-python-testing', 'vitro-test-scope']
  for (const name of skills) {
    const dir = path.join(root, name.split('-')[0], name)
    const body = readFileSync(path.join(dir, 'SKILL.md'), 'utf8')
    assert.equal(/^name:\s*(\S+)\s*$/m.exec(body)?.[1], name)
    for (const [, link] of body.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (!/^[a-z]+:|^\//i.test(link)) assert.ok(existsSync(path.resolve(dir, link)), name + ' → ' + link)
    }
  }
})

test('飞将同步要求顶层目录是技能系列，仓库元数据 .cm 除外', () => {
  const files = require('node:child_process').execFileSync('git', ['ls-files', '-z'], {
    cwd: root, encoding: 'utf8'
  }).split('\0').filter(Boolean)
  const series = new Set()
  const children = new Set()
  for (const file of files) {
    const parts = file.split('/')
    if (parts.length < 2 || parts[0] === '.cm') continue
    series.add(parts[0])
    if (parts.length >= 3) children.add(parts[0] + '/' + parts[1])
  }
  assert.ok(series.size)
  for (const name of series) {
    assert.ok([...children].some(dir => dir.startsWith(name + '/')), name)
  }
  for (const dir of children) {
    const [name, skill] = dir.split('/')
    assert.ok(skill.startsWith(name + '-'), dir)
    assert.ok(files.includes(dir + '/SKILL.md'), dir)
  }
})

test('Windows 默认使用本地持续集成，排队和动作时限分别传递', () => {
  const args = ['--queue-timeout', '15', '--timeout', '3600']
  const { calls, code } = launch(['verify', ...args], 0, true)
  assert.equal(code, 0)
  assert.equal(calls[0].argv[4], 'D:/02-Coding/vitro_union/lab/孵化器/本地持续集成/__main__.py')
  assert.deepEqual(calls[0].argv.slice(8,12), args)
})

test('修改后自动重验不隐式续跑，强制重验仍原样传递', () => {
  for (const flags of [[], ['--force'], ['--mode', 'audit']]) {
    const { calls, code } = launch(['verify', ...flags], 0, true)
    assert.equal(code, 0)
    assert.equal(calls.length, 1)
    assert.deepEqual(calls[0].argv.slice(8), [...flags, '--staged', '--progress'])
  }
})

test('续跑仅将失败编号、隔离选项及原范围传给提交验证', () => {
  const flags = ['--resume', '0123456789abcdef'.repeat(2), '--isolate-pytest', '--pytest', 'tests/unit']
  const { calls, code } = launch(['verify', ...flags], 4, true)
  assert.equal(code, 4)
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].argv.slice(8), [...flags, '--staged', '--progress'])
})
