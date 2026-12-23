import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const root = process.cwd()
const components = path.join(root, 'apps/docs/components')
const zhComponents = path.join(root, 'apps/docs/zh/components')
const demos = path.join(components, 'demos')
const pages = (await readdir(components)).filter(
  (name) => name.endsWith('.md') && name !== 'index.md',
)
const errors = []

function headings(source) {
  return source
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.trim())
}

function headingLevels(source) {
  return source
    .split('\n')
    .filter((line) => /^#{2,3} /.test(line))
    .map((line) => line.slice(0, line.indexOf(' ')))
}

function fencedCode(source) {
  return [...source.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1])
}

const guideRoot = path.join(root, 'apps/docs/guide')
const zhGuideRoot = path.join(root, 'apps/docs/zh/guide')

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const target = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await markdownFiles(target)))
    else if (entry.name.endsWith('.md')) files.push(target)
  }
  return files
}

function isRedirect(source) {
  return /http-equiv:\s*refresh/.test(source)
}

const guidePages = await markdownFiles(guideRoot)
for (const enPath of guidePages) {
  const relative = path.relative(guideRoot, enPath)
  const zhPath = path.join(zhGuideRoot, relative)
  const en = await readFile(enPath, 'utf8')
  let zh
  try {
    zh = await readFile(zhPath, 'utf8')
  } catch {
    errors.push(`guide/${relative}: missing Chinese mirror`)
    continue
  }
  if (isRedirect(en) || isRedirect(zh)) continue
  if (!/^#\s+/m.test(en)) errors.push(`guide/${relative}: missing H1`)
  if (headingLevels(en).join(',') !== headingLevels(zh).join(',')) {
    errors.push(`guide/${relative}: EN and ZH heading levels differ`)
  }
}

const oldGuideRoutes = new Set([
  '/guide/',
  '/guide/installation',
  '/guide/updating',
  '/guide/design',
  '/guide/theme',
  '/guide/gestures',
])
const markdownSources = [
  ...(await markdownFiles(path.join(root, 'apps/docs/components'))),
  ...(await markdownFiles(path.join(root, 'apps/docs/zh/components'))),
  ...guidePages,
  ...(await markdownFiles(zhGuideRoot)),
]
for (const sourcePath of markdownSources) {
  const source = await readFile(sourcePath, 'utf8')
  const prose = source.replace(/```[^\n]*\n[\s\S]*?```/g, '')
  for (const match of prose.matchAll(/\]\(((?:\/zh)?\/guide\/[^)\s#]*)(?:#[^)]*)?\)/g)) {
    const route = match[1]
    if (oldGuideRoutes.has(route)) {
      errors.push(`${path.relative(root, sourcePath)}: old guide route ${route}`)
      continue
    }
    const relative = route.replace(/^\/zh\//, '').replace(/^\//, '')
    const target = route.endsWith('/') ? `${relative}index.md` : `${relative}.md`
    const targetPath = path.join(root, 'apps/docs', route.startsWith('/zh/') ? 'zh' : '', target)
    try {
      await readFile(targetPath, 'utf8')
    } catch {
      errors.push(`${path.relative(root, sourcePath)}: missing guide target ${route}`)
    }
  }
}

const demoFiles = new Set(
  (await readdir(demos))
    .filter((name) => name.endsWith('.vue'))
    .map((name) => `components/demos/${name}`),
)
const usedDemos = new Set()

async function checkSnippetIncludes(filePath) {
  const source = await readFile(filePath, 'utf8')
  for (const match of source.matchAll(/<<<\s+([^\s{]+)/g)) {
    const includedPath = path.resolve(path.dirname(filePath), match[1])
    try {
      await readFile(includedPath, 'utf8')
    } catch {
      errors.push(`${path.relative(root, filePath)}: missing snippet include ${match[1]}`)
      continue
    }
    const relative = path.relative(demos, includedPath).split(path.sep).join('/')
    if (relative && !relative.startsWith('..') && !relative.startsWith('/')) {
      usedDemos.add(`components/demos/${relative}`)
    }
  }
}

for (const sourcePath of markdownSources) await checkSnippetIncludes(sourcePath)

for (const filePath of guidePages) {
  const source = await readFile(filePath, 'utf8')
  const relative = path.relative(path.join(root, 'apps/docs/guide'), filePath)
  for (const match of source.matchAll(/<<<\s+([^\s{]+)/g)) {
    const target = path.posix.normalize(path.posix.join('guide', path.dirname(relative), match[1]))
    if (target.includes('/demos/')) usedDemos.add(target.replace('../components/', 'components/'))
  }
}

for (const page of pages) {
  const enPath = path.join(components, page)
  const zhPath = path.join(zhComponents, page)
  const en = await readFile(enPath, 'utf8')
  let zh
  try {
    zh = await readFile(zhPath, 'utf8')
  } catch {
    errors.push(`${page}: missing Chinese mirror`)
    continue
  }

  if (!/^#\s+/m.test(en)) errors.push(`${page}: missing H1`)
  if (!/^## Examples$/m.test(en) && page !== 'text-fields.md') {
    errors.push(`${page}: missing "Examples"`)
  }
  if (!/^## Use in your app$/m.test(en)) errors.push(`${page}: missing "Use in your app"`)
  if (!/^## Behavior and accessibility$/m.test(en) && page !== 'text-fields.md') {
    errors.push(`${page}: missing "Behavior and accessibility"`)
  }
  if (!/^## API$/m.test(en) && page !== 'text-fields.md') errors.push(`${page}: missing "API"`)
  if (!/^## Material references$/m.test(en) && page !== 'localization.md') {
    errors.push(`${page}: missing "Material references"`)
  }

  const enHeadings = headings(en)
  const zhHeadings = headings(zh)
  if (page !== 'text-fields.md') {
    const actual = enHeadings.map((heading) => heading.slice(3))
    const expected = ['Examples', 'Use in your app', 'Behavior and accessibility', 'API']
    if (actual.includes('Styling')) expected.push('Styling')
    if (page !== 'localization.md') expected.push('Material references')
    if (actual.join('|') !== expected.join('|')) {
      errors.push(`${page}: section order is ${actual.join(' → ')}`)
    }
  }
  if (enHeadings.length !== zhHeadings.length) {
    errors.push(`${page}: EN ${enHeadings.length} H2 sections, ZH ${zhHeadings.length}`)
  }
  const enLevels = headingLevels(en)
  const zhLevels = headingLevels(zh)
  if (enLevels.join(',') !== zhLevels.join(',')) {
    errors.push(`${page}: EN and ZH heading levels differ`)
  }

  for (const match of en.matchAll(/from '\.\/demos\/([^']+)'/g)) {
    const target = `components/demos/${match[1]}`
    if (!demoFiles.has(target)) errors.push(`${page}: missing ${target}`)
    usedDemos.add(target)
  }

  for (const match of en.matchAll(/<<<\s+\.\/demos\/([^\s{]+)/g)) {
    const target = `components/demos/${match[1]}`
    if (!demoFiles.has(target)) errors.push(`${page}: missing ${target}`)
    usedDemos.add(target)
  }

  for (const block of fencedCode(en)) {
    if (block.includes('@registry/')) errors.push(`${page}: page code fence uses @registry`)
  }
}

for (const demo of demoFiles) {
  const source = await readFile(path.join(root, 'apps/docs', demo), 'utf8')
  for (const match of source.matchAll(/from '\.\/([^']+\.vue)'/g)) {
    const target = `components/demos/${match[1]}`
    if (demoFiles.has(target)) usedDemos.add(target)
  }
}

for (const demo of demoFiles) {
  if (!usedDemos.has(demo)) errors.push(`${demo}: demo is not imported by a page or guide`)
}

const iconConfig = await readFile(path.join(root, 'apps/docs/.vitepress/config.ts'), 'utf8')
const configuredIcons = iconConfig.match(/icon_names=([^&'"]+)/)?.[1]?.split(',')
if (!configuredIcons?.length) {
  errors.push('apps/docs/.vitepress/config.ts: missing Material Symbols icon_names')
} else {
  const fontIcons = new Set(configuredIcons)
  const demoIcons = new Map()
  const registeredIcons = new Set()
  for (const demo of demoFiles) {
    const source = await readFile(path.join(root, 'apps/docs', demo), 'utf8')
    for (const icon of source.matchAll(/<Icon\b([\s\S]*?)>/g)) {
      const name = icon[1].match(/(?<![:\w-])name="([^"]+)"/)?.[1]
      if (name) demoIcons.set(name, demo)
    }
    for (const match of source.matchAll(/(?<![:\w-])icon:\s*'([^']+)'/g)) {
      demoIcons.set(match[1], demo)
    }
    for (const match of source.matchAll(/const iconNames[^=]*=\s*\{([\s\S]*?)\n\}/g)) {
      for (const entry of match[1].matchAll(/:\s*'([^']+)'/g)) demoIcons.set(entry[1], demo)
    }
    for (const match of source.matchAll(/registerIcon\('([^']+)'/g)) {
      registeredIcons.add(match[1])
    }
  }
  for (const [name, demo] of demoIcons) {
    if (!fontIcons.has(name) && !registeredIcons.has(name)) {
      errors.push(`${demo}: icon "${name}" is not in the Material Symbols font subset`)
    }
  }
}

const skillRoots = [path.join(root, 'skills'), path.join(root, '.agents', 'skills')]
let skillCount = 0
for (const skillRoot of skillRoots) {
  let entries
  try {
    entries = await readdir(skillRoot, { withFileTypes: true })
  } catch {
    continue
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const skillPath = path.join(skillRoot, entry.name, 'SKILL.md')
    let source
    try {
      source = await readFile(skillPath, 'utf8')
    } catch {
      continue
    }
    skillCount += 1
    const relative = path.relative(root, skillPath)
    const frontmatter = source.match(/^---\n([\s\S]*?)\n---/)
    if (!frontmatter) {
      errors.push(`${relative}: missing frontmatter`)
      continue
    }
    const name = frontmatter[1].match(/^name:\s*(.+)$/m)?.[1]?.trim()
    const description = frontmatter[1].match(/^description:\s*(.+)$/m)?.[1]?.trim()
    if (!name) errors.push(`${relative}: missing name`)
    else if (name !== entry.name)
      errors.push(`${relative}: name "${name}" does not match directory`)
    if (!description) errors.push(`${relative}: missing description`)

    const body = source.slice(frontmatter[0].length).replace(/```[^\n]*\n[\s\S]*?```/g, '')
    let references
    try {
      references = (await readdir(path.join(skillRoot, entry.name, 'references'))).filter((file) =>
        file.endsWith('.md'),
      )
    } catch {
      references = []
    }
    for (const reference of references) {
      if (!body.includes(`references/${reference}`)) {
        errors.push(`${relative}: unused reference references/${reference}`)
      }
    }
    for (const match of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1]
      if (/^(?:https?:|#|mailto:)/.test(target)) continue
      const targetPath = path.resolve(path.dirname(skillPath), target.split('#')[0])
      try {
        await readFile(targetPath, 'utf8')
      } catch {
        errors.push(`${relative}: missing link target ${target}`)
      }
    }
  }
}

if (errors.length) {
  console.error(`Docs check failed with ${errors.length} issue(s):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exitCode = 1
} else {
  console.log(
    `OK: ${pages.length} component page pairs, ${guidePages.length} guide pages, ${demoFiles.size} demos, and ${skillCount} skills checked.`,
  )
}
