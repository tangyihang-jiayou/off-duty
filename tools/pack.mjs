// Run "node tools/pack.mjs" to build the game for file:// or offline sharing.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const read = name => readFileSync(name, 'utf8')
const data = name => 'data:image/' + name.split('.').at(-1) + ';base64,' + readFileSync(name).toString('base64')
const files = {}
for (const dir of ['assets','assets/world']) {
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.webp')) continue
    const path = dir + '/' + file
    files[path] = data(path)
  }
}
const html = read('index.html')
  .replace('<script async src="previews.js"></script>', '')
  .replaceAll('assets/icon.png', data('assets/icon.png'))
  .replace('<body>', () => '<body>\n<script>window.ASSETS=' + JSON.stringify(files) + '</script>')
  .replace(/<script src="([a-z]+\.js)(?:\?v=\d+)?"><\/script>/g, (_, name) => '<script>\n' + read(name) + '\n</script>')
mkdirSync('dist', {recursive:true})
writeFileSync('dist/不上班.html',html)
console.log('dist/不上班.html')
