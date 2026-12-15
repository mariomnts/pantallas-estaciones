import * as signalR from '@microsoft/signalr'

const stations = new Map()
const normalize = (code) => String(code).replace(/^0+(?=\d)/, '')
let hub, timer, retry, hiddenAt
let attempts = 0

function broadcast(status) {
  for (const entry of stations.values())
    for (const listener of entry.listeners) listener.status(status)
}

async function request(connection, entry) {
  const key = 'PRO-ECM-' + entry.code
  if (entry.pending || connection.state !== signalR.HubConnectionState.Connected) return
  entry.pending = true
  try {
    if (!entry.joined) {
      await connection.invoke('JoinInfo', key)
      entry.joined = true
    }
    await connection.invoke('GetLastMessage', key)
  } catch (error) {
    if (connection === hub) {
      console.warn('[SignalR]', entry.code, error)
      for (const listener of entry.listeners) listener.status('error')
    }
  } finally {
    if (connection === hub) entry.pending = false
  }
}

function refresh(force = false) {
  if (!hub || hub.state === signalR.HubConnectionState.Disconnected) {
    if (!retry) connect()
    return
  }
  // Some hubs accept all joins but only push updates for the last group.
  // Request a fresh snapshot independently for each silent station.
  const staleAfter = stations.size > 1 ? 30000 : 300000
  for (const entry of stations.values()) {
    if (force || Date.now() - entry.received >= staleAfter) request(hub, entry)
  }
}

function visibility() {
  if (document.hidden) hiddenAt = Date.now()
  else refresh(Date.now() - hiddenAt >= 15000)
}

function connect() {
  if (!stations.size) return
  const connection = new signalR.HubConnectionBuilder()
    .withUrl('https://info.adif.es/InfoStation', {
      skipNegotiation: true,
      transport: signalR.HttpTransportType.WebSockets,
    })
    .configureLogging(signalR.LogLevel.Error)
    .withAutomaticReconnect()
    .build()
  hub = connection
  connection.keepAliveIntervalInMilliseconds = 5000
  function joinAll() {
    if (connection !== hub) return
    attempts = 0
    for (const entry of stations.values()) {
      entry.joined = entry.pending = false
      request(connection, entry)
    }
  }
  function failed(error) {
    if (connection !== hub) return
    console.warn('[SignalR]', error)
    broadcast(attempts < 2 ? 'reconnecting' : 'error')
    if (attempts < 2)
      retry = setTimeout(() => {
        retry = null
        connect()
      }, ++attempts * 3000)
  }
  connection.on('ReceiveMessage', (raw) => {
    if (connection !== hub) return
    try {
      const code = JSON.parse(raw)?.station_settings?.code
      const entry = stations.get(normalize(code))
      if (!entry) return
      entry.raw = raw
      entry.received = Date.now()
      for (const listener of entry.listeners) listener.receive(raw)
    } catch (error) {
      console.error('[SignalR]', error)
    }
  })
  connection.on('ReceiveError', (error) => console.warn('[SignalR]', error))
  connection.onreconnecting(() => {
    if (connection === hub) broadcast('reconnecting')
  })
  connection.onreconnected(joinAll)
  connection.onclose(failed)
  connection.start().then(joinAll, failed)
}

export function subscribe(code, receive, status) {
  if (!code) return
  const key = normalize(code)
  const listener = { receive, status }
  let entry = stations.get(key)
  if (!entry) {
    entry = { code, listeners: new Set(), received: 0 }
    stations.set(key, entry)
    if (!timer) {
      timer = setInterval(refresh, 15000)
      document.addEventListener('visibilitychange', visibility)
    }
    if (!hub) connect()
    else request(hub, entry)
  }
  entry.listeners.add(listener)
  if (entry.raw) receive(entry.raw)
  return () => {
    entry.listeners.delete(listener)
    if (entry.listeners.size) return
    stations.delete(key)
    // Rebuild membership without assuming the hub exposes a leave method.
    clearTimeout(retry)
    retry = null
    attempts = 0
    const previous = hub
    hub = null
    previous?.stop()
    if (stations.size)
      queueMicrotask(() => {
        if (!hub) connect()
      })
    else {
      clearInterval(timer)
      timer = null
      document.removeEventListener('visibilitychange', visibility)
    }
  }
}
