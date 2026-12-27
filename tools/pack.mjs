// Build a first playable frame that needs only one request, plus a fully offline copy.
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
const shell = read('tools/base.html')
  .replace(/<script src="([a-z]+\.js)"><\/script>/g, (_, name) => '<script>\n' + read(name) + '\n</script>')
const online = shell.replace('<!--PREVIEWS-->', () => '<script>\n' + read('previews.js') + '</script>')
const offline = shell.replace('<!--PREVIEWS-->','')
  .replaceAll('assets/icon.png', data('assets/icon.png'))
  .replace('<body>', () => '<body>\n<script>window.ASSETS=' + JSON.stringify(files) + '</script>')
mkdirSync('dist', {recursive:true})
writeFileSync('index.html', online)
writeFileSync('dist/不上班.html',offline)
console.log('index.html + dist/不上班.html')
