import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr'
import { subscribe } from '../src/utils/stationHub.js'

test('una conexión distribuye mensajes por estación y recupera los grupos al reconectar', async t => {
  globalThis.document = new EventTarget()
  let now = 1000000
  t.mock.method(Date, 'now', () => now)
  let refresh
  t.mock.method(globalThis, 'setInterval', fn => { refresh = fn; return 1 })
  const connections = []
  const calls = []
  t.mock.method(HubConnectionBuilder.prototype, 'build', () => {
    const hub = {
      state: HubConnectionState.Connecting,
      on(name, fn) { this[name] = fn },
      onreconnecting() {},
      onreconnected(fn) { this.rejoin = fn },
      onclose() {},
      async start() { await Promise.resolve(); this.state = HubConnectionState.Connected },
      async stop() { this.stopped = true },
      async invoke(method, key) { calls.push([method, key]) },
    }
    connections.push(hub)
    return hub
  })
  const received = []
  const listen = code => {
    const off = subscribe(code, () => received.push(code), () => {})
    t.after(off)
  }
  listen('01234')
  listen('17000')
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(connections.length, 1)
  const [hub] = connections
  for (const code of [1234, 99999, 17000]) {
    hub.ReceiveMessage(JSON.stringify({ station_settings: { code } }))
  }
  listen('01234')
  assert.deepEqual(received, ['01234', '17000', '01234'])
  assert.deepEqual([...calls], [
    ['JoinInfo', 'PRO-ECM-01234'], ['JoinInfo', 'PRO-ECM-17000'],
    ['GetLastMessage', 'PRO-ECM-01234'], ['GetLastMessage', 'PRO-ECM-17000'],
  ])
  // The second group keeps pushing while the first one goes silent.
  now += 31000
  hub.ReceiveMessage(JSON.stringify({ station_settings: { code: 17000 } }))
  refresh()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls.splice(4), [['GetLastMessage', 'PRO-ECM-01234']])
  hub.ReceiveMessage(JSON.stringify({ station_settings: { code: 1234 } }))
  assert.deepEqual(received.slice(3), ['17000', '01234', '01234'])
  hub.rejoin()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls.slice(4), calls.slice(0, 4))
  t.after(() => { delete globalThis.document })
})
