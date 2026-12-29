# 鹿野高台熱氣球 3D 導覽

天亮前，熱氣球在台東的草原上一顆一顆站起來。這個網站用六個可互動的 3D 場景，介紹鹿野高台熱氣球怎麼飛、怎麼搭、怎麼拍、怎麼去，以及龍田、紅烏龍和二層坪水橋等周邊景點。

**線上瀏覽：<https://isvincent.github.io/3D-LuyeHighland/>**

![封面](icons/cover.jpg)

> 資料查核至 **2026 年 12 月 29 日**。場次、票價、停車和接駁都是 2026 年的規定，2027 年的安排還沒公布。出發前請看[官方網站](https://balloontaiwan.taitung.gov.tw)。這是獨立製作的教育導覽，不是官方網站。

## 內容

二十四站、七十七段臺灣語音旁白。

| 站 | 場景 | 重點 |
|---|---|---|
| 序幕、2011、會場 | 高台會場 | 活動由來、場地配置、十多顆原創造型球 |
| 位置、交通、行程 | 縱谷沙盤 | 真實地形、火車與接駁、自行開車、半天到兩天的走法 |
| 構造、原理 | 熱氣球研究室 | 球皮、燃燒器、吊籃拆解；溫度、重量與浮力計算 |
| 立球、場次、繫留、資格 | 高台會場 | 攤球、灌冷空氣、點火；早晚場、購票、搭乘限制 |
| 自由飛 | 高台會場到龍田 | 親手操作燃燒器和排氣，用不同高度的風飛到大草坪 |
| 天氣、光雕 | 高台會場 | 停飛標準、收球與退費；夜間燈光、無人機與煙火 |
| 入園、必拍 | 高台會場 | 停車、空拍機、草坪規範；五個拍照位置與快門練習 |
| 步道、飛行傘 | 高台崖邊 | 龍高步道、飛行傘管理規定 |
| 茶 | 紅烏龍茶寮 | 製茶步驟、滾筒、布球、焙籠 |
| 龍田、神社 | 龍田村 | 棋盤式村落、綠色隧道、崑慈堂、鹿野神社 |
| 水橋 | 二層坪水橋 | 紅白色灌溉水橋、花田、武陵綠色隧道 |
| 測驗 | 高台會場 | 每次抽十題 |

## 操作

| 動作 | 電腦 | 手機、平板 |
|---|---|---|
| 旋轉 | 滑鼠左鍵拖曳 | 單指滑動 |
| 縮放 | 滾輪 | 雙指開合 |
| 平移 | 右鍵拖曳 | 雙指滑動 |
| 回到全景 | 右上角全景按鈕 | 同左 |
| 與人物、物品互動 | 點一下；標示「可拖曳」的物品可以拖 | 同左 |
| 換段 | 左右方向鍵或底部的熱氣球列 | 點熱氣球列或上一段、下一段 |
| 飛行 | 按住「燃燒器」「排氣」，或按住 B、V 鍵 | 按住按鈕 |

- **自動導覽**：按「播放」，語音、鏡頭、場景動作和儀表板會一起往下走。
- **手動導覽**：隨時可以暫停，自己轉動視角，或從底部的熱氣球列跳到任一站。

### 語音

使用瀏覽器內建的語音合成，預設選擇臺灣語音（例如 Windows 的 Hanhan、Yating，Apple 的美佳）。裝置沒有臺灣語音時會提示，可以在設定裡自行挑選。沒有語音功能時，改用字幕計時播放。

## 放上 GitHub Pages

1. 建立新的 repository，把這個資料夾裡的**所有檔案**（包含 `.nojekyll` 和 `.github`）上傳到 `main` 分支的根目錄。
2. 到 **Settings → Pages**，把 Source 設為 **GitHub Actions**。
3. 等 Actions 跑完，網址是 `https://你的帳號.github.io/repository名稱/`。

也可以把 Source 設為 **Deploy from a branch**，選 `main` 和 `/ (root)`。網站使用相對路徑，不必修改設定，也不需要建置。

## 在自己的電腦預覽

ES modules 不能直接雙擊 `index.html` 開啟，需要一個本機伺服器：

```
node tools/serve.mjs 5490
```

再開啟 <http://localhost:5490>。沒有 Node.js 的話，也可以用 `python -m http.server 5490`。

## 離線與安裝

第一次開啟後，Service Worker 會把全部檔案存起來，之後沒有網路也能使用。Chrome、Edge 可從網址列安裝；iPhone、iPad 用 Safari 的「加入主畫面」。

修改檔案後請執行 `python -X utf8 tools/release.py`，它會更新離線快取版本、產生字型子集，並打包到 `dist/`。需要 Python 3 與 `fonttools`、`brotli`。

## 每年要更新的內容

活動資訊集中在 `js/content.js`，查核日期在 `js/main.js`：

- 活動日期、公休日、早晚場時間
- 繫留票價、購票方式、退費規定
- 停車清潔費、交通管制、接駁車班次
- 光雕音樂會的場次與地點
- 自由飛行價格、飛行傘場域規定

## 檔案架構

```
index.html              首頁
manifest.webmanifest    PWA 設定
sw.js                   離線快取
css/                    版面（core）與配色（theme）
js/content.js           旁白、鏡頭、儀表板、測驗
js/main.js              網站設定與資料來源
js/scenes/field.js      高台會場：天光、天氣、立球、光雕、人群
js/scenes/balloon.js    熱氣球模型與圖案
js/scenes/flight.js     飛行模擬與飛行儀表
js/scenes/land.js       真實地形、道路、樹木
js/scenes/lab.js        熱氣球研究室
js/scenes/map.js        縱谷沙盤
js/scenes/village.js    龍田村
js/scenes/tea.js        紅烏龍茶寮
js/scenes/aqua.js       二層坪水橋
js/core/                共用引擎：舞台、人物、道具、物理、圖表、導覽、語音
data/                   地形高度、衛星影像、道路與步道
fonts/  icons/          字型子集與圖示
vendor/                 第三方程式庫與授權
tools/                  本機伺服器、地形資料與打包工具
.github/workflows/      GitHub Pages 自動部署
```

## 技術

- [Three.js](https://threejs.org/)：3D 幾何模型、光源、陰影、鏡頭
- [Rapier](https://rapier.rs/)：吊籃載重的物理實驗
- [GSAP](https://gsap.com/)：鏡頭、立球、車輛與機具動畫
- [Tone.js](https://tonejs.github.io/)：配樂、環境音、燃燒器音效、光雕音樂
- Web Speech API：語音導覽

沒有採用 Babylon.js、CesiumJS 和 MapLibre GL JS。Babylon.js 與 Three.js 功能重複；另外兩套需要連線下載圖磚。這裡先把真實地形和衛星影像整理成小檔案，直接做成 3D 地景，離線也能用。

## 資料說明與限制

- 山形、道路和步道來自公開資料。會場配置、建築外觀、人物和對話是示意，不是測量圖。
- 熱氣球圖案都是原創設計，不是實際參展的球。
- 飛行模擬使用簡化的浮力與風場。風向、風速是設定值，不是當天氣象，也不能當成飛行訓練。
- 步道的高度差由地形資料推算，和現場測量會有差異。
- 完整來源連結請點網站左上角的「鹿野高台熱氣球」標題。

## 授權

程式碼以 MIT 授權釋出，見 [LICENSE](LICENSE)。第三方程式庫與字型的授權在 `vendor/licenses/`。字型是 Noto Sans TC（SIL OFL 1.1）。

- 地圖資料 © [OpenStreetMap](https://www.openstreetmap.org/copyright) 貢獻者，採 ODbL 授權
- 衛星影像：[Sentinel-2 cloudless](https://s2maps.eu)，EOX IT Services GmbH 製作，含修改過的 Copernicus Sentinel 2016 與 2017 年資料
- 地形高度：[Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)（Mapzen，整合 SRTM 等公開資料）
