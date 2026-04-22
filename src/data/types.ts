export type RegionKey = 'asia' | 'africa' | 'europe' | 'americas'

export type Coordinates = {
  lat: number
  lng: number
}

export type OfficialPopulationMetrics = {
  populationBaseline: number
  populationAsOf: string
  density: number
  urbanization: number
}

export type DerivedDemographics = {
  birthsPerMinute: number
  deathsPerMinute: number
  meanAge: number
}

export type EditorialSummary = {
  spotlight: string
}

export type EditorialDetail = EditorialSummary & {
  notes: string[]
}

export type EnrichmentDatasets = {
  socialMediaPenetration?: number
}

export type CountrySummary = {
  code: string
  name: string
  region: string
  regionKey: RegionKey
  coordinates: Coordinates
  official: OfficialPopulationMetrics
  derived: DerivedDemographics
  editorial: EditorialSummary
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

export type CountryHistory = {
  pyramids: PopulationPyramid[]
  urbanization: TimeSeriesPoint[]
}

export type CountryRecord = CountrySummary & {
  history: CountryHistory
  editorial: EditorialDetail
  enrichment?: EnrichmentDatasets
}

export type GlobalBaseline = {
  populationAsOf: string
  official: {
    population: number
  }
  derived: Pick<DerivedDemographics, 'birthsPerMinute' | 'deathsPerMinute'>
}

export type DensityHotspot = {
  name: string
  location: Coordinates
  intensity: number
  radius: number
  sourceTier: 'editorial' | 'derived'
}

export type MigrationRoute = {
  id: string
  fromCode: string
  toCode: string
  from: Coordinates
  to: Coordinates
  volume: number
  metricType: 'stock' | 'flow'
}

export type CountrySummarySeed = {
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

export type CountryRecordSeed = CountrySummarySeed & {
  socialPenetration?: number
  rightHandedShare?: number
  sleepHours?: number
  surnames?: SurnameDatum[]
  pyramids: PopulationPyramid[]
  urbanizationHistory: TimeSeriesPoint[]
  notes: string[]
}

export type GlobalBaselineSeed = {
  population: number
  populationAsOf: string
  birthsPerMinute: number
  deathsPerMinute: number
}

export type DensityHotspotSeed = {
  name: string
  lat: number
  lng: number
  intensity: number
  radius: number
  sourceTier?: DensityHotspot['sourceTier']
}

export type MigrationRouteSeed = {
  id: string
  fromCode: string
  toCode: string
  fromLat: number
  fromLng: number
  toLat: number
  toLng: number
  volume: number
  metricType?: MigrationRoute['metricType']
}

export function createCountrySummary(seed: CountrySummarySeed): CountrySummary {
  return {
    code: seed.code,
    name: seed.name,
    region: seed.region,
    regionKey: seed.regionKey,
    coordinates: {
      lat: seed.lat,
      lng: seed.lng,
    },
    official: {
      populationBaseline: seed.populationBaseline,
      populationAsOf: seed.populationAsOf,
      density: seed.density,
      urbanization: seed.urbanization,
    },
    derived: {
      birthsPerMinute: seed.birthsPerMinute,
      deathsPerMinute: seed.deathsPerMinute,
      meanAge: seed.avgAge,
    },
    editorial: {
      spotlight: seed.spotlight,
    },
  }
}

export function createCountryRecord(seed: CountryRecordSeed): CountryRecord {
  const summary = createCountrySummary(seed)

  return {
    ...summary,
    history: {
      pyramids: seed.pyramids,
      urbanization: seed.urbanizationHistory,
    },
    editorial: {
      ...summary.editorial,
      notes: seed.notes,
    },
    ...(seed.socialPenetration == null
      ? {}
      : {
          enrichment: {
            socialMediaPenetration: seed.socialPenetration,
          },
        }),
  }
}

export function createGlobalBaseline(seed: GlobalBaselineSeed): GlobalBaseline {
  return {
    populationAsOf: seed.populationAsOf,
    official: {
      population: seed.population,
    },
    derived: {
      birthsPerMinute: seed.birthsPerMinute,
      deathsPerMinute: seed.deathsPerMinute,
    },
  }
}

export function createDensityHotspot(seed: DensityHotspotSeed): DensityHotspot {
  return {
    name: seed.name,
    location: {
      lat: seed.lat,
      lng: seed.lng,
    },
    intensity: seed.intensity,
    radius: seed.radius,
    sourceTier: seed.sourceTier ?? 'editorial',
  }
}

export function createMigrationRoute(seed: MigrationRouteSeed): MigrationRoute {
  return {
    id: seed.id,
    fromCode: seed.fromCode,
    toCode: seed.toCode,
    from: {
      lat: seed.fromLat,
      lng: seed.fromLng,
    },
    to: {
      lat: seed.toLat,
      lng: seed.toLng,
    },
    volume: seed.volume,
    metricType: seed.metricType ?? 'stock',
  }
}
