type SearchableStation = {
  name: string
  catalogueName?: string
  code: string
  otherCodes?: string[]
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s]/g, '')
}

export function searchStations<T extends SearchableStation>(
  stations: T[],
  query: string,
  excludedCodes: string[] = [],
) {
  const term = normalize(query)
  return stations.filter((station) => {
    if (!station?.name || excludedCodes.includes(station.code)) return false

    return (
      station.code.toLowerCase().includes(term) ||
      station.otherCodes?.some((code) => code.toLowerCase().includes(term)) ||
      normalize(station.name).includes(term) ||
      (!!station.catalogueName && normalize(station.catalogueName).includes(term))
    )
  })
}
