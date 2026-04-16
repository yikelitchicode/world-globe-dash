import type * as GeoJSON from 'geojson'
import type { GeoPermissibleObjects } from 'd3-geo'
import { geoArea, geoCentroid, geoEquirectangular, geoGraticule10, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { GeometryObject, Topology } from 'topojson-specification'
import countries110m from 'world-atlas/countries-110m.json'
import land110m from 'world-atlas/land-110m.json'

const sphere = { type: 'Sphere' } as const
const graticule = geoGraticule10()

const landTopology = land110m as unknown as Topology<{ land: GeometryObject }>
const countriesTopology = countries110m as unknown as Topology<{ countries: GeometryObject; land: GeometryObject }>
const countryIdByCode: Record<string, string> = {
  CN: '156',
  IN: '356',
  JP: '392',
  ID: '360',
  KR: '410',
  PK: '586',
  NG: '566',
  EG: '818',
  ET: '231',
  ZA: '710',
  KE: '404',
  MA: '504',
  DE: '276',
  FR: '250',
  GB: '826',
  IT: '380',
  US: '840',
  BR: '076',
  MX: '484',
  CA: '124',
  AR: '032',
  CO: '170',
}
const aggregatedCountryIdsByCode: Partial<Record<string, string[]>> = {
  CN: ['156', '158'],
}

const landFeature = feature(landTopology, landTopology.objects.land) as GeoPermissibleObjects
const countryFeatures = feature(
  countriesTopology,
  countriesTopology.objects.countries,
) as GeoJSON.FeatureCollection<GeoJSON.Geometry, GeoJSON.GeoJsonProperties>
const countryBorders = mesh(
  countriesTopology,
  countriesTopology.objects.countries,
  (left: GeometryObject, right: GeometryObject) => left !== right,
)
const countryFeatureMap = new Map(
  countryFeatures.features.map((country) => [String(country.id), country]),
)

function getCountryFeature(code: string) {
  const aggregatedIds = aggregatedCountryIdsByCode[code]
  if (aggregatedIds?.length) {
    const geometries = aggregatedIds
      .map((countryId) => countryFeatureMap.get(countryId)?.geometry)
      .filter((geometry): geometry is GeoJSON.Geometry => Boolean(geometry))

    if (!geometries.length) {
      return null
    }

    const coordinates = geometries.flatMap((geometry) => {
      if (geometry.type === 'Polygon') {
        return [geometry.coordinates]
      }

      if (geometry.type === 'MultiPolygon') {
        return geometry.coordinates
      }

      return []
    })

    return {
      type: 'Feature',
      properties: { code },
      geometry: {
        type: 'MultiPolygon',
        coordinates,
      },
    } satisfies GeoJSON.Feature<GeoJSON.MultiPolygon, GeoJSON.GeoJsonProperties>
  }

  const countryId = countryIdByCode[code]
  if (!countryId) {
    return null
  }

  return countryFeatureMap.get(countryId) ?? null
}

function getLargestCountryGeometry(country: GeoJSON.Feature<GeoJSON.Geometry, GeoJSON.GeoJsonProperties>) {
  const geometry = country.geometry

  if (geometry.type === 'Polygon') {
    return geometry
  }

  if (geometry.type !== 'MultiPolygon') {
    return null
  }

  let largestPolygon: GeoJSON.Polygon | null = null
  let largestArea = -1

  geometry.coordinates.forEach((polygonCoordinates) => {
    const polygon = {
      type: 'Polygon',
      coordinates: polygonCoordinates,
    } satisfies GeoJSON.Polygon
    const area = geoArea(polygon)

    if (area > largestArea) {
      largestArea = area
      largestPolygon = polygon
    }
  })

  return largestPolygon
}

export function getCountryFocus(code: string) {
  const country = getCountryFeature(code)
  if (!country) {
    return null
  }

  const geometry = getLargestCountryGeometry(country)
  if (!geometry) {
    return null
  }

  const [lng, lat] = geoCentroid(geometry)
  return { lat, lng }
}

export function getCountryOutlineRings(code: string) {
  const country = getCountryFeature(code)
  if (!country) {
    return []
  }

  const geometry = country.geometry

  if (geometry.type === 'Polygon') {
    return geometry.coordinates.map((ring) => ring.map(([lng, lat]) => [lng, lat] as [number, number]))
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.flatMap((polygon) => (
      polygon.map((ring) => ring.map(([lng, lat]) => [lng, lat] as [number, number]))
    ))
  }

  return []
}

export function createWorldProjection(width: number, height: number, padding = 0) {
  return geoEquirectangular().fitExtent([[padding, padding], [width - padding, height - padding]], sphere)
}

export function getWorldMapSvg(width: number, height: number, padding = 0, activeCode?: string) {
  const projection = createWorldProjection(width, height, padding)
  const path = geoPath(projection)
  const activeCountry = activeCode ? getCountryFeature(activeCode) : null

  return {
    spherePath: path(sphere) ?? '',
    graticulePath: path(graticule) ?? '',
    landPath: path(landFeature) ?? '',
    borderPath: path(countryBorders) ?? '',
    activeCountryPath: activeCountry ? path(activeCountry) ?? '' : '',
    project(lng: number, lat: number) {
      const point = projection([lng, lat])
      if (!point) {
        return null
      }

      return {
        x: point[0],
        y: point[1],
      }
    },
  }
}

export function createWorldCanvasPath(ctx: CanvasRenderingContext2D, width: number, height: number, padding = 0) {
  const projection = createWorldProjection(width, height, padding)
  const path = geoPath(projection, ctx)

  return {
    drawSphere() {
      ctx.beginPath()
      path(sphere)
    },
    drawGraticule() {
      ctx.beginPath()
      path(graticule)
    },
    drawLand() {
      ctx.beginPath()
      path(landFeature)
    },
    drawBorders() {
      ctx.beginPath()
      path(countryBorders)
    },
    drawCountry(code: string) {
      const country = getCountryFeature(code)
      if (!country) {
        return
      }

      ctx.beginPath()
      path(country)
    },
  }
}
