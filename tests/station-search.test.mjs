import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Stations } from '../src/constants/displayStations.ts'
import { searchStations } from '../src/utils/stationSearch.ts'

const stations = [
  { name: 'València Joaquín Sorolla', code: '03216' },
  { name: 'Embajadores', code: '3567F' },
  { name: 'Antequera - Santa Ana', code: '02003', otherCodes: ['99130'] },
]

test('matches partial, zero-padded and alphanumeric station codes', () => {
  assert.deepEqual(searchStations(stations, '0321'), [stations[0]])
  assert.deepEqual(searchStations(stations, ' 3567f '), [stations[1]])
})

test('alternate codes resolve to the original station and respect exclusions', () => {
  assert.deepEqual(searchStations(stations, '99130'), [stations[2]])
  assert.deepEqual(searchStations(stations, '99130', ['02003']), [])
})

test('name search still ignores accents, case and whitespace', () => {
  assert.deepEqual(searchStations(stations, 'VALENCIAjoaquin'), [stations[0]])
  assert.deepEqual(searchStations(stations, 'unknown'), [])
})

test('both display and catalogue names find the same station and respect exclusions', () => {
  const station = Stations.find(({ code }) => code === '18003')
  assert.equal(station.name, 'Méndez Álvaro')
  assert.equal(station.catalogueName, 'M.Alvaro - P')
  for (const query of ['mendez alvaro', 'M.Alvaro']) {
    assert.ok(searchStations(Stations, query).includes(station))
    assert.ok(!searchStations(Stations, query, ['18003']).includes(station))
  }
})
