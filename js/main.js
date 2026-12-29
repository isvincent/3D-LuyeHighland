import { boot } from './core/boot.js';
import { stations, quiz } from './content.js';
import { field } from './scenes/field.js';
import { lab } from './scenes/lab.js';
import { map } from './scenes/map.js';
import { village } from './scenes/village.js';
import { tea } from './scenes/tea.js';
import { aqua } from './scenes/aqua.js';
const B = 'https://balloontaiwan.taitung.gov.tw';
const site = {
  key: 'luye3d_', title: '鹿野高台熱氣球', mark: '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M13 1.500c5.600 0 9 3.900 9 8.500 0 4-3.500 7-6 9.500h-6C7.500 17 4 14 4 10c0-4.600 3.400-8.500 9-8.500z" fill="#ff7a1a"/><path d="M13 1.500c2.600 0 3.900 3.900 3.900 8.500 0 4-1.500 7-2.500 9.500h-2.800C10.600 17 9.100 14 9.100 10c0-4.600 1.300-8.500 3.900-8.500z" fill="#fff0c4"/><path d="M10.300 21.300h5.400v3.200h-5.400z" fill="#17332b"/></svg>',
  introTitle: '鹿野高台<br>熱氣球 3D 導覽', introText: '天亮前，熱氣球在台東的草原上一顆一顆站起來。看懂它怎麼飛、親手飛到龍田，再把票價、交通和必拍角度一次弄清楚。', introNote: `${stations.length} 站、${stations.reduce((a, s) => a + s.steps.length, 0)} 段臺灣語音導覽。資料查核至 2026 年 12 月 29 日。`, introZone: 'gaotai', introCam: [[108, 13, -66], [-28, 19, 43]], introCamM: [[34, 8, -26], [-44, 15, 44]],
  chords: [['D3', 'A3', 'F#4', 'E4'], ['G2', 'D3', 'B3', 'A4'], ['B2', 'F#3', 'D4', 'E4'], ['A2', 'E3', 'C#4', 'E4']], quiz,
  about: '<p>這個網站用可互動的 3D 場景，介紹台東鹿野高台的熱氣球、搭乘與入園規定、交通、必拍角度，以及龍田、紅烏龍和二層坪水橋等周邊景點。它是獨立製作的教育導覽，不是官方網站。</p><p>山形、道路、步道和河道來自公開的地形、衛星影像和開放街圖。熱氣球圖案都是原創設計，不是實際參展的球。會場配置、建築外觀、人物和對話是示意。飛行模擬使用簡化的浮力與風場，不能當成飛行訓練。</p><p>資料查核日為 <b>2026 年 12 月 29 日</b>。場次、票價、停車和接駁都是 2026 年的規定。2027 年的安排還沒公布，出發前請以<a href="https://balloontaiwan.taitung.gov.tw" target="_blank" rel="noopener">官方網站</a>為準。</p><p>地圖資料 © OpenStreetMap 貢獻者。衛星影像：Sentinel-2 cloudless（https://s2maps.eu），EOX IT Services GmbH 製作，含修改過的 Copernicus Sentinel 2016 與 2017 年資料。</p>',
  sources: [['臺灣國際熱氣球嘉年華官方網站', B], ['官方網站：搭乘須知', B + '/about/tips'], ['官方網站：飛行原理', B + '/about/flying-theory'], ['官方網站：活動亮點', B + '/about/event-highlight'], ['官方網站：熱氣球故事', B + '/about/story'], ['官方網站：常見問題', B + '/faq'], ['臺東觀光旅遊網：2026 活動資訊', 'https://tour.taitung.gov.tw/zh-tw/event-calendar/details/6269'], ['臺東觀光旅遊網：景點介紹', 'https://tour.taitung.gov.tw/zh-tw/attraction/details/1281'], ['花東縱谷國家風景區：鹿野高台', 'https://www.erv-nsa.gov.tw/zh-tw/attractions/detail/3'], ['台灣好行縱谷鹿野線', 'https://www.ttdiway.com'], ['鹿野旅遊資訊：鹿野高台', 'https://luye.taitungminsu.com.tw/spot-gaotai.php'], ['鹿野旅遊資訊：龍田單車', 'https://luye.taitungminsu.com.tw/spot-longtian-bike.php'], ['鹿野旅遊資訊：2026 飛行傘場域規定', 'https://luye.taitungminsu.com.tw/news/luye-paragliding-site-rules-2026'], ['聯合新聞網：2026 熱氣球嘉年華報導', 'https://travel.udn.com/travel/story/7210/9629218'], ['ETtoday 旅遊雲報導', 'https://travel.ettoday.net/article/3192465.htm'], ['龍高步道啟用報導', 'https://168com.org/news_detail/luye-longgao-trail-opening-326'], ['Spectral Codex：二層坪水橋', 'https://spectralcodex.com/luye-ercengping-aqueduct/'], ['OpenStreetMap', 'https://www.openstreetmap.org/copyright'], ['Sentinel-2 cloudless（EOX）', 'https://s2maps.eu'], ['AWS Terrain Tiles', 'https://registry.opendata.aws/terrain-tiles/']],
};
boot({ site, stations, hook: '__luye', zones: { gaotai: field, lab, map, village, tea, aqua } });
