import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeBoardData, withSimulatedPlatforms } from '../src/utils/normalizeTrain.ts'

test('simulated dimensions only affect the preview, including inferred platforms', () => {
  const data = normalizeBoardData({
    trains: [{ platform: '2' }],
    station_settings: { platforms: { 1: { platform_end: 310, sectors: ['A'] } } },
  })
  const received = structuredClone(data)
  const preview = withSimulatedPlatforms(data)
  assert.deepEqual(data, received)
  const platforms = preview.station_settings.platforms
  assert.equal(platforms[1].platform_end, 150)
  assert.deepEqual(platforms[1].sectors, ['A'])
  assert.equal(platforms[2].track_end, 150)
  assert.equal(platforms[2].fakeFromTrains, true)
})
