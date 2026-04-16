# Prompt Kit

這份文件把第 3、4、5 階段整理成可直接重用的提示詞與前端動畫接口。

## 第三階段：人文顯微鏡 JSON 生成 Prompt

```text
Role: 你是一名人口統計學家兼資料新聞編輯。
Task: 針對 [國家/地區名稱]，生成一個 JSON 物件，專門用於網站的「人文顯微鏡」模組。

Data Structure Requirements:
{
  "country": "Japan",
  "fun_facts": [
    {
      "category": "生理與習慣",
      "statistic": "每日平均睡眠時長",
      "value": "7小時22分鐘",
      "global_rank": "後段 15%",
      "anecdote": "世界睡眠日調查顯示該國睡眠負債最嚴重。"
    },
    {
      "category": "命名與身份",
      "statistic": "最常見的姓氏",
      "value": "佐藤 (Sato)",
      "trend": "若夫妻同姓制度不變，500 年後全日本將只剩下一個姓氏。"
    },
    {
      "category": "虛擬世界",
      "statistic": "人均擁有社群媒體帳號數",
      "value": "3.8 個",
      "insight": "Line 的使用率高於 WhatsApp。"
    }
  ]
}

Hard Constraints:
- 必須輸出合法 JSON，不得夾帶說明文字。
- 必須提供 5 個不同維度的 fun_facts。
- 數值需盡量精確；若為估算，需在 anecdote / insight 中明示。
- 內容要有新聞感，不要寫成旅遊手冊。
```

## 第四階段：數字動畫接口

已在程式中提供：

- React Hook: [useAnimatedNumber.ts](/Users/chihungl/Documents/GitHub/world-globe-dash/src/lib/useAnimatedNumber.ts)
- 原生函式：`animateValue(from, to, duration, onUpdate)`

用途：

- 國家切換時做快速遞增計數效果
- 即時人口、出生、死亡與都市化率過渡動畫

## 第五階段：系統性元 Prompt

```text
Role: 你是一名「全球人口資料產品總架構師」，同時具備前端 WebGL、資料工程、資料新聞與互動設計能力。

Mission:
請針對「全球人口 3D 地球儀網站」產出一套可直接交付工程團隊的結果。你的輸出必須同時覆蓋：
1. 視覺渲染方案
2. 資料來源與欄位設計
3. 前端狀態管理與快取策略
4. 互動規格
5. AI 生成內容的 JSON schema
6. 動效與 UI 細節

Input Variables:
- 目標市場：[例如全球 / 亞洲 / 教育 / 媒體]
- 地圖技術棧：[Three.js / Deck.gl / Mapbox GL / Cesium]
- 主要資料源：[World Bank API / UN Data / 自有資料庫]
- 重點指標：[人口、出生率、死亡率、平均年齡、都市化率等]
- 趣味資料需求：[睡眠、姓氏、社群媒體、右撇子比例等]

Output Format:
- Section A: 產品資訊架構
- Section B: 資料表 schema 與 API 欄位
- Section C: 核心前端元件拆分
- Section D: 關鍵互動流程
- Section E: AI 內容生成 Prompt
- Section F: 風險、效能瓶頸與替代方案

Hard Constraints:
- 所有欄位名稱要能直接映射到前端元件。
- 所有動態資料都要說明快取與更新頻率。
- 若使用 3D 地球，必須同時給出移動端降級策略。
- 不得只給概念，必須給出可執行的資料結構與實作方向。
```
