// Bundle the Windows build-machine tools together with their distribution license.
const { execFileSync } = require('node:child_process')
const { copyFile, mkdir, stat } = require('node:fs/promises')
const path = require('node:path')

exports.default = async function packageMedia(context) {
  if (context.electronPlatformName !== 'win32') return
  const exe = execFileSync('where.exe', ['ffmpeg.exe'], { encoding: 'utf8', windowsHide: true }).trim().split(/\r?\n/)[0]
  const bin = path.dirname(exe)
  const license = path.join(bin, '..', 'LICENSE.txt')
  const files = [exe, path.join(bin, 'ffprobe.exe'), license]
  for (const file of files) await stat(file)
  const target = path.join(context.appOutDir, 'resources', 'media-tools')
  await mkdir(target, { recursive: true })
  for (const file of files) await copyFile(file, path.join(target, path.basename(file)))
  for (const tool of ['ffmpeg.exe', 'ffprobe.exe']) {
    execFileSync(path.join(target, tool), ['-version'], {
      cwd: target, env: { ...process.env, PATH: process.env.SystemRoot + '\\System32' },
      windowsHide: true, stdio: 'ignore', timeout: 10000
    })
  }
}
