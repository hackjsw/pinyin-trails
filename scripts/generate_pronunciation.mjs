import { execFile } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { PINYIN_ITEMS } from '../src/content/pinyinContent.js'

const run = promisify(execFile)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const output = path.join(root, 'public', 'assets', 'pronunciation')
const voice = 'zh-CN-XiaoxiaoNeural'

await mkdir(output, { recursive: true })

async function generate(entry) {
  const target = path.join(output, `${entry.id}.mp3`)
  await run('edge-tts', [
    '--voice', voice,
    '--rate=-8%',
    '--text', entry.word,
    '--write-media', target,
  ], { windowsHide: true, timeout: 60_000 })
  return target
}

for (let index = 0; index < PINYIN_ITEMS.length; index += 4) {
  const batch = PINYIN_ITEMS.slice(index, index + 4)
  const paths = await Promise.all(batch.map(generate))
  paths.forEach((target) => console.log(path.relative(root, target)))
}
