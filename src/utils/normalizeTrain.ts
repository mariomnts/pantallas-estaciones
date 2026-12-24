const HIGH_SPEED_PRODUCTS = new Set(['AVE', 'A', 'AVE624', 'AVLO', 'AVANT', 'AVA', 'IRYO', 'IRY', 'OUIGO', 'OUI', 'INOUI'])

type Train = {
  commercial_id?: { product?: string }[]
  traffic_type?: string
  company?: string
  accessible_sign?: boolean
  destinations?: { line?: string }[]
  custom_categories?: string[]
  sectors?: unknown[]
  platform?: string
}
type Board = {
  trains?: Train[]
  station_settings?: { platforms?: Record<string, unknown> }
}

export function normalizeTrain<T extends Train>(train: T): T {
  const line = train.destinations?.[0]?.line?.replace(/ROD[A-Z0-9]*|CER[A-Z0-9]*|TRA[A-Z0-9]*/g, '').replace(/CIVGUACHA/g, 'CIVIS').trim()
  if (train.traffic_type === 'C' && line) {
    train.custom_categories = [line.toUpperCase(), line.replace(/([A-Z])0?([1-9])/g, '$1$2').toUpperCase(), line.replace(/([A-Z])0?([1-9])/g, '$1-$2').toUpperCase()]
  }
  const product = train.commercial_id?.[0]?.product
  if (product && HIGH_SPEED_PRODUCTS.has(product)) train.traffic_type = 'A'
  if (product === 'IRYO' || product === 'IRY') train.company = 'IRYO'
  if (product === 'OUIGO' || product === 'OUI' || product === 'INOUI') train.company = 'OUIGO'
  train.sectors ||= []
  return train
}

export function normalizeBoardData<T extends Board>(data: T): T {
  data.trains?.forEach(normalizeTrain)
  if (data.trains && data.station_settings) {
    const platforms = data.station_settings.platforms || {}
    for (const train of data.trains) {
      const platform = train.platform?.trim()
      if (platform && !Object.prototype.hasOwnProperty.call(platforms, platform)) platforms[platform] = { fakeFromTrains: true }
    }
    data.station_settings.platforms = platforms
  }
  return data
}

export function withSimulatedPlatforms(data: Board) {
  const settings = data.station_settings
  if (!settings?.platforms) return data
  const platforms = Object.fromEntries(
    Object.entries(settings.platforms).map(([key, value]) => {
      const platform = value as { sectors?: unknown[] }
      return [key, {
        ...platform,
        platform_start: 0,
        platform_end: 150,
        track_start: 0,
        track_end: 150,
        sectors: platform?.sectors ?? [],
      }]
    }),
  )
  return { ...data, station_settings: { ...settings, platforms } }
}
