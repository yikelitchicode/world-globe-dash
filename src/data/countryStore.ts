import { countrySummaries, datasetVersion, regionOrder, shardTtlMs } from './catalog'
import type { CountryRecord, RegionKey } from './types'
import { readCache, writeCache } from '../lib/idbCache'

type ShardModule = {
  countries: CountryRecord[]
}

const shardLoaders: Record<RegionKey, () => Promise<ShardModule>> = {
  asia: () => import('./shards/asia'),
  africa: () => import('./shards/africa'),
  europe: () => import('./shards/europe'),
  americas: () => import('./shards/americas'),
}

function shardCacheKey(regionKey: RegionKey) {
  return `dataset:${datasetVersion}:shard:${regionKey}`
}

export function getCountrySummary(code: string) {
  return countrySummaries.find((country) => country.code === code) ?? null
}

export async function loadRegionShard(regionKey: RegionKey) {
  const cached = await readCache<CountryRecord[]>(shardCacheKey(regionKey))
  if (cached) {
    return cached
  }

  const module = await shardLoaders[regionKey]()
  await writeCache(shardCacheKey(regionKey), module.countries, shardTtlMs)
  return module.countries
}

export async function loadCountryDetail(code: string) {
  const summary = getCountrySummary(code)
  if (!summary) {
    throw new Error(`Unknown country code: ${code}`)
  }

  const shard = await loadRegionShard(summary.regionKey)
  const detail = shard.find((country) => country.code === code)

  if (!detail) {
    throw new Error(`Missing detail record for ${code}`)
  }

  return detail
}

export async function warmCountryCache(codes: string[]) {
  await Promise.allSettled(codes.map((code) => loadCountryDetail(code)))
}

export function getShardCount() {
  return regionOrder.length
}
