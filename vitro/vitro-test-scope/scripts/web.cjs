// pnpm 只负责把目标工作树和本次参数传给同一个受信任入口。依赖图、缓存与执行策略均在 lab。
const { existsSync } = require('node:fs')
const { homedir } = require('node:os')
const { isAbsolute, join } = require('node:path')
const { spawnSync } = require('node:child_process')

function tool(name, fallback) {
  const file = process.env[name] || fallback
  if (!file || !isAbsolute(file) || !existsSync(file))
    throw Error('请用 ' + name + ' 指定受信任的绝对路径。未安装依赖或启动构建。')
  return file
}

function run(argv) {
  const verb = argv.shift() || 'plan'
  const execute = ['quick', 'check', 'build', 'publish', 'gate'].includes(verb)
  if (!execute && !['select', 'plan', 'verify', 'diagnose'].includes(verb)) {
    throw Error('用法 pnpm scope verify [--plan | --check 回执编号] [--mode auto|affected|audit] 或 pnpm scope diagnose [--limit 数量 | --run-id 编号] 或 pnpm scope <select|plan|quick|check|build|publish|gate> [--changed 相对路径 | --base HEAD | --target 目标]')
  }
  if (argv[0] === '--') argv.shift()
  if (argv.some(arg => /^--(?:root|run)(=|$)/.test(arg) || (execute && /^--stage(=|$)/.test(arg))))
    throw Error('工作树由当前目录确定，执行与阶段由 pnpm scope 后的子命令确定。')
  const win = process.platform === 'win32'
  const python = tool('VITRO_SCOPE_PYTHON', join(homedir(), '.conda', 'envs', 'vt', win ? 'python.exe' : 'bin/python'))
  const base = 'D:/02-Coding/vitro_union/lab/孵化器/'
  const current = base + '本地持续集成/__main__.py'
  const selector = tool('VITRO_SCOPE_CLI', win ? (existsSync(current) ? current : base + '测试范围筛选器/__main__.py') : '')
  const command = ['verify', 'select', 'diagnose'].includes(verb) ? verb : 'web'
  if (command === 'verify') {
    if (!argv.includes('--staged')) argv.push('--staged')
    if (!argv.includes('--progress')) argv.push('--progress')
  } else if (command !== 'diagnose' && !argv.some(arg => /^--(?:base|changed|changes-file|target)(=|$)/.test(arg))) {
    argv.push('--base', 'HEAD')
  }
  if (execute) argv.push('--stage', verb, '--run', '--progress')
  const env = { ...process.env }
  if (win && !env.VITRO_SHOWCASE_CLI) {
    env.VITRO_SHOWCASE_CLI = join(selector, '../../..', 'A_应用/x100_开发组/x411_百川/橱窗/cli.mjs')
  }
  const result = spawnSync(python, ['-I', '-B', '-X', 'utf8', selector, command, '--root', process.cwd(), ...argv],
    { stdio: 'inherit', shell: false, windowsHide: true, env })
  if (result.error) throw result.error
  return result.status ?? 1
}

try {
  process.exitCode = run(process.argv.slice(1))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
