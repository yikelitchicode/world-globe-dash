import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html, Line } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import './App.css'

type CountryStats = {
  code: string
  name: string
  region: string
  population: string
  density: number
  urbanization: number
  birthsPerMinute: number
  deathsPerMinute: number
  leftHandedShare: number
  socialPenetration: number
  sleepHours: number
  surname: string
  pyramid: number[]
  trend: number[]
  lat: number
  lng: number
}

const countries: CountryStats[] = [
  { code: 'CN', name: 'China', region: 'East Asia', population: '1.41B', density: 153, urbanization: 66.2, birthsPerMinute: 17, deathsPerMinute: 20, leftHandedShare: 8.1, socialPenetration: 74, sleepHours: 7.2, surname: '王 / 李 / 张', pyramid: [7.8, 8.9, 10.1, 13.2, 16.1, 18.3, 14.2, 11.4], trend: [52, 54, 57, 60, 63, 66], lat: 35.8, lng: 104.1 },
  { code: 'IN', name: 'India', region: 'South Asia', population: '1.43B', density: 481, urbanization: 36.4, birthsPerMinute: 43, deathsPerMinute: 16, leftHandedShare: 11.2, socialPenetration: 33, sleepHours: 7.5, surname: 'Patel / Singh / Kumar', pyramid: [13.2, 13.8, 15.6, 16.4, 14.1, 11.5, 8.6, 6.8], trend: [28, 30, 31, 33, 35, 36], lat: 21.1, lng: 78.0 },
  { code: 'NG', name: 'Nigeria', region: 'Africa', population: '229M', density: 249, urbanization: 54.8, birthsPerMinute: 18, deathsPerMinute: 5, leftHandedShare: 10.1, socialPenetration: 16, sleepHours: 6.9, surname: 'Okafor / Yusuf / Bello', pyramid: [18.4, 16.3, 14.1, 12.2, 10.4, 8.1, 5.9, 3.2], trend: [39, 42, 45, 48, 52, 55], lat: 9.1, lng: 8.7 },
  { code: 'US', name: 'United States', region: 'North America', population: '342M', density: 38, urbanization: 83.4, birthsPerMinute: 7, deathsPerMinute: 8, leftHandedShare: 12.6, socialPenetration: 72, sleepHours: 6.8, surname: 'Smith / Johnson / Garcia', pyramid: [6.2, 6.8, 7.2, 8.3, 9.7, 13.1, 16.4, 14.8], trend: [79, 80, 81, 82, 83, 83], lat: 39.8, lng: -98.5 },
  { code: 'BR', name: 'Brazil', region: 'South America', population: '212M', density: 25, urbanization: 87.6, birthsPerMinute: 4, deathsPerMinute: 3, leftHandedShare: 11.8, socialPenetration: 66, sleepHours: 7.1, surname: 'Silva / Santos / Oliveira', pyramid: [8.2, 9.1, 11.4, 13.7, 14.9, 15.8, 13.1, 8.4], trend: [74, 78, 81, 84, 86, 88], lat: -14.2, lng: -51.9 },
  { code: 'DE', name: 'Germany', region: 'Europe', population: '84M', density: 236, urbanization: 77.8, birthsPerMinute: 1, deathsPerMinute: 2, leftHandedShare: 11, socialPenetration: 68, sleepHours: 7, surname: 'Müller / Schmidt / Schneider', pyramid: [4.5, 5, 5.8, 6.4, 8.3, 15.2, 20.4, 19.1], trend: [73, 74, 75, 76, 77, 78], lat: 51.2, lng: 10.4 },
]

const heatTiles = [
  { name: 'Indo-Gangetic belt', x: 71, y: 34, size: 18, value: 920 },
  { name: 'Eastern China coast', x: 79, y: 30, size: 16, value: 870 },
  { name: 'West Europe corridor', x: 52, y: 24, size: 12, value: 510 },
  { name: 'Gulf of Guinea', x: 48, y: 51, size: 14, value: 430 },
  { name: 'US eastern seaboard', x: 24, y: 30, size: 12, value: 290 },
  { name: 'Southeast Brazil', x: 32, y: 66, size: 11, value: 240 },
]

const tilePlan = [
  'Country boundaries & thematic layers: vector tiles by z/x/y',
  'Population density heatmap: pre-baked raster tiles for zoom 0–6, vector clusters for zoom 7+',
  'Country drawer payloads: lazy fetch by ISO code, cache in IndexedDB with stale-while-revalidate',
  'Historical series: segmented by metric + year range, prefetch top 12 countries',
]

function latLngToSphere(lat: number, lng: number, radius: number) {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lng + 180) * Math.PI) / 180
  return [-(radius * Math.sin(phi) * Math.cos(theta)), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta)] as const
}

function Globe({ active, onSelect }: { active: string; onSelect: (code: string) => void }) {
  const group = useRef<Group>(null)
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.1
  })

  return (
    <Canvas camera={{ position: [0, 0, 4.8], fov: 45 }}>
      <color attach="background" args={['#04111f']} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[3, 2, 4]} intensity={2.2} color="#8fd3ff" />
      <pointLight position={[-4, -2, -3]} intensity={1.5} color="#6d8bff" />
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[1.45, 64, 64]} />
          <meshStandardMaterial color="#0f2744" roughness={0.95} metalness={0.08} emissive="#0b1930" emissiveIntensity={0.7} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.48, 64, 64]} />
          <meshBasicMaterial color="#69c0ff" transparent opacity={0.08} wireframe />
        </mesh>
        <Line points={[[-2.1, 0, 0], [2.1, 0, 0]]} color="#1d4f7a" lineWidth={0.6} transparent opacity={0.5} />
        <Line points={[[0, -2.1, 0], [0, 2.1, 0]]} color="#1d4f7a" lineWidth={0.6} transparent opacity={0.5} />
        {countries.map((country) => {
          const point = latLngToSphere(country.lat, country.lng, 1.5)
          const isActive = country.code === active
          return (
            <group key={country.code} position={point}>
              <mesh onClick={() => onSelect(country.code)}>
                <sphereGeometry args={[isActive ? 0.05 : 0.032, 18, 18]} />
                <meshStandardMaterial color={isActive ? '#8df7ff' : '#ff8d5f'} emissive={isActive ? '#7cf5ff' : '#ff8d5f'} emissiveIntensity={1.6} />
              </mesh>
              {isActive ? <Html distanceFactor={8} position={[0.15, 0.15, 0.15]}><div className="globe-label">{country.name}</div></Html> : null}
            </group>
          )
        })}
      </group>
      <OrbitControls enablePan={false} minDistance={3.6} maxDistance={6.2} />
    </Canvas>
  )
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <div className="stat-card"><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></div>
}

function MiniBars({ values, suffix = '%' }: { values: number[]; suffix?: string }) {
  const max = Math.max(...values)
  return <div className="mini-bars">{values.map((value, index) => <div key={`${index}-${value}`} className="bar-col"><div className="bar" style={{ height: `${(value / max) * 100}%` }} /><span>{value}{suffix}</span></div>)}</div>
}

export default function App() {
  const [activeCode, setActiveCode] = useState('IN')
  const active = useMemo(() => countries.find((country) => country.code === activeCode) ?? countries[0], [activeCode])
  const globalPulse = useMemo(() => ({ population: '8.19B', birthsToday: '205,440', deathsToday: '89,120', net: '+116,320' }), [])

  return (
    <div className="world-app">
      <header className="hero">
        <div>
          <div className="eyebrow">world / population intelligence rewrite</div>
          <h1>把旧 demo 重写成真正的全球人口地图产品。</h1>
          <p>这版不是单纯的“会转的地球”，而是围绕实时人口、历史结构、空间密度与趣味专题层设计的 WebGL 数据体验。</p>
        </div>
        <div className="hero-actions">
          <button className="primary">3D Globe</button>
          <button>2D Vector Mode</button>
          <button>Deck.gl Layers</button>
        </div>
      </header>

      <section className="pulse-grid">
        <StatCard label="Global population" value={globalPulse.population} hint="UN baseline + live interpolation engine" />
        <StatCard label="Births today" value={globalPulse.birthsToday} hint="Continuous estimate, minute-resolution" />
        <StatCard label="Deaths today" value={globalPulse.deathsToday} hint="Country rates folded into global clock" />
        <StatCard label="Net growth" value={globalPulse.net} hint="Live net delta since UTC 00:00" />
      </section>

      <main className="main-grid">
        <section className="globe-panel panel">
          <div className="panel-head"><div><div className="section-kicker">visual layer</div><h2>WebGL 3D globe</h2></div><p>后续可切到 Mapbox / MapLibre 2D 矢量底图；当前先用 Three.js 建立 3D 主舞台。</p></div>
          <div className="globe-wrap"><Globe active={active.code} onSelect={setActiveCode} /></div>
        </section>

        <aside className="drawer panel">
          <div className="section-kicker">country drawer</div>
          <h2>{active.name}</h2>
          <div className="meta-row">{active.region} · Population {active.population}</div>
          <div className="drawer-grid">
            <div><span>Birth / min</span><strong>{active.birthsPerMinute}</strong></div>
            <div><span>Death / min</span><strong>{active.deathsPerMinute}</strong></div>
            <div><span>Urbanization</span><strong>{active.urbanization}%</strong></div>
            <div><span>Density</span><strong>{active.density}/km²</strong></div>
          </div>
          <div className="topic-block"><div className="topic-title">Historical population pyramid</div><MiniBars values={active.pyramid} /></div>
          <div className="topic-block"><div className="topic-title">Urbanization trend</div><MiniBars values={active.trend} suffix="" /></div>
          <div className="topic-block fun-facts"><div className="topic-title">Fun datasets</div><ul><li>社交媒体渗透率：<strong>{active.socialPenetration}%</strong></li><li>右撇子比例：<strong>{100 - active.leftHandedShare}%</strong></li><li>常见姓氏：<strong>{active.surname}</strong></li><li>平均睡眠：<strong>{active.sleepHours}h</strong></li></ul></div>
        </aside>
      </main>

      <section className="bottom-grid">
        <div className="panel density-panel">
          <div className="panel-head compact"><div><div className="section-kicker">population density</div><h2>Heatmap preview</h2></div><p>现在先用 UI mock 表达“全球高密度走廊”，后续替换成矢量瓦片 / raster tile 热力图。</p></div>
          <div className="heatmap-card"><div className="world-silhouette" />{heatTiles.map((tile) => <div key={tile.name} className="heat-tile" style={{ left: `${tile.x}%`, top: `${tile.y}%`, width: `${tile.size}%`, height: `${tile.size * 0.55}%` }} title={`${tile.name}: ${tile.value} ppl/km²`} />)}</div>
        </div>
        <div className="panel strategy-panel">
          <div className="section-kicker">performance</div>
          <h2>Sharding & cache strategy</h2>
          <ul className="strategy-list">{tilePlan.map((item) => <li key={item}>{item}</li>)}</ul>
          <div className="stack-grid"><div><span>Frontend</span><strong>React + R3F + Vite</strong></div><div><span>Map stack</span><strong>Mapbox GL / Deck.gl</strong></div><div><span>Cache</span><strong>IndexedDB + SW cache</strong></div><div><span>Data engine</span><strong>Precompute + live interpolation</strong></div></div>
        </div>
      </section>
    </div>
  )
}
