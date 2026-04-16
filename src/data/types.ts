export type RegionKey = 'asia' | 'africa' | 'europe' | 'americas'

export type CountrySummary = {
  code: string
  name: string
  region: string
  regionKey: RegionKey
  lat: number
  lng: number
  populationBaseline: number
  populationAsOf: string
  density: number
  urbanization: number
  birthsPerMinute: number
  deathsPerMinute: number
  avgAge: number
  spotlight: string
}

export type SurnameDatum = {
  name: string
  share: number
}

export type PopulationPyramid = {
  year: number
  male: number[]
  female: number[]
}

export type TimeSeriesPoint = {
  year: number
  value: number
}

export type DensityHotspot = {
  name: string
  lat: number
  lng: number
  intensity: number
  radius: number
}

export type MigrationRoute = {
  id: string
  fromCode: string
  toCode: string
  fromLat: number
  fromLng: number
  toLat: number
  toLng: number
  volume: number
}

export type CountryRecord = CountrySummary & {
  socialPenetration: number
  rightHandedShare: number
  sleepHours: number
  surnames: SurnameDatum[]
  pyramids: PopulationPyramid[]
  urbanizationHistory: TimeSeriesPoint[]
  notes: string[]
}
