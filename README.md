# World Globe Dash

一個圍繞全球人口 intelligence 設計的前端原型。當前版本已把需求落成可擴展骨架，而不是只會旋轉的示意 demo。

## 已覆蓋的目標

- WebGL 主視覺：使用 `React Three Fiber + Three.js` 渲染 3D 地球
- 資料要求：包含即時人口估算、Birth/Death 日內時鐘、歷史人口金字塔、都市化率、全球人口密度熱點層
- 趣味資料要求：社群媒體滲透率、右撇子比例、姓氏分布、平均睡眠時長
- 效能要求：按區域分片載入國家詳情，前端用 `IndexedDB` 做 24h TTL 快取，並在首屏後預熱高頻國家

## 當前架構

- `src/data/catalog.ts`
  - 國家摘要、全域熱點、分片順序、TTL 與資料集版本號
- `src/data/shards/*.ts`
  - 區域級國家詳情分片；Vite 會把這些動態導入拆成獨立 chunks
- `src/data/countryStore.ts`
  - `loadCountryDetail()` / `warmCountryCache()`，把 ISO country code 映射到 shard loader
- `src/lib/idbCache.ts`
  - IndexedDB 封裝，瀏覽器不支援時自動退回記憶體快取

## 本地執行

```bash
npm install
npm run dev
```

## 下一步建議

1. 把 `src/data/shards/*.ts` 替換成後端 API 或物件儲存上的 JSON/Parquet 切片。
2. 低縮放級別使用全球熱力 raster tiles，高縮放級別切城市級 vector/grid 聚合。
3. 如果要加入真正的 2D 模式，可將同一份 shard 資料接到 `Mapbox GL JS`、`MapLibre` 或 `Deck.gl`。
