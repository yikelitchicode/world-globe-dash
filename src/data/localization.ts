import type { CountryRecord, CountrySummary, DensityHotspot, RegionKey } from './types'

const countryNames: Record<string, string> = {
  CN: '中國',
  IN: '印度',
  JP: '日本',
  ID: '印尼',
  KR: '南韓',
  PK: '巴基斯坦',
  NG: '奈及利亞',
  EG: '埃及',
  ET: '衣索比亞',
  ZA: '南非',
  KE: '肯亞',
  MA: '摩洛哥',
  DE: '德國',
  FR: '法國',
  GB: '英國',
  IT: '義大利',
  US: '美國',
  BR: '巴西',
  MX: '墨西哥',
  CA: '加拿大',
  AR: '阿根廷',
  CO: '哥倫比亞',
}

const regionNames: Record<string, string> = {
  'East Asia': '東亞',
  'South Asia': '南亞',
  'Southeast Asia': '東南亞',
  'West Africa': '西非',
  'North Africa': '北非',
  'East Africa': '東非',
  'Southern Africa': '南部非洲',
  'Western Europe': '西歐',
  'Southern Europe': '南歐',
  'North America': '北美洲',
  'South America': '南美洲',
}

const regionKeyNames: Record<RegionKey, string> = {
  asia: '亞洲',
  africa: '非洲',
  europe: '歐洲',
  americas: '美洲',
}

const spotlights: Record<string, string> = {
  CN: '此處以含台灣的聚合口徑呈現中國，人口與產業仍高度集中在東部沿海走廊。',
  IN: '自然增加仍強勁，且一線城市持續吸納大量都市移民。',
  JP: '高度都市集中，但自然增加長期為負，人口結構持續老化。',
  ID: '群島型人口成長明顯偏向爪哇島與雅加達都市外溢區。',
  KR: '超高密度的人口與就業系統明顯集中在首都圈，且生育率極低。',
  PK: '高自然增加持續推升喀拉蚩到拉合爾的人口壓力。',
  NG: '屬於全球成長最快的大型人口體之一。',
  EG: '人口壓力仍然極度集中在尼羅河谷與三角洲。',
  ET: '年齡結構年輕，都市化仍有很長的上升空間。',
  ZA: '已是都市多數社會，但各大都會之間差異明顯。',
  KE: '年輕人口正推動奈洛比與次級城市加速進入都市轉型期。',
  MA: '大西洋沿岸城市帶持續整合，內陸成長則較不均衡。',
  DE: '都市系統穩定，人口金字塔明顯偏向高齡。',
  FR: '都會帶密集，但內陸地區成長相對平緩。',
  GB: '人口高度都會化，倫敦仍明顯主導整個國家的人口與服務網絡。',
  IT: '高齡化與走廊型聚落分布，讓南北差異在地圖上特別明顯。',
  US: '都市化率很高，人口遷移正持續重塑太陽帶都會區。',
  BR: '高度都市化，人口主要沿大西洋沿岸聚集。',
  MX: '北部工業走廊與中央高原仍是主要人口與經濟核心。',
  CA: '全國地理分布稀疏，但人口高度集中在少數都會帶。',
  AR: '高度都市化的人口仍強烈集中在布宜諾斯艾利斯與少數大型節點。',
  CO: '安地斯山城帶與加勒比海門戶城市主導整體人口分布。',
}

const notesByCountry: Record<string, string[]> = {
  CN: ['即時人口估算以 2026 年 4 月 1 日基線為起點，依出生與死亡分鐘率持續內插，並以含台灣的聚合口徑呈現。', '人口密度與資料請求主要集中在東部沿海、台灣西部走廊與內陸製造業帶。'],
  IN: ['自然增加為正，因此即時人口計數器會持續明顯上升。', '城市級分片應優先涵蓋德里、孟買、班加羅爾、海得拉巴、清奈與加爾各答走廊。'],
  JP: ['自然增加為負，因此出生與死亡差值會讓總量逐步收縮。', '熱力圖需求主要集中在太平洋沿岸都市走廊。'],
  ID: ['資料分片應將爪哇城市群與外島聚合資料分開處理。', '當印尼成為焦點國家時，建議預抓雅加達與泗水相關城市資料。'],
  KR: ['首都圈的高密度會讓全國平均值失真，因此建議保留都會級密度圖層。', '即時人口雖然近乎停滯，但卡片中的出生與死亡流量仍能保留變化感。'],
  PK: ['國家層級資料很適合搭配喀拉蚩、拉合爾、拉瓦爾品第等都會分片。', '人口金字塔會長時間維持年輕寬底結構，適合拿來對照高齡國家。'],
  NG: ['高正向自然增加使日內出生數明顯快於死亡數。', '拉哥斯、卡諾與哈科特港值得在國家分片之外再做城市層級細分。'],
  EG: ['全國平均密度掩蓋了尼羅河沿岸極端集中的聚居現象。', '地圖管線應支援河谷型覆蓋層，而不只是單純國界著色。'],
  ET: ['國家詳情載入時，應同步預熱阿迪斯阿貝巴與製造業聚落的城市資料。', '這個國家更值得看都市化曲線的斜率，而不只是目前都市化率。'],
  ZA: ['僅看全國平均密度會低估豪登省都會核心的集中程度。', '趣味資料層在此很有價值，因為行為指標常與都市可及性高度相關。'],
  KE: ['肯亞很適合測試「全國平均不高，但都會聚集很強」的密度呈現方式。', '奈洛比與蒙巴薩可作為城市層快取預熱的第一批節點。'],
  MA: ['地圖上應凸顯卡薩布蘭卡－拉巴特軸線，而不是只看全國平均。', '如果要接城市資料，建議把沿海與內陸分成不同分片策略。'],
  DE: ['國家分片可以維持精簡，但都市疊圖應獨立處理萊茵-魯爾、柏林與慕尼黑。', '人口金字塔 UI 需要能表達負自然增加，而不誤導成劇烈崩跌。'],
  FR: ['國家層級時間序列可直接快取，真正昂貴的是都會級人口密度瓦片。', '行為型資料更適合作為右側抽屜的可選覆蓋，而不是主地圖符號。'],
  GB: ['英國適合把大倫敦、曼徹斯特－利物浦與中部走廊拆成不同熱點層。', '右側資訊欄可用來比較高都市化與低自然增加並存的狀態。'],
  IT: ['義大利需要更凸顯波河平原與南部都市帶的落差。', '全國指標之外，米蘭、羅馬、拿坡里應視為不同城市族群來快取。'],
  US: ['城市覆蓋層應拆分為波士華帶、德州三角與加州巨型區域。', '美國淨成長不算大，因此即使總量變化平緩，也要用日內出生/死亡顯示動態。'],
  BR: ['全國熱力圖應強力下採樣亞馬遜地區，同時保留大西洋沿岸都會細節。', '社群滲透率足夠高，適合在國家詳情中預設展示趣味資料層。'],
  MX: ['中央高原與北部製造業走廊應拆成不同瓦片家族處理。', '姓氏與睡眠資料適合放在右側抽屜，不適合作為主地圖符號。'],
  CA: ['人口密度熱圖必須凸顯都會熱點，否則國家平均值幾乎沒有意義。', '加拿大很適合用來測試前端激進下採樣與快取重用策略。'],
  AR: ['阿根廷在全國平均密度偏低時，更需要凸顯布宜諾斯艾利斯的都會集中。', '都市化率很高，適合與巴西、墨西哥做區域對比。'],
  CO: ['山地地形會讓人口聚集更呈現走廊特性，適合搭配遷移弧線一起看。', '哥倫比亞可用來測試多節點城市系統而非單核心首都模式。'],
}

const hotspotNames: Record<string, string> = {
  'Pearl River Delta': '珠江三角洲',
  'Yangtze River Delta': '長江三角洲',
  'Indo-Gangetic Plain': '印度-恆河平原',
  'Dhaka Corridor': '達卡走廊',
  'Java Megalopolis': '爪哇都市帶',
  'Nile Valley': '尼羅河谷',
  'Lagos Urban Belt': '拉哥斯城市帶',
  'Tokyo-Yokohama': '東京－橫濱',
  'Rhine-Ruhr': '萊茵－魯爾',
  BosWash: '美國東岸都會帶',
  'Sao Paulo Coast': '聖保羅沿海帶',
  'Mexico Plateau': '墨西哥高原',
}

export function localizeCountrySummary(summary: CountrySummary): CountrySummary {
  return {
    ...summary,
    name: countryNames[summary.code] ?? summary.name,
    region: regionNames[summary.region] ?? summary.region,
    editorial: {
      ...summary.editorial,
      spotlight: spotlights[summary.code] ?? summary.editorial.spotlight,
    },
  }
}

export function localizeCountryDetail(detail: CountryRecord): CountryRecord {
  return {
    ...detail,
    name: countryNames[detail.code] ?? detail.name,
    region: regionNames[detail.region] ?? detail.region,
    editorial: {
      ...detail.editorial,
      spotlight: spotlights[detail.code] ?? detail.editorial.spotlight,
      notes: notesByCountry[detail.code] ?? detail.editorial.notes,
    },
  }
}

export function localizeHotspot(hotspot: DensityHotspot): DensityHotspot {
  return {
    ...hotspot,
    name: hotspotNames[hotspot.name] ?? hotspot.name,
  }
}

export function getRegionKeyLabel(regionKey: RegionKey) {
  return regionKeyNames[regionKey] ?? regionKey
}
