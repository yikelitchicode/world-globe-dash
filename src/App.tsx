import { motion } from 'framer-motion'
import { lazy, startTransition, Suspense, useEffect, useMemo, useState } from 'react'
import { ageBands, countrySummaries, globalBaseline, globalDensityHotspots, migrationRoutes, regionOrder, shardTtlMs } from './data/catalog'
import { getShardCount, loadCountryDetail, warmCountryCache } from './data/countryStore'
import { getRegionKeyLabel, localizeCountryDetail, localizeCountrySummary, localizeHotspot } from './data/localization'
import type { CountryRecord, CountrySummary, DensityHotspot } from './data/types'
import { getWorldMapSvg } from './components/worldMap'
import { useAnimatedNumber } from './lib/useAnimatedNumber'
import './App.css'

type LoadedState = Record<string, CountryRecord>
const GlobeScene = lazy(() => import('./components/GlobeScene'))

function compactNumber(value: number) {
  return new Intl.NumberFormat('zh-TW', {
    notation: 'compact',
    maximumFractionDigits: value >= 1_000_000_000 ? 2 : 1,
  }).format(value)
}

function withThousands(value: number) {
  return new Intl.NumberFormat('zh-TW').format(Math.round(value))
}

function getMinutesSince(timestamp: string, now: number) {
  return Math.max(0, (now - new Date(timestamp).getTime()) / 60000)
}

function getLivePopulation(
  populationBaseline: number,
  birthsPerMinute: number,
  deathsPerMinute: number,
  populationAsOf: string,
  now: number,
) {
  const minutesElapsed = getMinutesSince(populationAsOf, now)
  return populationBaseline + minutesElapsed * (birthsPerMinute - deathsPerMinute)
}

function getDailyFlow(ratePerMinute: number, now: number) {
  const date = new Date(now)
  const utcMidnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  return ((now - utcMidnight) / 60000) * ratePerMinute
}

function useNow(tickMs = 1000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), tickMs)
    return () => window.clearInterval(timer)
  }, [tickMs])

  return now
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <div className="stat-card"><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></div>
}

function AnimatedValue({
  value,
  formatter,
  duration = 900,
}: {
  value: number
  formatter: (value: number) => string
  duration?: number
}) {
  const animated = useAnimatedNumber(value, duration)
  return <strong>{formatter(animated)}</strong>
}

function TrendChart({ values }: { values: CountryRecord['history']['urbanization'] }) {
  const points = values.map((point, index) => {
    const x = (index / (values.length - 1)) * 100
    const y = 100 - point.value
    return `${x},${y}`
  }).join(' ')

  return (
    <div className="trend-card">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="trend-svg">
        <defs>
          <linearGradient id="trend-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(130, 234, 255, 0.65)" />
            <stop offset="100%" stopColor="rgba(130, 234, 255, 0.02)" />
          </linearGradient>
        </defs>
        <polyline points={points} fill="none" stroke="#82eaff" strokeWidth="2.2" />
        <polygon points={`0,100 ${points} 100,100`} fill="url(#trend-gradient)" />
      </svg>
      <div className="trend-axis">
        {values.map((point) => <span key={point.year}>{point.year}</span>)}
      </div>
    </div>
  )
}

function PyramidChart({
  detail,
  year,
  onYearChange,
}: {
  detail: CountryRecord
  year: number
  onYearChange: (year: number) => void
}) {
  const availableYears = detail.history.pyramids.map((item) => item.year)
  const pyramid = detail.history.pyramids.find((item) => item.year === year) ?? detail.history.pyramids[0]
  const maxValue = Math.max(...pyramid.male, ...pyramid.female)

  return (
    <div className="topic-block">
      <div className="block-head">
        <div>
          <div className="topic-title">歷史人口金字塔</div>
          <p>依年齡層呈現人口結構，可切換歷史年份與前瞻快照。</p>
        </div>
        <div className="year-switch">
          {availableYears.map((entryYear) => (
            <button key={entryYear} className={entryYear === pyramid.year ? 'active' : ''} onClick={() => onYearChange(entryYear)}>
              {entryYear}
            </button>
          ))}
        </div>
      </div>
      <div className="pyramid-grid">
        {ageBands.map((band, index) => (
          <div key={band} className="pyramid-row">
            <div className="pyramid-bar pyramid-bar-left">
              <span style={{ width: `${(pyramid.male[index] / maxValue) * 100}%` }}>{pyramid.male[index]}%</span>
            </div>
            <div className="pyramid-band">{band}</div>
            <div className="pyramid-bar pyramid-bar-right">
              <span style={{ width: `${(pyramid.female[index] / maxValue) * 100}%` }}>{pyramid.female[index]}%</span>
            </div>
          </div>
        ))}
      </div>
      <div className="pyramid-legend">
        <span>男性占比</span>
        <span>女性占比</span>
      </div>
    </div>
  )
}

function DensityMap({ hotspots, activeCode }: { hotspots: DensityHotspot[]; activeCode: string }) {
  const worldMap = useMemo(() => getWorldMapSvg(960, 420, 12, activeCode), [activeCode])
  const topHotspots = [...hotspots].sort((a, b) => b.intensity - a.intensity).slice(0, 4)

  return (
    <div className="heatmap-shell">
      <div className="heatmap-card">
        <svg viewBox="0 0 960 420" className="heatmap-svg" preserveAspectRatio="none">
          <path d={worldMap.spherePath} className="heat-ocean" />
          <path d={worldMap.graticulePath} className="heat-grid-path" />
          <path d={worldMap.landPath} className="heat-land" />
          <path d={worldMap.borderPath} className="heat-borders" />
          {worldMap.activeCountryPath ? <path d={worldMap.activeCountryPath} className="heat-active-country" /> : null}
          {hotspots.map((hotspot) => {
            const point = worldMap.project(hotspot.location.lng, hotspot.location.lat)
            if (!point) {
              return null
            }
            return (
              <g key={hotspot.name}>
                <circle cx={point.x} cy={point.y} r={hotspot.radius * 1.4} className="heat-shadow" />
                <circle cx={point.x} cy={point.y} r={hotspot.radius * 0.74} className="heat-core" />
              </g>
            )
          })}
        </svg>
      </div>
      <div className="heatmap-caption">
        {topHotspots.map((hotspot) => (
          <div key={hotspot.name}>
            <span>{hotspot.name}</span>
            <strong>{hotspot.intensity}/100</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

function DrawerMetrics({ detail, now }: { detail: CountryRecord; now: number }) {
  const livePopulation = getLivePopulation(
    detail.official.populationBaseline,
    detail.derived.birthsPerMinute,
    detail.derived.deathsPerMinute,
    detail.official.populationAsOf,
    now,
  )
  const birthsToday = getDailyFlow(detail.derived.birthsPerMinute, now)
  const deathsToday = getDailyFlow(detail.derived.deathsPerMinute, now)

  return (
    <div className="drawer-grid">
      <div><span>即時人口</span><AnimatedValue value={livePopulation} formatter={compactNumber} duration={840} /></div>
      <div><span>每分鐘淨增</span><AnimatedValue value={detail.derived.birthsPerMinute - detail.derived.deathsPerMinute} formatter={(value) => value.toFixed(1)} duration={640} /></div>
      <div><span>今日出生</span><AnimatedValue value={birthsToday} formatter={withThousands} duration={900} /></div>
      <div><span>今日死亡</span><AnimatedValue value={deathsToday} formatter={withThousands} duration={900} /></div>
      <div><span>都市化率</span><AnimatedValue value={detail.official.urbanization} formatter={(value) => `${value.toFixed(1)}%`} duration={760} /></div>
      <div><span>人口密度</span><AnimatedValue value={detail.official.density} formatter={(value) => `${Math.round(value)}/km²`} duration={760} /></div>
    </div>
  )
}

function CountryNavigator({
  filteredSummaries,
  activeCode,
  countryQuery,
  onQueryChange,
  onSelect,
}: {
  filteredSummaries: CountrySummary[]
  activeCode: string
  countryQuery: string
  onQueryChange: (value: string) => void
  onSelect: (code: string) => void
}) {
  return (
    <>
      <div className="country-search-shell">
        <input
          className="country-search"
          type="search"
          value={countryQuery}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="搜尋國家、地區或代碼"
          aria-label="搜尋國家、地區或代碼"
        />
      </div>
      <div className="country-toolbar">
        {filteredSummaries.map((country) => (
          <button key={country.code} className={country.code === activeCode ? 'active' : ''} onClick={() => onSelect(country.code)}>
            <span>{country.code}</span>
            <strong>{country.name}</strong>
          </button>
        ))}
      </div>
      {filteredSummaries.length === 0 ? <div className="country-search-empty">找不到符合條件的國家或地區。</div> : null}
    </>
  )
}

export default function App() {
  const now = useNow()
  const [activeCode, setActiveCode] = useState('IN')
  const [globeHoldUntil, setGlobeHoldUntil] = useState(() => Date.now() + 5000)
  const [globeInfoOpen, setGlobeInfoOpen] = useState(false)
  const [mobileCountryDrawerOpen, setMobileCountryDrawerOpen] = useState(false)
  const [countryQuery, setCountryQuery] = useState('')
  const [pyramidYear, setPyramidYear] = useState(2020)
  const [countryDetails, setCountryDetails] = useState<LoadedState>({})
  const [loadingCode, setLoadingCode] = useState<string | null>('IN')
  const [loadedRegions, setLoadedRegions] = useState<string[]>([])
  const localizedSummaries = useMemo(() => countrySummaries.map((summary) => localizeCountrySummary(summary)), [])
  const localizedHotspots = useMemo(() => globalDensityHotspots.map((hotspot) => localizeHotspot(hotspot)), [])

  const activeSummary = useMemo(
    () => localizedSummaries.find((country) => country.code === activeCode) ?? localizedSummaries[0],
    [activeCode, localizedSummaries],
  )
  const activeDetail = useMemo(() => {
    const detail = countryDetails[activeCode] ?? null
    return detail ? localizeCountryDetail(detail) : null
  }, [activeCode, countryDetails])
  const filteredSummaries = useMemo(() => {
    const query = countryQuery.trim().toLowerCase()
    if (!query) {
      return localizedSummaries
    }

    return localizedSummaries.filter((country) => (
      country.code.toLowerCase().includes(query)
      || country.name.toLowerCase().includes(query)
      || country.region.toLowerCase().includes(query)
    ))
  }, [countryQuery, localizedSummaries])

  useEffect(() => {
    let cancelled = false

    async function hydrateCountry() {
      try {
        setLoadingCode(activeCode)
        const detail = await loadCountryDetail(activeCode)

        if (cancelled) {
          return
        }

        setCountryDetails((current) => ({ ...current, [detail.code]: detail }))
        setLoadedRegions((current) => current.includes(detail.regionKey) ? current : [...current, detail.regionKey])
        setPyramidYear((current) => detail.history.pyramids.some((pyramid) => pyramid.year === current) ? current : detail.history.pyramids[0].year)
        setLoadingCode((current) => current === activeCode ? null : current)
      } catch {
        if (!cancelled) {
          setLoadingCode(null)
        }
      }
    }

    void hydrateCountry()
    return () => {
      cancelled = true
    }
  }, [activeCode])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void warmCountryCache(['CN', 'US', 'NG', 'DE']).then(async () => {
        const warmDetails = await Promise.all(['CN', 'US', 'NG', 'DE'].map((code) => loadCountryDetail(code)))
        setCountryDetails((current) => {
          const next = { ...current }
          warmDetails.forEach((detail) => {
            next[detail.code] = detail
          })
          return next
        })
        setLoadedRegions((current) => {
          const next = new Set(current)
          warmDetails.forEach((detail) => next.add(detail.regionKey))
          return [...next]
        })
      })
    }, 1200)

    return () => window.clearTimeout(timer)
  }, [])

  const globalPulseCards = useMemo(() => {
    const livePopulation = getLivePopulation(
      globalBaseline.official.population,
      globalBaseline.derived.birthsPerMinute,
      globalBaseline.derived.deathsPerMinute,
      globalBaseline.populationAsOf,
      now,
    )
    const birthsToday = getDailyFlow(globalBaseline.derived.birthsPerMinute, now)
    const deathsToday = getDailyFlow(globalBaseline.derived.deathsPerMinute, now)
    const netToday = birthsToday - deathsToday

    return [
      { label: '全球人口', value: compactNumber(livePopulation), hint: '以基線人口搭配分鐘級出生與死亡率持續內插。' },
      { label: '今日出生', value: withThousands(birthsToday), hint: '以 UTC 00:00 重置，確保全球口徑一致。' },
      { label: '今日死亡', value: withThousands(deathsToday), hint: '與同一套即時插值引擎同步計算。' },
      { label: '今日淨增', value: `+${withThousands(netToday)}`, hint: '即使國家接近人口停滯，也能看出日內變化。' },
    ]
  }, [now])

  const strategyItems = [
    `區域資料分片：${getShardCount()} 個 code-split chunks（${regionOrder.map((regionKey) => getRegionKeyLabel(regionKey)).join(' / ')}）`,
    '國家詳情依 ISO 代碼延遲載入，並寫入 IndexedDB 做 24 小時 TTL 快取',
    '密度層已可銜接低縮放級別熱力瓦片與高縮放城市覆蓋層',
    '首屏完成後會預熱高流量國家，提升第二次互動命中率',
  ]

  function handleCountrySelect(code: string) {
    setGlobeHoldUntil(now + 5000)
    setGlobeInfoOpen(true)
    setMobileCountryDrawerOpen(false)
    startTransition(() => setActiveCode(code))
  }

  function handleGlobeInfoClose() {
    setGlobeInfoOpen(false)
    setGlobeHoldUntil(now)
  }

  return (
    <div className="world-app">
      <motion.header className="hero" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }}>
        <div>
          <div className="eyebrow">world / 全球人口情報系統</div>
          <h1>把這個專案拉到真正能承接全球人口產品的規格。</h1>
          <p>主視覺採用 WebGL 3D 地球，資料層拆成可快取、可分片、可增量擴展的區域 shards，前端同時承載即時人口估算、歷史金字塔、都市化率、密度熱力與可選擴充資料。</p>
        </div>
        <div className="hero-stats">
          <div><span>渲染器</span><strong>React Three Fiber</strong></div>
          <div><span>國家分片</span><strong>{loadedRegions.length}/{regionOrder.length} 已載入</strong></div>
          <div><span>快取策略</span><strong>IDB TTL {Math.round(shardTtlMs / 3_600_000)} 小時</strong></div>
        </div>
      </motion.header>

      <motion.section className="pulse-grid" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' }}>
        {globalPulseCards.map((card) => <StatCard key={card.label} {...card} />)}
      </motion.section>

      <aside className="country-float">
        <div className="country-float-track">
          <div className="country-float-peek" aria-hidden="true">
            <span>切換國家/地區</span>
          </div>
          <div className="country-float-body panel">
            <div className="section-kicker">國家導航</div>
            <div className="country-float-head">
              <strong>搜尋與切換國家</strong>
              <div className="country-float-actions">
                <span>{filteredSummaries.length} / {localizedSummaries.length}</span>
              </div>
            </div>
            <CountryNavigator
              filteredSummaries={filteredSummaries}
              activeCode={activeCode}
              countryQuery={countryQuery}
              onQueryChange={setCountryQuery}
              onSelect={handleCountrySelect}
            />
          </div>
        </div>
      </aside>

      <button className="mobile-country-trigger" onClick={() => setMobileCountryDrawerOpen(true)}>
        切換國家/地區
      </button>
      <div
        className={`mobile-country-backdrop${mobileCountryDrawerOpen ? ' open' : ''}`}
        onClick={() => setMobileCountryDrawerOpen(false)}
      />
      <aside className={`mobile-country-sheet panel${mobileCountryDrawerOpen ? ' open' : ''}`}>
        <div className="mobile-country-sheet-handle" aria-hidden="true" />
        <div className="mobile-country-sheet-head">
          <div>
            <div className="section-kicker">國家導航</div>
            <strong>搜尋與切換國家</strong>
          </div>
          <button className="mobile-country-close" onClick={() => setMobileCountryDrawerOpen(false)}>
            關閉
          </button>
        </div>
        <CountryNavigator
          filteredSummaries={filteredSummaries}
          activeCode={activeCode}
          countryQuery={countryQuery}
          onQueryChange={setCountryQuery}
          onSelect={handleCountrySelect}
        />
      </aside>

      <main className="main-grid">
        <motion.section className="globe-panel panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16, ease: 'easeOut' }}>
          <div className="panel-head">
            <div>
              <div className="section-kicker">視覺層</div>
              <h2>WebGL 3D 地球</h2>
            </div>
            <p>目前以 3D 地球為主舞台，人口密度熱點直接疊在球面；若後續要切換 2D 模式，可把相同分片資料餵給 Mapbox GL JS、MapLibre 或 Deck.gl。</p>
          </div>
          <div className="globe-wrap">
            <Suspense fallback={<div className="globe-loading">正在載入 WebGL 渲染器...</div>}>
              <GlobeScene
                active={activeCode}
                activeCountry={activeSummary}
                hotspots={localizedHotspots}
                countries={localizedSummaries}
                migrationRoutes={migrationRoutes}
                now={now}
                holdUntil={globeHoldUntil}
                infoPinned={globeInfoOpen}
                onInfoClose={handleGlobeInfoClose}
                onSelect={handleCountrySelect}
              />
            </Suspense>
          </div>
          <div className="globe-legend">
            <div><span>柱體高度</span><strong>代表總人口規模</strong></div>
            <div><span>柱體顏色</span><strong>青色較低密，橙色較高密</strong></div>
            <div><span>遷移弧線</span><strong>代表主要移民路徑的模擬流向</strong></div>
          </div>
          {activeDetail ? (
            <div className="globe-detail-grid">
              <div className="globe-detail-card">
                <div className="block-head">
                  <div>
                    <div className="topic-title">都市化率</div>
                    <p>結合歷史變化與前瞻估計，用來判斷哪裡應加強密度層與行為型資料覆蓋。</p>
                  </div>
                    <div className="headline-metric">{activeDetail.history.urbanization[activeDetail.history.urbanization.length - 1]?.value}%</div>
                  </div>
                <TrendChart values={activeDetail.history.urbanization} />
              </div>
              <div className="globe-detail-card fun-facts">
                <div className="topic-title">擴充資料與註記</div>
                <div className="fact-grid">
                  <div><span>社群媒體滲透率</span><strong>{activeDetail.enrichment?.socialMediaPenetration != null ? `${activeDetail.enrichment.socialMediaPenetration}%` : '未接入'}</strong></div>
                  <div><span>平均年齡</span><strong>{activeDetail.derived.meanAge.toFixed(1)} 歲</strong></div>
                  <div><span>內容層</span><strong>editorial</strong></div>
                  <div><span>所屬分片</span><strong>{getRegionKeyLabel(activeDetail.regionKey)}</strong></div>
                </div>
                <div className="note-list">
                  {activeDetail.editorial.notes.map((note) => <p key={note}>{note}</p>)}
                </div>
              </div>
            </div>
          ) : null}
        </motion.section>

        <motion.aside className="drawer panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.24, ease: 'easeOut' }}>
          <div className="section-kicker">國家側欄</div>
          <h2>{activeSummary.name}</h2>
          <div className="meta-row">{activeSummary.region} · 基線人口 {compactNumber(activeSummary.official.populationBaseline)} · {activeSummary.editorial.spotlight}</div>
          {loadingCode === activeCode && !activeDetail ? <div className="loading-chip">正在載入 {getRegionKeyLabel(activeSummary.regionKey)} 分片...</div> : null}
          {activeDetail ? <DrawerMetrics detail={activeDetail} now={now} /> : null}
          {activeDetail ? <PyramidChart detail={activeDetail} year={pyramidYear} onYearChange={setPyramidYear} /> : null}
        </motion.aside>
      </main>

      <section className="bottom-grid">
        <div className="panel density-panel">
          <div className="panel-head compact">
            <div>
              <div className="section-kicker">人口密度</div>
              <h2>2D 熱力地圖</h2>
            </div>
            <p>底部 2D 視圖已改成真實世界輪廓，熱點直接投影在地圖形狀上。正式部署時可把同一座標系替換成 raster heat tiles 或 Deck.gl 聚合層。</p>
          </div>
          <DensityMap hotspots={localizedHotspots} activeCode={activeCode} />
          <div className="density-explain">
            <span>閱讀方式</span>
            <p>亮黃色與暖橙色代表相對較高的人口密度熱點；卡片中的數值是熱點強度指數，方便快速比較，不是實際每平方公里人口數。</p>
          </div>
        </div>
        <div className="panel strategy-panel">
          <div className="section-kicker">效能</div>
          <h2>分片與快取策略</h2>
          <ul className="strategy-list">{strategyItems.map((item) => <li key={item}>{item}</li>)}</ul>
          <div className="stack-grid">
            <div><span>前端框架</span><strong>React + R3F + Vite</strong></div>
            <div><span>渲染模式</span><strong>WebGL 地球優先</strong></div>
            <div><span>快取層</span><strong>IndexedDB + 分塊快取</strong></div>
            <div><span>擴展路徑</span><strong>瓦片 + 城市覆蓋層</strong></div>
          </div>
          <div className="cache-status">
            <div><span>預熱國家</span><strong>CN / US / NG / DE</strong></div>
            <div><span>已載入分片</span><strong>{loadedRegions.length}/{regionOrder.length}</strong></div>
            <div><span>國家紀錄</span><strong>{Object.keys(countryDetails).length}</strong></div>
          </div>
        </div>
      </section>
    </div>
  )
}
