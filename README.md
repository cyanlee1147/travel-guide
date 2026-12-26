# 推窗旅行

城市旅遊指南網站，目前收錄河內、雲南、成都、馬尼拉。純 HTML、CSS、JavaScript，不需要安裝或編譯，也不需要 API key。

## 上架到 GitHub Pages

1. 在 GitHub 建立新的 repository，例如 `travel-guide`，選 Public。
2. 按 **uploading an existing file**，把這個資料夾**裡面**的所有檔案和資料夾拖進去，按 **Commit changes**。`index.html` 必須在最外層。
3. 到 **Settings**，左側選 **Pages**，Source 選 **Deploy from a branch**，Branch 選 `main` 和 `/ (root)`，按 **Save**。
4. 等一到兩分鐘，網址會是 `https://你的帳號.github.io/travel-guide/`。

`.nojekyll` 是隱藏檔，沒傳到也能正常運作。

## 本機預覽

直接點開 `index.html` 會讀不到資料，請在資料夾內執行：

    python3 -m http.server

再開啟 http://localhost:8000

## 檔案結構

    index.html          網頁外殼
    assets/style.css    版面與配色
    assets/app.js       畫面與互動
    assets/art.js       插圖與穿搭圖示
    data/cities.json    城市清單
    data/hanoi.json     河內的所有內容
    data/yunnan.json    雲南的所有內容
    data/chengdu.json   成都的所有內容
    data/manila.json    馬尼拉的所有內容
    images/             自己的照片（選用）

## 改內容

只要改 `data/` 裡該城市的檔案，在 GitHub 網頁上按鉛筆圖示就能編輯。更新後記得改 `checked` 日期。

### 照片

- 現有照片來自維基共享資源，直接連到原站，沒有存在這個資料夾。每張的網址、作者和授權都在 各城市檔案最下方的 `photos`，網站的「照片來源與授權」頁會自動列出。創用 CC 授權要求標示作者，請保留這一頁。
- 換成自己拍的：把圖檔放進 `images/`，在餐廳、景點或伴手禮加一行 `"img": "images/檔名.jpg"`，會優先顯示。
- `"sample": true` 代表示意照片，畫面會標「示意」。換成店家實拍後記得拿掉。
- 沒有合適授權照片的品項用 `"art"` 指定插畫，圖在 `assets/art.js` 的 `ART`。

### 行程

`plan.library` 是一天一塊的行程，`plan.options` 用這些代號排出 3 到 18 天。`closed` 是休館的星期（0 是週日），使用者填出發日時會自動和其他 `"city": true` 的日子對調。

### 台幣

只要內容寫成「5 萬盾」或「3–5 萬盾」，網站就會自動在後面補台幣，不用自己填。匯率每天更新，讀不到時用 `currency.fallbackPerTWD`。`currency.scale` 設 1 時，改成抓「50 元」這種寫法（雲南、成都、馬尼拉用這個）。

## 新增城市

1. 複製最像的城市檔案，例如峴港就複製 `data/hanoi.json`，改名成 `data/danang.json`。
2. 改掉 `id`、`name`、`local`、`lat`、`lon`、`tz`、`theme`（牆、百葉窗、強調色）與所有內容。每個 `id` 在同一個城市裡不能重複。
3. 在 `data/cities.json` 把峴港的 `ready` 改成 `true`。
4. 網址是 `?city=danang`，右上角選單會自動出現。

其他國家在 `cities.json` 的 `countries` 加一組即可，記得同時改 `currency`、簽證、緊急電話。匯率會依 `currency.code` 自動換算。穿搭圖示可用：`tee` `shirt` `knit` `jacket` `coat` `shorts` `pants` `sandals` `sneakers` `umbrella` `hat` `scarf`。

穿搭圖示另外有 `puffer`（羽絨外套）。

選用欄位（不寫就用預設值）：

    weather.spots       一個地方有多個天氣地點，例如雲南的昆明、大理、麗江
    area                寫在景點或餐廳上，會自動出現地區篩選
    mapUrl              換地圖服務，{q} 會換成店名（中國用高德地圖）
    labels.michelin     改「米其林」這個單元的名稱（雲南叫黑珍珠）
    michelin.stars[].tier  分三星、二星、一星
    prepare.words       用詞對照表，取代會話
    lang                設 zh 就不顯示越南語播放按鈕
    art                 使用 `assets/art.js` 裡 `CITY_SCENE`、`CITY_STREET` 的專屬插圖
    closedAlt           某天休館又排不開時，顯示的替代安排

## 即時資料來源

- 天氣與空氣品質：[Open-Meteo](https://open-meteo.com/)，免費方案限非商業用途。
- 照片：[維基共享資源](https://commons.wikimedia.org/)，各張授權見網站內的照片來源頁。
- 匯率：[ExchangeRate-API](https://www.exchangerate-api.com/) 開放端點，需保留頁面上的來源連結。
