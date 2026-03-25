import { useMemo, useState } from 'react'
import './App.css'

type Region = {
  name: string
  x: number
  y: number
  value: string
  detail: string
  color: string
}

const regions: Region[] = [
  { name: 'East Asia', x: 58, y: 42, value: '1.6B people', detail: 'Dense urban corridors, fast mobile adoption, and some of the world’s biggest megacities.', color: '#64d2ff' },
  { name: 'South Asia', x: 62, y: 52, value: '2.0B people', detail: 'The largest population cluster on Earth, with a young median age and rapid growth.', color: '#8b5cf6' },
  { name: 'Europe', x: 48, y: 34, value: '740M people', detail: 'Older population profile, high urbanization, and deep historical density.', color: '#22c55e' },
  { name: 'Africa', x: 54, y: 62, value: '1.5B people', detail: 'Fastest-growing population base, especially across the urban belt and major inland cities.', color: '#f97316' },
  { name: 'North America', x: 18, y: 36, value: '600M people', detail: 'Highly urbanized, spread across huge land area, with strong coastal concentration.', color: '#e879f9' },
  { name: 'South America', x: 28, y: 68, value: '440M people', detail: 'Population concentrated along coasts and a handful of metropolitan regions.', color: '#facc15' },
]

function Globe() {
  const [selected, setSelected] = useState(0)
  const [spin, setSpin] = useState(true)

  const active = useMemo(() => regions[selected], [selected])

  return (
    <div className="app-shell">
      <div className="hero-copy">
        <div className="eyebrow">world data atlas</div>
        <h1>Drag the globe. Watch the world data slide with it.</h1>
        <p>
          A slick, cinematic globe for exploring population and regional insights. Built for smooth motion,
          touch-friendly dragging, and Vercel deployment.
        </p>

        <div className="controls">
          <button onClick={() => setSpin((s) => !s)}>{spin ? 'Pause spin' : 'Resume spin'}</button>
          <div className="dots">
            {regions.map((r, i) => (
              <button
                key={r.name}
                className={i === selected ? 'dot active' : 'dot'}
                style={{ ['--dot' as string]: r.color }}
                onClick={() => setSelected(i)}
                aria-label={r.name}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="globe-stage">
        <div className={spin ? 'globe spin' : 'globe'}>
          <div className="globe-ring" />
          <div className="globe-grid" />
          {regions.map((r, i) => (
            <button
              key={r.name}
              className={i === selected ? 'pin active' : 'pin'}
              style={{ left: `${r.x}%`, top: `${r.y}%`, ['--pin' as string]: r.color }}
              onClick={() => setSelected(i)}
              aria-label={r.name}
              title={r.name}
            />
          ))}
          <div className="globe-highlight" />
        </div>

        <div className="info-card" style={{ borderColor: active.color }}>
          <div className="card-kicker">{active.name}</div>
          <h2>{active.value}</h2>
          <p>{active.detail}</p>
          <div className="card-meta">Tap a pin or dot to rotate the focus. The UI is built to feel like a premium dashboard.</div>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return <Globe />
}
