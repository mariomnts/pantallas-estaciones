import { encodeTree, decodeTree, treeFor } from './divisions'
import { generateUrl, parseUrlParamsToFormData } from './format'
import { Stations } from '../constants'

export const tones = { departures: '#bfefd5', arrivals: '#102341' }
export const minBand = 3
export const maxBand = 30
export const defaults = {
  span: false,
  cols: 2,
  rows: 1,
  header: '',
  headerSize: 9,
  headerColor: 'departures',
  footer: '',
  footerSize: 9,
  footerColor: 'arrivals',
  stroke: 0,
  color: '#ffffff',
}
export const maxCells = 64
export function validSize(cols, rows) {
  return [cols, rows].every((n) => Number.isInteger(n) && n > 0) && cols * rows <= maxCells
}
export function letter(i) {
  return (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))
}

// Defaults for compact links are part of the URL format, independent of the editor.
const listDefaults = { languages: 'es,en', countdown: 'true', fontSize: '0' }
const baseline = parseUrlParamsToFormData(new URLSearchParams())
function compactDefaults(type) {
  return type === 'departures' || type === 'arrivals' ? listDefaults : {}
}

function writeViews(query, cells) {
  const views = cells.map(({ form }, i) => {
    const params = new URL(generateUrl(form, { code: form.stationCode })).searchParams
    const type = params.get('interfaz') || 'departures'
    query.set(letter(i), form.stationCode + (type === 'departures' ? '' : '.' + type))
    params.delete('station')
    params.delete('interfaz')
    const defaults = compactDefaults(type)
    // The single-screen serializer omits languages for Spanish only.
    if (defaults.languages && !params.has('languages')) params.set('languages', 'es')
    for (const [key, value] of [...params]) {
      const fallback =
        defaults[key] ?? (typeof baseline[key] === 'boolean' ? String(baseline[key]) : undefined)
      if (
        value === fallback ||
        (key === 'subtitle' && value === 'station-name') ||
        (key === 'maxShowStops' && value === '-1')
      )
        params.delete(key)
    }
    return params
  })
  for (const [key, value] of views[0]) {
    if (views.length > 1 && views.every((view) => view.get(key) === value))
      query.set('all.' + key, value)
  }
  views.forEach((params, i) => {
    for (const [key, value] of params) {
      if (!query.has('all.' + key)) query.set(letter(i) + '.' + key, value)
    }
  })
}

function readViews(query, views) {
  const shared = new URLSearchParams()
  const overrides = new Map(views.map((_, i) => [letter(i), new URLSearchParams()]))
  for (const [name, value] of query) {
    const [scope, key] = name.split('.')
    if (!key || key === 'station' || key === 'interfaz') continue
    const target = scope === 'all' ? shared : overrides.get(scope)
    target?.set(key, value)
  }
  return views.map((view, i) => {
    const [station, interfaz = 'departures'] = view.split('.')
    const params = new URLSearchParams({ ...compactDefaults(interfaz), station, interfaz })
    for (const [key, value] of shared) params.set(key, value)
    for (const [key, value] of overrides.get(letter(i))) params.set(key, value)
    return parseUrlParamsToFormData(params)
  })
}

function layoutCode(layout) {
  return layout.tree !== undefined || layout.span
    ? encodeTree(treeFor(layout))
    : layout.cols + 'x' + layout.rows
}

export function multiUrl(layout, cells) {
  const url = new URL('/~/', window.location.origin)
  const query = url.searchParams
  query.set('mv', layoutCode(layout))
  for (const key of ['header', 'footer', 'headerColor', 'footerColor', 'stroke', 'color']) {
    if (layout[key] !== defaults[key]) query.set(key, layout[key])
  }
  for (const key of ['header', 'footer']) {
    const size = key + 'Size'
    if (layout[key] && layout[size] !== defaults[size]) query.set(size, layout[size])
  }
  writeViews(query, cells)
  return url.href
}

export function readMulti(query) {
  const mv = query.get('mv')
  if (!mv) return
  const labels = [...query.keys()].filter((key) => /^[A-Z]{1,2}$/.test(key))
  if (!labels.length || labels.length > maxCells) return
  const views = labels.map((_, i) => query.get(letter(i)))
  if (views.some((value) => !value)) return

  const layout = { ...defaults }
  const size = mv.match(/^(\d+)x(\d+)$/)
  if (size) {
    layout.cols = Number(size[1])
    layout.rows = Number(size[2])
    if (!validSize(layout.cols, layout.rows) || views.length !== layout.cols * layout.rows) return
  } else if (mv === 'y.x..' && views.length === 3) {
    Object.assign(layout, { cols: 2, rows: 2, span: true })
  } else {
    layout.tree = decodeTree(mv, views.length)
    if (layout.tree === undefined) return
  }
  for (const key of ['header', 'footer']) {
    layout[key] = query.get(key) || ''
    const size = Number(query.get(key + 'Size'))
    if (Number.isInteger(size) && size >= minBand && size <= maxBand) layout[key + 'Size'] = size
    const tone = query.get(key + 'Color')
    if (tone === 'arrivals' || tone === 'departures' || /^#[a-f0-9]{6}$/i.test(tone))
      layout[key + 'Color'] = tone
  }
  const color = query.get('color')
  if (/^#[a-f0-9]{6}$/i.test(color)) layout.color = color
  layout.stroke = Math.max(0, Math.min(32, parseInt(query.get('stroke')) || 0))
  const forms = readViews(query, views)
  if (forms.some((form) => !Stations.some((s) => s.code === form.stationCode))) return
  return { layout, forms }
}
