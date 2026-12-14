import { readFileSync as read, writeFileSync as write } from 'node:fs'
const file = (p) => read(p, 'utf8')
const source = [
  'src/core/engine.js',
  'src/atlas/simulation.js',
  'src/atlas/cartography.js',
  'src/atlas/interface.js',
  'src/atlas/start.js',
]
  .map((p) =>
    file(p)
      .replace(/^import\s+[^;]*?from ['"][^'"]+['"];?\s*$/gm, '')
      .replace(/\bexport /g, ''),
  )
  .join('\n')
const data = {
  geo: JSON.parse(file('src/atlas/europe.json')),
  rules: JSON.parse(file('src/atlas/rules.json')),
}
const pixi = read('vendor/pixi.min.mjs').toString('base64')
const script = source.replace(
  /import\(['"]\.\.\/\.\.\/vendor\/pixi.min.mjs['"]\)/,
  "import('data:text/javascript;base64," + pixi + "')",
)
const credits = ['vendor/pixi.js@8.14.3.LICENSE', 'vendor/world-atlas.LICENSE']
  .map(file)
  .join('\n')
const html = file('index.html')
  .replace(
    '</body>',
    () =>
      '<script type="text/plain" id="licenses">' + credits + '</script></body>',
  )
  .replace(/<link[^>]+>/g, '')
  .replace(
    '</head>',
    () => '<style>' + file('src/atlas/atlas.css') + '</style></head>',
  )
  .replace(
    /<script[\s\S]*?<\/script>/,
    () =>
      '<script type="module">window.ATLAS_FILE=' +
      JSON.stringify(data) +
      ';\n' +
      script.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
write(process.argv[2] || 'Crown-of-Ages.html', html)
