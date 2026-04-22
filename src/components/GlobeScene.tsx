import { Line, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CatmullRomCurve3, Color, Matrix4, Quaternion, TOUCH, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { CountrySummary, DensityHotspot, MigrationRoute } from '../data/types'
import { createGlobeTextures } from './globeTexture'
import { getCountryFocus, getCountryOutlineRings } from './worldMap'

const surfaceRadius = 1.45
const outlineRadius = surfaceRadius + 0.02
const upAxis = new Vector3(0, 1, 0)
const forwardAxis = new Vector3(0, 0, 1)
const rightAxis = new Vector3(1, 0, 0)
const idleAxis = new Vector3(0, 1, 0)
const tempRotation = new Quaternion()
const fallbackAxis = new Vector3(0, 0, 1)
const sourceNormal = new Vector3()
const sourceEast = new Vector3()
const sourceNorth = new Vector3()
const sourceBasis = new Matrix4()
const sourceBasisInverse = new Matrix4()
const rotationMatrix = new Matrix4()
const targetBasis = new Matrix4().makeBasis(rightAxis, upAxis, forwardAxis)

function hashSeed(input: string) {
  let hash = 0
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) % 997
  }
  return hash / 997
}

function latLngToSphere(lat: number, lng: number, radius: number) {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lng + 180) * Math.PI) / 180
  return [-(radius * Math.sin(phi) * Math.cos(theta)), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta)] as const
}

function toVector3(lat: number, lng: number, radius: number) {
  const [x, y, z] = latLngToSphere(lat, lng, radius)
  return new Vector3(x, y, z)
}

function getNorthUpQuaternion(lat: number, lng: number) {
  sourceNormal.copy(toVector3(lat, lng, 1)).normalize()
  sourceEast.copy(upAxis).cross(sourceNormal)

  if (sourceEast.lengthSq() < 1e-6) {
    sourceEast.copy(fallbackAxis).cross(sourceNormal)
  }

  sourceEast.normalize()
  sourceNorth.copy(sourceNormal).cross(sourceEast).normalize()
  sourceBasis.makeBasis(sourceEast, sourceNorth, sourceNormal)
  sourceBasisInverse.copy(sourceBasis).invert()
  rotationMatrix.multiplyMatrices(targetBasis, sourceBasisInverse)
  return new Quaternion().setFromRotationMatrix(rotationMatrix)
}

function closeRing(points: [number, number, number][]) {
  if (points.length < 2) {
    return points
  }

  const first = points[0]
  const last = points[points.length - 1]
  return first[0] === last[0] && first[1] === last[1] && first[2] === last[2] ? points : [...points, first]
}

function getBarColor(density: number) {
  const cold = new Color('#45f0ff')
  const warm = new Color('#ff8c42')
  const t = Math.min(1, density / 500)
  return cold.lerp(warm, t)
}

function getBarHeight(populationBaseline: number) {
  const minLog = Math.log10(40_000_000)
  const maxLog = Math.log10(1_500_000_000)
  const normalized = (Math.log10(populationBaseline) - minLog) / (maxLog - minLog)
  return 0.14 + normalized * 0.9
}

function getLivePopulation(country: CountrySummary, now: number) {
  const minutesElapsed = Math.max(0, (now - new Date(country.official.populationAsOf).getTime()) / 60000)
  return country.official.populationBaseline + minutesElapsed * (country.derived.birthsPerMinute - country.derived.deathsPerMinute)
}

function compactNumber(value: number) {
  return new Intl.NumberFormat('zh-TW', {
    notation: 'compact',
    maximumFractionDigits: value >= 1_000_000_000 ? 2 : 1,
  }).format(value)
}

function CountryBar({
  country,
  active,
  hovered,
  onHover,
  onSelect,
}: {
  country: CountrySummary
  active: boolean
  hovered: boolean
  onHover: (value: string | null) => void
  onSelect: (code: string) => void
}) {
  const focus = useMemo(
    () => getCountryFocus(country.code) ?? country.coordinates,
    [country.code, country.coordinates],
  )
  const normal = useMemo(() => toVector3(focus.lat, focus.lng, 1).normalize(), [focus.lat, focus.lng])
  const barHeight = useMemo(() => getBarHeight(country.official.populationBaseline), [country.official.populationBaseline])
  const barWidth = useMemo(
    () => 0.026 + Math.min(0.02, country.official.populationBaseline / 1_600_000_000 / 24),
    [country.official.populationBaseline],
  )
  const color = useMemo(() => getBarColor(country.official.density), [country.official.density])
  const quaternion = useMemo(() => new Quaternion().setFromUnitVectors(upAxis, normal), [normal])
  const ringQuaternion = useMemo(() => new Quaternion().setFromUnitVectors(forwardAxis, normal), [normal])
  const barPosition = useMemo(() => normal.clone().multiplyScalar(surfaceRadius + barHeight / 2 + 0.014), [normal, barHeight])
  const dotPosition = useMemo(() => normal.clone().multiplyScalar(surfaceRadius + barHeight + 0.024), [normal, barHeight])
  const haloPosition = useMemo(() => normal.clone().multiplyScalar(surfaceRadius + 0.006), [normal])
  const pulse = useRef<Mesh>(null)
  const halo = useRef<Mesh>(null)
  const showMarker = !active

  useFrame((state) => {
    if (!pulse.current) {
      return
    }

    const scale = hovered || active ? 1.05 + Math.sin(state.clock.elapsedTime * 4) * 0.1 : 1
    pulse.current.scale.setScalar(scale)

    if (halo.current) {
      const haloScale = active ? 1 + Math.sin(state.clock.elapsedTime * 3.4) * 0.08 : hovered ? 0.94 : 0.74
      halo.current.scale.setScalar(haloScale)
    }
  })

  return (
    <group>
      {showMarker ? (
        <>
          <mesh ref={halo} position={haloPosition} quaternion={ringQuaternion}>
            <ringGeometry args={[0.038, 0.062, 32]} />
            <meshBasicMaterial color={color} transparent opacity={hovered ? 0.24 : 0.08} side={2} />
          </mesh>
          <mesh
            position={barPosition}
            quaternion={quaternion}
            onPointerOver={(event) => {
              event.stopPropagation()
              onHover(country.code)
            }}
            onPointerOut={() => onHover(null)}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(country.code)
            }}
          >
            <boxGeometry args={[barWidth, barHeight, barWidth]} />
            <meshStandardMaterial
              color={color}
              emissive={color.clone().multiplyScalar(hovered ? 0.62 : 0.22)}
              emissiveIntensity={0.78}
              transparent
              opacity={hovered ? 0.64 : 0.34}
            />
          </mesh>
          <mesh ref={pulse} position={dotPosition}>
            <sphereGeometry args={[0.015, 16, 16]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.05} transparent opacity={hovered ? 0.78 : 0.46} />
          </mesh>
        </>
      ) : null}
    </group>
  )
}

function MigrationArc({ route }: { route: MigrationRoute }) {
  const mover = useRef<Mesh>(null)
  const progress = useRef(hashSeed(route.id))
  const curve = useMemo(() => {
    const start = toVector3(route.from.lat, route.from.lng, surfaceRadius + 0.04)
    const end = toVector3(route.to.lat, route.to.lng, surfaceRadius + 0.04)
    const mid = start.clone().add(end).normalize().multiplyScalar(surfaceRadius + 0.36 + route.volume / 170)
    return new CatmullRomCurve3([start, mid, end])
  }, [route.from.lat, route.from.lng, route.to.lat, route.to.lng, route.volume])
  const points = useMemo(() => curve.getPoints(90).map((point) => point.toArray() as [number, number, number]), [curve])

  useFrame((_, delta) => {
    progress.current = (progress.current + delta * (0.08 + route.volume / 1600)) % 1
    const point = curve.getPoint(progress.current)
    if (mover.current) {
      mover.current.position.copy(point)
    }
  })

  return (
    <group>
      <Line points={points} color="#58f5ff" lineWidth={1.2} transparent opacity={0.46} />
      <mesh ref={mover}>
        <sphereGeometry args={[0.015 + route.volume / 9000, 12, 12]} />
        <meshBasicMaterial color="#8affff" transparent opacity={0.95} />
      </mesh>
    </group>
  )
}

function ActiveCountryOutline({ active }: { active: string }) {
  const outlineSets = useMemo(() => {
    return getCountryOutlineRings(active)
      .filter((ring) => ring.length > 2)
      .map((ring, index) => ({
        id: `${active}-${index}`,
        glow: closeRing(ring.map(([lng, lat]) => toVector3(lat, lng, outlineRadius).toArray() as [number, number, number])),
        core: closeRing(ring.map(([lng, lat]) => toVector3(lat, lng, outlineRadius + 0.006).toArray() as [number, number, number])),
      }))
  }, [active])

  if (!outlineSets.length) {
    return null
  }

  return (
    <group>
      {outlineSets.map((outline) => (
        <group key={outline.id}>
          <Line points={outline.glow} color="#4ef1ff" lineWidth={6.4} transparent opacity={0.16} />
          <Line points={outline.glow} color="#9af9ff" lineWidth={3.4} transparent opacity={0.44} />
          <Line points={outline.core} color="#f4ffff" lineWidth={1.35} transparent opacity={0.99} />
        </group>
      ))}
    </group>
  )
}

function GlobeMesh({
  active,
  onSelect,
  countries,
  hotspots,
  migrationRoutes,
  paused,
  selectedHold,
}: {
  active: string
  onSelect: (code: string) => void
  countries: CountrySummary[]
  hotspots: DensityHotspot[]
  migrationRoutes: MigrationRoute[]
  paused: boolean
  selectedHold: boolean
}) {
  const group = useRef<Group>(null)
  const [hoveredCode, setHoveredCode] = useState<string | null>(null)
  const textures = useMemo(() => createGlobeTextures(active), [active])
  const targetQuaternion = useRef(new Quaternion())
  const initialized = useRef(false)

  useEffect(() => {
    return () => {
      textures.map.dispose()
      textures.bumpMap.dispose()
      textures.roughnessMap.dispose()
    }
  }, [textures])

  useEffect(() => {
    const activeCountry = countries.find((country) => country.code === active)
    if (!activeCountry) {
      return
    }

    const focus = getCountryFocus(activeCountry.code) ?? activeCountry.coordinates
    targetQuaternion.current.copy(getNorthUpQuaternion(focus.lat, focus.lng))
  }, [active, countries])

  useFrame((_, delta) => {
    if (!group.current) {
      return
    }

    if (!initialized.current) {
      group.current.quaternion.copy(targetQuaternion.current)
      initialized.current = true
    }

    if (!paused) {
      tempRotation.setFromAxisAngle(idleAxis, delta * 0.16)
      targetQuaternion.current.premultiply(tempRotation)
    }

    const smoothing = 1 - Math.exp(-delta * (selectedHold ? 5.8 : 4.6))
    group.current.quaternion.slerp(targetQuaternion.current, smoothing)
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[surfaceRadius, 64, 64]} />
        <meshStandardMaterial
          map={textures.map}
          bumpMap={textures.bumpMap}
          bumpScale={0.05}
          roughnessMap={textures.roughnessMap}
          roughness={0.94}
          metalness={0.06}
          emissive="#0b1930"
          emissiveIntensity={0.34}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.48, 64, 64]} />
        <meshBasicMaterial color="#69c0ff" transparent opacity={0.08} wireframe />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshPhongMaterial color="#8ae3ff" transparent opacity={0.07} side={1} />
      </mesh>
      <ActiveCountryOutline active={active} />
      <Line points={[[-2.1, 0, 0], [2.1, 0, 0]]} color="#1d4f7a" lineWidth={0.6} transparent opacity={0.5} />
      <Line points={[[0, -2.1, 0], [0, 2.1, 0]]} color="#1d4f7a" lineWidth={0.6} transparent opacity={0.5} />
      {hotspots.map((hotspot) => {
        const point = latLngToSphere(hotspot.location.lat, hotspot.location.lng, 1.5)
        const radius = 0.018 + hotspot.intensity / 1500
        return (
          <mesh key={hotspot.name} position={point}>
            <sphereGeometry args={[radius, 20, 20]} />
            <meshBasicMaterial color="#ff885e" transparent opacity={0.38} />
          </mesh>
        )
      })}
      {migrationRoutes.map((route) => <MigrationArc key={route.id} route={route} />)}
      {countries.map((country) => (
        <CountryBar
          key={country.code}
          country={country}
          active={country.code === active}
          hovered={country.code === hoveredCode}
          onHover={setHoveredCode}
          onSelect={onSelect}
        />
      ))}
    </group>
  )
}

export default function GlobeScene(props: {
  active: string
  activeCountry: CountrySummary | null
  onSelect: (code: string) => void
  onInfoClose: () => void
  countries: CountrySummary[]
  hotspots: DensityHotspot[]
  migrationRoutes: MigrationRoute[]
  now: number
  holdUntil: number
  infoPinned: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const [interacting, setInteracting] = useState(false)
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const selectedHold = props.now < props.holdUntil
  const shouldPause = hovered || interacting || selectedHold || props.infoPinned

  return (
    <div
      className="globe-scene"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false)
        setInteracting(false)
      }}
      onTouchStart={() => setHovered(true)}
      onTouchEnd={() => setHovered(false)}
    >
      <Canvas camera={{ position: [0, 0, 4.8], fov: 45 }}>
        <color attach="background" args={['#04111f']} />
        <ambientLight intensity={1.2} />
        <directionalLight position={[3, 2, 4]} intensity={2.2} color="#8fd3ff" />
        <pointLight position={[-4, -2, -3]} intensity={1.5} color="#6d8bff" />
        <SceneController controlsRef={controlsRef} hovered={hovered} interacting={interacting} selectedHold={selectedHold} />
        <GlobeMesh
          active={props.active}
          onSelect={props.onSelect}
          countries={props.countries}
          hotspots={props.hotspots}
          migrationRoutes={props.migrationRoutes}
          paused={shouldPause}
          selectedHold={selectedHold}
        />
        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping
          dampingFactor={0.14}
          rotateSpeed={0.52}
          minDistance={3.45}
          maxDistance={6.2}
          touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_ROTATE }}
          onStart={() => setInteracting(true)}
          onEnd={() => setInteracting(false)}
        />
      </Canvas>
      {props.infoPinned && props.activeCountry ? (
        <div className="globe-overlay">
          <div className="globe-overlay-card">
            <button className="globe-overlay-close" onClick={props.onInfoClose} aria-label="關閉國家資訊">
              關閉
            </button>
            <div className="globe-overlay-kicker">{props.activeCountry.code} / 已選國家</div>
            <div className="globe-overlay-name">{props.activeCountry.name}</div>
            <div className="globe-overlay-row"><span>即時人口</span><strong>{compactNumber(getLivePopulation(props.activeCountry, props.now))}</strong></div>
            <div className="globe-overlay-row"><span>平均年齡</span><strong>{props.activeCountry.derived.meanAge.toFixed(1)} 歲</strong></div>
            <div className="globe-overlay-row"><span>人口密度</span><strong>{props.activeCountry.official.density}/km²</strong></div>
            <div className="globe-overlay-row"><span>每分鐘淨增</span><strong>{(props.activeCountry.derived.birthsPerMinute - props.activeCountry.derived.deathsPerMinute).toFixed(1)}</strong></div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function SceneController({
  controlsRef,
  hovered,
  interacting,
  selectedHold,
}: {
  controlsRef: { current: OrbitControlsImpl | null }
  hovered: boolean
  interacting: boolean
  selectedHold: boolean
}) {
  const { camera } = useThree()

  useFrame((_, delta) => {
    const desiredDistance = hovered || interacting ? 4.35 : selectedHold ? 4.18 : 4.8
    const currentLength = camera.position.length()
    const damping = 1 - Math.exp(-delta * 3.8)
    const nextLength = currentLength + (desiredDistance - currentLength) * damping
    camera.position.setLength(nextLength)

    controlsRef.current?.update()
  })

  return null
}
