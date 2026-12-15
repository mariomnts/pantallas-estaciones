import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { treeFor, geometry, split, adjust, remove } from '../src/utils/divisions.js'
import { build } from 'esbuild'

let format, multi

before(async () => {
  const result = await build({
    entryPoints: ['src/utils/format.ts'], bundle: true, platform: 'node', format: 'esm', write: false,
  })
  format = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`)
  const bundle = await build({
    entryPoints: ['src/utils/multiview.js'], bundle: true, platform: 'node', format: 'esm', write: false,
  })
  multi = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`)
  globalThis.window = { location: { origin: 'https://example.test', pathname: '/' } }
})

after(() => { delete globalThis.window })

const defaults = {
  interfaz: 'departures', stationCode: '17000', traffic: ['cercanias', 'av', 'largaDistancia', 'regional'],
  languages: ['es'], showHeader: true, showAccess: true, showPlatform: true, showProduct: true,
  showNumber: true, countdown: true, showStops: true, showAllTrains: false,
  alphabeticalStations: [], alphabeticalStationNames: '', alphabeticalNetwork: '',
  platformFilter: [], productFilter: [], companyFilter: [], subtitle: 'station-name', subtitleParam: '',
  platformLocations: [], displayNumber: '', platformMode: 'platform', platformTrigger: 'next',
  showComposition: true, showObservation: true, platformArrangement: 'ascending', fontSize: 0,
  customFilter: [], stopFilter: [], platformLocationRight: [], platformLocationLeft: [],
  platformLocationForwardLeft: [], platformLocationForwardRight: [], showPlatformSign: true,
  showPlatformPreview: true, showAlerts: true, showClosedCheckIn: true,
  showAlightingOnly: true, sectorizationMode: 'first_and_last',
}

test('Multiview conserva el orden, la estación, los filtros y el aspecto de cada pantalla', () => {
  const layout = { ...multi.defaults, header: 'Vías & horarios', footer: 'Sur + norte',
    headerColor: '#123456', footerColor: 'departures', stroke: 3, color: '#123456' }
  const cells = [{ form: defaults }, { form: { ...defaults, stationCode: '71801',
    interfaz: 'arrivals', platformFilter: ['1','2'], showHeader: false, countdown: false } }]
  const url = new URL(multi.multiUrl(layout, cells))
  assert.equal(url.pathname, '/~/')
  const result = multi.readMulti(url.searchParams)
  assert.deepEqual(result.layout, layout)
  assert.deepEqual(result.forms, cells.map(({form}) => format.parseUrlParamsToFormData(
    new URL(format.generateUrl(form, { code: form.stationCode })).searchParams)))
  assert.equal(multi.letter(26), 'AA')
  for (const size of ['0x2', '1x3', '1000x1000', '2x-1']) {
    url.searchParams.set('mv', size)
    assert.equal(multi.readMulti(url.searchParams), undefined)
  }
})

test('Multiview conserva la división superior a doble ancho', () => {
  const layout = { ...multi.defaults, rows: 2, span: true }
  const url = new URL(multi.multiUrl(layout, Array(3).fill({ form: defaults })))
  assert.deepEqual(multi.readMulti(url.searchParams).layout, layout)
  assert.equal(url.searchParams.get('mv'), 'y.x..')
  assert.equal(url.searchParams.has('span'), false)
  url.searchParams.set('mv', '2x2')
  assert.equal(multi.readMulti(url.searchParams), undefined)
})

test('dividir, redimensionar y eliminar conserva la rama contigua y el orden de las estaciones', () => {
  const base = treeFor(multi.defaults)
  const tree = adjust(split(base, 'b', 'y'), '', 0.7)
  const nested = split(tree, 'ba', 'x')
  assert.deepEqual(remove(nested, 'bab'), tree)
  assert.deepEqual(remove(tree, 'a'), tree.b)
  assert.equal(remove(base, 'b'), null)
  const cells = ['17000', '71801', '17000'].map((stationCode, i) => ({
    form: { ...defaults, stationCode, platformFilter: [String(i + 1)] },
  }))
  const url = new URL(multi.multiUrl({ ...multi.defaults, tree }, cells))
  assert.equal(url.searchParams.get('mv'), 'x70.y..')
  const shared = multi.readMulti(url.searchParams)
  assert.deepEqual(shared.layout.tree, tree)
  assert.deepEqual(shared.forms.map(f => f.stationCode), ['17000', '71801', '17000'])
  assert.deepEqual(shared.forms.map(f => f.platformFilter), [['1'], ['2'], ['3']])
  const { leaves } = geometry(tree)
  assert.deepEqual(leaves.map(({x,y,h}) => [x,y,h]), [[0,0,1],[0.7,0,0.5],[0.7,0.5,0.5]])
  for (const invalid of ['x70..', 'x70.y...', 'x00.y..', 'x70.z..', 'x7.y..', 'x7000.y5000..', '']) {
    url.searchParams.set('mv', invalid)
    assert.equal(multi.readMulti(url.searchParams), undefined)
  }
})

test('los enlaces compactos aplican filtros comunes y excepciones por letra', () => {
  const params = new URLSearchParams('mv=2x1&A=17000&B=71801.arrivals')
  const shared = multi.readMulti(params)
  assert.deepEqual(shared.forms.map(f => f.interfaz), ['departures', 'arrivals'])
  assert.deepEqual(shared.forms[0].languages, ['es', 'en'])
  assert.equal(shared.forms[1].countdown, true)
  const cells = shared.forms.map(form => ({ form }))
  assert.equal(new URL(multi.multiUrl(shared.layout, cells)).searchParams.toString(), params.toString())
  cells.forEach(({ form }) => { form.platformFilter = ['2', '4'] })
  cells[1].form.showHeader = false
  const query = new URL(multi.multiUrl(shared.layout, cells)).searchParams
  assert.equal(query.get('all.platformFilter'), '2,4')
  assert.equal(query.get('B.showHeader'), 'false')
  assert.deepEqual(multi.readMulti(query).forms, shared.forms)
  query.set('A.platformFilter', '1')
  assert.deepEqual(multi.readMulti(query).forms.map(f => f.platformFilter), [['1'], ['2', '4']])
})

test('Multiview requiere mv y divisiones identificadas por letra', () => {
  for (const query of ['multiview=2x1&A=17000&B=71801', 'mv=2x1&v=17000&v=71801',
    'mv=1x1&view=station%3D17000', 'mv=2x2&span=2&A=17000&B=71801&C=17000']) {
    assert.equal(multi.readMulti(new URLSearchParams(query)), undefined)
  }
})

test('mv omite los porcentajes del 50 %', () => {
  for (const [spec, expected] of [['3x1', '3x1'], ['y50.x90..', 'y.x90..']]) {
    const params = new URLSearchParams('mv=' + spec + '&A=17000&B=71801&C=17000.arrivals')
    const {layout, forms} = multi.readMulti(params)
    const url = new URL(multi.multiUrl(layout, forms.map(form => ({form}))))
    assert.equal(url.search, '?mv=' + expected + '&A=17000&B=71801&C=17000.arrivals')
    assert.deepEqual(treeFor(multi.readMulti(url.searchParams).layout), treeFor(layout))
  }
})

test('las letras identifican cada pantalla aunque cambie el orden de los parámetros', () => {
  const params = new URLSearchParams('B.platformFilter=1,2&B=71801.arrivals&mv=2x1&A=17000&all.showHeader=false')
  const ordered = new URLSearchParams('mv=2x1&A=17000&B=71801.arrivals&all.showHeader=false&B.platformFilter=1,2')
  assert.deepEqual(multi.readMulti(params), multi.readMulti(ordered))
  for (const invalid of ['A=17000&C=71801', 'A=17000&A=71801', 'B=17000&B=71801']) {
    assert.equal(multi.readMulti(new URLSearchParams('mv=2x1&' + invalid)), undefined)
  }
  const many = Array.from({length: 27}, () => ({form: defaults}))
  const url = new URL(multi.multiUrl({...multi.defaults,cols:9,rows:3},many))
  assert.equal(url.searchParams.get('AA'), '17000')
  assert.equal(multi.readMulti(url.searchParams).forms.length, 27)
})

test('Multiview guarda alturas independientes para el encabezado y el pie', () => {
  const layout = { ...multi.defaults, header: 'Madrid', footer: 'Líneas', headerSize: 16, footerSize: 5 }
  const query = new URL(multi.multiUrl(layout, [{form: defaults}, {form: defaults}])).searchParams
  assert.deepEqual(multi.readMulti(query).layout, layout)
  query.set('headerSize', '300')
  query.delete('footerSize')
  assert.equal(multi.readMulti(query).layout.headerSize, multi.defaults.headerSize)
  assert.equal(multi.readMulti(query).layout.footerSize, multi.defaults.footerSize)
})

function roundTrip(changes) {
  const source = { ...defaults, ...changes }
  const url = format.generateUrl(source, { code: source.stationCode })
  const params = new URL(url).searchParams
  const restored = format.parseUrlParamsToFormData(params)
  const props = format.convertFormDataToGravitaProps(restored)
  return { url, params, restored, props }
}

test('single links omit URL defaults and keep explicit editor choices', () => {
  const form = format.parseUrlParamsToFormData(new URLSearchParams('fontSize=0'))
  assert.equal(form.fontSize, 0)
  assert.equal(format.convertFormDataToGravitaProps(form).fontSize, 'auto')
  assert.equal(format.generateUrl(form, { code: '17000' }), 'https://example.test/~/?station=17000')
  const { params, restored } = roundTrip({ traffic: [], languages: ['es', 'en'], fontSize: 2 })
  assert.equal(params.toString(), 'station=17000&languages=es%2Cen&countdown=true&fontSize=2')
  assert.equal(restored.fontSize, 2)
  assert.equal(roundTrip({ showStops: false }).params.get('maxShowStops'), '0')
})

test('Sin subtítulo keeps the header and survives single and Multiview links', () => {
  for (const interfaz of ['departures', 'arrivals']) {
    const { params, restored, props } = roundTrip({ interfaz, subtitle: 'none' })
    assert.equal(params.get('subtitle'), 'none')
    assert.equal(restored.subtitle, 'none')
    assert.equal(props.showHeader, true)
    assert.equal(props.subtitle, '')
  }
  const cells = [{ form: { ...defaults, subtitle: 'none' } }, { form: defaults }]
  const query = new URL(multi.multiUrl(multi.defaults, cells)).searchParams
  assert.equal(query.get('A.subtitle'), 'none')
  assert.equal(query.has('B.subtitle'), false)
  const { forms } = multi.readMulti(query)
  assert.deepEqual(forms.map(form => format.convertFormDataToGravitaProps(form).subtitle), ['', 'station-name'])
})

test('legacy links retain defaults and subtitles when shared again', () => {
  for (const [suffix, expected] of [
    ['', 'station-name'], ['&subtitle=', 'station-name'],
    ['&subtitle=station-name', 'station-name'], ['&subtitle=OPERADOR%3ARenfe', 'OPERADOR:Renfe'],
  ]) {
    const query = new URLSearchParams(
      'station=03216&interfaz=adif-gravita-arrivals&showHeader=true&fontSize=0&maxShowStops=-1' + suffix,
    )
    const form = format.parseUrlParamsToFormData(query)
    const { restored, props } = roundTrip(form)
    assert.deepEqual(restored, form)
    assert.equal(props.subtitle, expected)
    assert.equal(props.fontSize, 'auto')
    assert.equal(props.stationCode, '03216')
    assert.equal(props.countdown, false)
  }
})
