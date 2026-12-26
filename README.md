# 推窗旅行

城市旅遊指南網站，目前收錄河內、峴港、胡志明市、雲南、成都、香港、馬尼拉、宿霧、檳城、曼谷、清邁、大阪、沖繩、首爾、釜山。純 HTML、CSS、JavaScript，不需要安裝或編譯，也不需要 API key。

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
    data/danang.json、hochiminh.json、penang.json  其他城市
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

只要內容寫成「5 萬盾」或「3–5 萬盾」，網站就會自動在後面補台幣，不用自己填。匯率每天更新，讀不到時用 `currency.fallbackPerTWD`。`currency.scale` 設 1 時，改成抓「50 元」這種寫法（雲南、成都、香港、馬尼拉、宿霧用這個）。

## 新增城市

1. 複製最像的城市檔案，例如新增清邁就複製 `data/tokyo.json`（或任何一個城市），改名成 `data/chiangmai.json`。
2. 改掉 `id`、`name`、`local`、`lat`、`lon`、`tz`、`theme`（牆、百葉窗、強調色）與所有內容。每個 `id` 在同一個城市裡不能重複。
3. 在 `data/cities.json` 加一筆，`ready` 設 `true`，`shutter` 是首頁窗戶的顏色，`desc` 是首頁的小字。國家照順序自動配色。
4. 網址是 `?city=chiangmai`。不帶城市的網址會開選國家的首頁。

其他國家在 `cities.json` 的 `countries` 加一組即可，記得同時改 `currency`、簽證、緊急電話。匯率會依 `currency.code` 自動換算。穿搭圖示可用：`tee` `shirt` `knit` `jacket` `coat` `shorts` `pants` `sandals` `sneakers` `umbrella` `hat` `scarf`。
