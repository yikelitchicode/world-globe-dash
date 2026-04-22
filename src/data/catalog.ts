import {
  createCountrySummary,
  createDensityHotspot,
  createGlobalBaseline,
  createMigrationRoute,
} from './types'
import type {
  CountrySummary,
  CountrySummarySeed,
  DensityHotspot,
  DensityHotspotSeed,
  GlobalBaseline,
  GlobalBaselineSeed,
  MigrationRoute,
  MigrationRouteSeed,
  RegionKey,
} from './types'

export const datasetVersion = '2026.04-demo.3'
export const shardTtlMs = 1000 * 60 * 60 * 24

export const ageBands = ['0-9 歲', '10-19 歲', '20-29 歲', '30-39 歲', '40-49 歲', '50-59 歲', '60-69 歲', '70+ 歲']

export const regionOrder: RegionKey[] = ['asia', 'africa', 'europe', 'americas']

const countrySummarySeeds: CountrySummarySeed[] = [
  { code: 'CN', name: 'China', region: 'East Asia', regionKey: 'asia', lat: 35.8, lng: 104.1, populationBaseline: 1_432_600_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 155, urbanization: 67.3, birthsPerMinute: 16.4, deathsPerMinute: 22.4, avgAge: 39.5, spotlight: 'Aging population and dense eastern coastal corridor.' },
  { code: 'IN', name: 'India', region: 'South Asia', regionKey: 'asia', lat: 21.1, lng: 78, populationBaseline: 1_433_000_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 481, urbanization: 37.2, birthsPerMinute: 41.3, deathsPerMinute: 13.4, avgAge: 28.8, spotlight: 'Fast net growth and strong urban migration into tier-1 cities.' },
  { code: 'JP', name: 'Japan', region: 'East Asia', regionKey: 'asia', lat: 36.2, lng: 138.2, populationBaseline: 123_100_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 338, urbanization: 91.8, birthsPerMinute: 1.2, deathsPerMinute: 3.3, avgAge: 49.8, spotlight: 'High urban concentration with structurally negative natural growth.' },
  { code: 'ID', name: 'Indonesia', region: 'Southeast Asia', regionKey: 'asia', lat: -2.2, lng: 118, populationBaseline: 284_300_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 157, urbanization: 59.8, birthsPerMinute: 8.1, deathsPerMinute: 3.4, avgAge: 30.7, spotlight: 'Archipelago growth centered on Java and Jakarta metro spillover.' },
  { code: 'KR', name: 'South Korea', region: 'East Asia', regionKey: 'asia', lat: 36.3, lng: 127.9, populationBaseline: 51_500_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 533, urbanization: 81.6, birthsPerMinute: 0.5, deathsPerMinute: 1, avgAge: 45.3, spotlight: 'A hyper-dense metro system centered on Seoul with one of the world’s lowest fertility rates.' },
  { code: 'PK', name: 'Pakistan', region: 'South Asia', regionKey: 'asia', lat: 30.4, lng: 69.3, populationBaseline: 255_200_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 331, urbanization: 39.4, birthsPerMinute: 10.4, deathsPerMinute: 3.2, avgAge: 22.8, spotlight: 'Rapid population growth continues to intensify the Karachi-Lahore corridor.' },
  { code: 'NG', name: 'Nigeria', region: 'West Africa', regionKey: 'africa', lat: 9.1, lng: 8.7, populationBaseline: 229_200_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 249, urbanization: 55.2, birthsPerMinute: 17.8, deathsPerMinute: 5.1, avgAge: 18.6, spotlight: 'One of the fastest-growing large populations globally.' },
  { code: 'EG', name: 'Egypt', region: 'North Africa', regionKey: 'africa', lat: 26.8, lng: 30.8, populationBaseline: 116_400_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 116, urbanization: 43.1, birthsPerMinute: 5.3, deathsPerMinute: 2.1, avgAge: 24.8, spotlight: 'Population pressure remains concentrated along the Nile corridor.' },
  { code: 'ET', name: 'Ethiopia', region: 'East Africa', regionKey: 'africa', lat: 9.2, lng: 40.5, populationBaseline: 133_600_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 118, urbanization: 22.5, birthsPerMinute: 6.2, deathsPerMinute: 1.9, avgAge: 19.5, spotlight: 'Young age structure with a long runway for urbanization.' },
  { code: 'ZA', name: 'South Africa', region: 'Southern Africa', regionKey: 'africa', lat: -30.6, lng: 22.9, populationBaseline: 64_900_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 49, urbanization: 68.4, birthsPerMinute: 1.9, deathsPerMinute: 1.2, avgAge: 28.3, spotlight: 'Urban majority with strong regional inequality across metros.' },
  { code: 'KE', name: 'Kenya', region: 'East Africa', regionKey: 'africa', lat: 0.3, lng: 37.9, populationBaseline: 58_100_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 102, urbanization: 30.4, birthsPerMinute: 2.8, deathsPerMinute: 0.9, avgAge: 20.1, spotlight: 'A young population is pushing Nairobi and secondary cities into a faster urban transition.' },
  { code: 'MA', name: 'Morocco', region: 'North Africa', regionKey: 'africa', lat: 31.8, lng: -6.1, populationBaseline: 38_900_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 87, urbanization: 65.8, birthsPerMinute: 1, deathsPerMinute: 0.5, avgAge: 31.4, spotlight: 'Atlantic urban belts are consolidating while inland growth remains more uneven.' },
  { code: 'DE', name: 'Germany', region: 'Western Europe', regionKey: 'europe', lat: 51.2, lng: 10.4, populationBaseline: 84_500_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 236, urbanization: 78.2, birthsPerMinute: 1.2, deathsPerMinute: 2, avgAge: 45.9, spotlight: 'Stable urban system and aging-heavy population pyramid.' },
  { code: 'FR', name: 'France', region: 'Western Europe', regionKey: 'europe', lat: 46.2, lng: 2.2, populationBaseline: 65_600_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 122, urbanization: 81.4, birthsPerMinute: 1.6, deathsPerMinute: 1.5, avgAge: 42.3, spotlight: 'Dense metro belts balanced by slower inland growth.' },
  { code: 'GB', name: 'United Kingdom', region: 'Western Europe', regionKey: 'europe', lat: 54.5, lng: -2.5, populationBaseline: 69_500_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 287, urbanization: 84.5, birthsPerMinute: 1.2, deathsPerMinute: 1.4, avgAge: 40.8, spotlight: 'Population remains highly metropolitan, with London still dominating the national system.' },
  { code: 'IT', name: 'Italy', region: 'Southern Europe', regionKey: 'europe', lat: 42.8, lng: 12.5, populationBaseline: 58_600_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 199, urbanization: 71.2, birthsPerMinute: 0.7, deathsPerMinute: 1.3, avgAge: 48, spotlight: 'Aging demographics and corridor-style settlement make north-south contrasts especially visible.' },
  { code: 'US', name: 'United States', region: 'North America', regionKey: 'americas', lat: 39.8, lng: -98.5, populationBaseline: 342_700_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 38, urbanization: 83.8, birthsPerMinute: 7.1, deathsPerMinute: 8.4, avgAge: 38.9, spotlight: 'High urban saturation with migration reshaping Sun Belt metros.' },
  { code: 'BR', name: 'Brazil', region: 'South America', regionKey: 'americas', lat: -14.2, lng: -51.9, populationBaseline: 212_100_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 25, urbanization: 88.1, birthsPerMinute: 4.2, deathsPerMinute: 3.3, avgAge: 34.7, spotlight: 'Very urbanized population clustered along the Atlantic coast.' },
  { code: 'MX', name: 'Mexico', region: 'North America', regionKey: 'americas', lat: 23.6, lng: -102.5, populationBaseline: 131_200_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 67, urbanization: 81.2, birthsPerMinute: 3.7, deathsPerMinute: 2.1, avgAge: 30.2, spotlight: 'Northern industrial corridors and central plateau dominate growth.' },
  { code: 'CA', name: 'Canada', region: 'North America', regionKey: 'americas', lat: 56.1, lng: -106.3, populationBaseline: 41_500_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 4, urbanization: 82.1, birthsPerMinute: 0.8, deathsPerMinute: 0.7, avgAge: 41.7, spotlight: 'Sparse national footprint with highly concentrated metro belts.' },
  { code: 'AR', name: 'Argentina', region: 'South America', regionKey: 'americas', lat: -38.4, lng: -63.6, populationBaseline: 46_300_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 17, urbanization: 92.4, birthsPerMinute: 1, deathsPerMinute: 0.8, avgAge: 32.8, spotlight: 'An extremely urban population remains anchored by Buenos Aires and a few major regional nodes.' },
  { code: 'CO', name: 'Colombia', region: 'South America', regionKey: 'americas', lat: 4.5, lng: -74.1, populationBaseline: 53_900_000, populationAsOf: '2026-04-01T00:00:00.000Z', density: 47, urbanization: 82.1, birthsPerMinute: 1.7, deathsPerMinute: 0.8, avgAge: 31.8, spotlight: 'Andean city corridors and Caribbean gateways dominate population distribution.' },
]

export const countrySummaries: CountrySummary[] = countrySummarySeeds.map(createCountrySummary)

const globalBaselineSeed: GlobalBaselineSeed = {
  population: 8_195_000_000,
  populationAsOf: '2026-04-01T00:00:00.000Z',
  birthsPerMinute: 258,
  deathsPerMinute: 112,
}

export const globalBaseline: GlobalBaseline = createGlobalBaseline(globalBaselineSeed)

const densityHotspotSeeds: DensityHotspotSeed[] = [
  { name: 'Pearl River Delta', lat: 23.1, lng: 113.3, intensity: 96, radius: 26 },
  { name: 'Yangtze River Delta', lat: 31.2, lng: 121.5, intensity: 94, radius: 24 },
  { name: 'Indo-Gangetic Plain', lat: 26.8, lng: 82.2, intensity: 99, radius: 30 },
  { name: 'Dhaka Corridor', lat: 23.8, lng: 90.4, intensity: 92, radius: 18 },
  { name: 'Java Megalopolis', lat: -6.2, lng: 107.4, intensity: 91, radius: 22 },
  { name: 'Nile Valley', lat: 30, lng: 31.2, intensity: 88, radius: 18 },
  { name: 'Lagos Urban Belt', lat: 6.5, lng: 3.4, intensity: 85, radius: 18 },
  { name: 'Tokyo-Yokohama', lat: 35.6, lng: 139.7, intensity: 83, radius: 18 },
  { name: 'Rhine-Ruhr', lat: 51.5, lng: 7.4, intensity: 79, radius: 16 },
  { name: 'BosWash', lat: 40.7, lng: -74, intensity: 77, radius: 18 },
  { name: 'Sao Paulo Coast', lat: -23.5, lng: -46.6, intensity: 76, radius: 18 },
  { name: 'Mexico Plateau', lat: 19.4, lng: -99.1, intensity: 72, radius: 18 },
]

export const globalDensityHotspots: DensityHotspot[] = densityHotspotSeeds.map(createDensityHotspot)

const migrationRouteSeeds: MigrationRouteSeed[] = [
  { id: 'mx-us', fromCode: 'MX', toCode: 'US', fromLat: 19.43, fromLng: -99.13, toLat: 34.05, toLng: -118.24, volume: 92 },
  { id: 'in-us', fromCode: 'IN', toCode: 'US', fromLat: 28.61, fromLng: 77.2, toLat: 40.71, toLng: -74.0, volume: 84 },
  { id: 'ng-de', fromCode: 'NG', toCode: 'DE', fromLat: 6.52, fromLng: 3.37, toLat: 52.52, toLng: 13.4, volume: 71 },
  { id: 'br-us', fromCode: 'BR', toCode: 'US', fromLat: -23.55, fromLng: -46.63, toLat: 25.76, toLng: -80.19, volume: 63 },
  { id: 'et-de', fromCode: 'ET', toCode: 'DE', fromLat: 8.98, fromLng: 38.79, toLat: 50.11, toLng: 8.68, volume: 58 },
  { id: 'id-jp', fromCode: 'ID', toCode: 'JP', fromLat: -6.2, fromLng: 106.85, toLat: 35.68, toLng: 139.76, volume: 52 },
]

export const migrationRoutes: MigrationRoute[] = migrationRouteSeeds.map(createMigrationRoute)
