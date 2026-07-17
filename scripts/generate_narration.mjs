import { execFile } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { NARRATION_CUES } from '../src/content/narrationContent.js'

const run = promisify(execFile)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const output = path.join(root, 'public', 'assets', 'narration')
const voice = 'zh-CN-XiaoxiaoNeural'

await mkdir(output, { recursive: true })

async function generate(entry) {
  const target = path.join(output, `${entry.id}.mp3`)
  await run('edge-tts', [
    '--voice', voice,
    '--rate=-6%',
    '--text', entry.text,
    '--write-media', target,
  ], { windowsHide: true, timeout: 60_000 })
  return target
}

for (let index = 0; index < NARRATION_CUES.length; index += 4) {
  const batch = NARRATION_CUES.slice(index, index + 4)
  const paths = await Promise.all(batch.map(generate))
  paths.forEach((target) => console.log(path.relative(root, target)))
}
