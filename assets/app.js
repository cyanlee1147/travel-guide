/* 內容都在 data/ 資料夾。這支程式只負責把 JSON 畫成網頁。 */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const href = u => /^https?:\/\//.test(u || '') ? esc(u) : '#home';
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } }
};
const VIEWS = [['weather', '天氣穿搭'], ['eat', '好吃'], ['michelin', '米其林'], ['play', '好玩'], ['buy', '必買'], ['history', '歷史'], ['tips', '小知識'], ['plan', '行程'], ['prepare', '行前準備']];
const main = $('#main');
let C, cities, saved = {}, month, eatCat = '全部', place = '全部', area = '全部', spotId;
/* 沒有設定的欄位就用預設值，所以舊城市不用改 */
const tabName = (k, t) => C.labels?.[k] || t;
const la = () => C.lang === 'zh' ? 'lang="zh-Hans"' : `lang="${C.lang || 'vi'}"`;
const spot = () => { const a = C.weather.spots; return a ? a.find(x => x.id === spotId) || a[0] : { id: C.id, name: C.name, lat: C.lat, lon: C.lon, months: C.weather.months } };
const spotChips = () => C.weather.spots ? chips('spot', C.weather.spots.map(x => x.name), spot().name) : '';
const areaChips = arr => { const a = [...new Set(arr.map(o => o.area).filter(Boolean))]; return a.length > 1 ? chips('area', ['全部', ...a], a.includes(area) ? area : '全部') : '' };
const inArea = arr => { const f = arr.filter(o => o.area === area); return f.length ? f : area === '全部' || !arr.some(o => o.area) ? arr : [] };

const out = (u, t) => `<a href="${href(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const map = q => C.mapUrl ? href(C.mapUrl.replace('{q}', encodeURIComponent(q))) : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const head = (k, t, p) => `<header class="head"><div class="wrap">${scene(k)}<div><h1>${t}</h1><p>${esc(p)}</p></div></div></header>`;
const sec = (t, h, c = '') => `<section class="s ${c}"><div class="wrap">${t ? `<h2>${t}</h2>` : ''}${h}</div></section>`;
const chips = (id, arr, on) => `<div class="chips" data-chips="${id}">${arr.map(x => `<button type="button" aria-pressed="${x === on}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const heart = o => `<button class="save" type="button" data-save="${esc(o.id)}" aria-pressed="${!!saved[o.id]}" aria-label="收藏 ${esc(o.name)}"><svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7-10 13z"/></svg></button>`;
/* 照片：photo 用 photos 裡的授權照片，img 用自己放進 images/ 的檔案，art 用插畫 */
function pic(o, cls = 'wide', name = o.name || o.t) {
  if (o.img) return `<button type="button" class="pic ${cls}" data-src="${esc(o.img)}" data-t="${esc(name)}"><img src="${esc(o.img)}" alt="${esc(name)}" loading="lazy"></button>`;
  const p = C.photos?.[o.photo];
  if (p) return `<button type="button" class="pic ${cls}" data-pic="${esc(o.photo)}" data-t="${esc(name)}${o.sample ? '（示意照片）' : ''}" aria-label="放大照片：${esc(name)}"><img src="${href(p.url)}" alt="${esc(name)}${o.sample ? '，示意照片' : ''}" loading="lazy">${o.sample ? '<span>示意</span>' : ''}</button>`;
  return o.art && ART[o.art] ? `<div class="pic ${cls}">${art(o.art)}<span>插畫</span></div>` : '';
}
function item(o, small) {
  const m = typeof o.map === 'string' && o.map;
  const q = C.mapUrl ? o.map || o.name : m ? (o.local || m.includes(C.local) ? m : `${m} ${C.local}`) : o.map || o.where ? `${o.local} ${C.local}` : `${o.name} ${o.addr || ''} ${C.local}`;
  const rows = [['地區', o.area], ['地址', o.addr], ['哪買', o.where], ['時間', o.hours], ['費用', o.price], ['停留', o.time]].filter(r => r[1]);
  return `<li class="item">${pic(o, small ? 'small' : 'wide')}<div class="body"><h3>${esc(o.name)}${o.isNew ? `<span class="new">${esc(C.michelin.newLabel || '2026 新進榜')}</span>` : ''}</h3>
  <p class="vn">${esc(o.dish || o.local)}</p>${heart(o)}
  <dl class="meta full">${rows.map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
  ${o.warn ? `<p class="warn full">${esc(o.warn)}</p>` : ''}${o.desc ? `<p class="full">${esc(o.desc)}</p>` : ''}
  <a class="more" href="${map(q)}" target="_blank" rel="noopener">${o.where ? '在地圖找店' : o.photo && !o.sample ? '在地圖開啟' : '看地圖與店家照片'}</a></div></li>`;
}
const list = (a, small) => `<ul class="list${small ? ' rows' : ''}">${a.map(o => item(o, small)).join('')}</ul>`;
const cityMonth = () => +new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: C.tz }).format(new Date()) - 1;

/* ---------- 天氣 ---------- */
const sky = c => c === 0 ? '晴' : c <= 2 ? '多雲' : c === 3 ? '陰' : c <= 48 ? '有霧' : c <= 57 ? '毛毛雨' : c <= 67 ? '下雨' : c <= 77 ? '下雪' : c <= 82 ? '陣雨' : c <= 86 ? '陣雪' : '雷雨';
const aqiWord = a => a <= 50 ? '良好' : a <= 100 ? '普通' : a <= 150 ? '敏感族群不宜' : a <= 200 ? '不健康' : '很不健康';
function dress(hi, lo, rain) {
  const k = hi >= 30 ? ['tee', 'shorts', 'sandals'] : hi >= 25 ? ['tee', 'jacket', 'pants'] : hi >= 20 ? ['shirt', 'jacket', 'pants'] : hi >= 13 ? ['knit', 'coat', 'pants'] : ['puffer', 'knit', 'pants', 'scarf'];
  const t = hi >= 30 ? '天氣熱，穿透氣短袖，記得防曬補水。' : hi >= 25 ? '短袖就夠，早晚加件薄外套。' : hi >= 20 ? '薄長袖加外套，熱了再脫。' : hi >= 13 ? '天氣涼，毛衣外面加防風外套。' : '很冷，羽絨外套加毛衣和圍巾。';
  if (rain >= 50) k.push('umbrella'); else if (hi >= 30) k.push('hat');
  return `${wear(k)}<p>${t}${hi - lo >= 9 ? '日夜溫差大，晚上會涼。' : ''}${lo <= 0 ? '清晨低於零度，小心路面結冰。' : ''}${rain >= 50 ? `降雨機率 ${rain}%，帶傘。` : ''}</p>`;
}
const wx = {};
function getWeather() {
  const at = spot(), q = `latitude=${at.lat}&longitude=${at.lon}&timezone=${encodeURIComponent(C.tz)}`;
  const j = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json() });
  return wx[at.id] ||= Promise.all([
    j(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7`),
    j(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi`).catch(() => null)
  ]).catch(e => { delete wx[at.id]; throw e });
}
async function fillNow() {
  const box = $('#now'); if (!box) return;
  const at = spot().id;
  try {
    const [w, a] = await getWeather(), c = w.current, d = w.daily, r = Math.round, aqi = a?.current?.us_aqi;
    if (!box.isConnected || at !== spot().id) return;
    const dn = s => ['日', '一', '二', '三', '四', '五', '六'][new Date(s + 'T12:00:00').getDay()];
    box.innerHTML = `<div class="now"><div><p class="big">${r(c.temperature_2m)}°</p><p><b>${sky(c.weather_code)}</b>，體感 ${r(c.apparent_temperature)}°</p>
      <dl><div><dt>濕度</dt><dd>${r(c.relative_humidity_2m)}%</dd></div>${aqi != null ? `<div><dt>空品 AQI</dt><dd>${r(aqi)} ${aqiWord(aqi)}</dd></div>` : ''}</dl></div>
      <div class="advice"><h3>今天這樣穿</h3>${dress(d.temperature_2m_max[0], d.temperature_2m_min[0], d.precipitation_probability_max[0])}</div></div>
      <ol class="week">${d.time.map((t, i) => `<li>${i ? '週' + dn(t) : '今天'}<b>${r(d.temperature_2m_max[i])}°</b>${r(d.temperature_2m_min[i])}°<span class="muted"><br>${sky(d.weather_code[i])}<br>雨 ${r(d.precipitation_probability_max[i])}%</span></li>`).join('')}</ol>
      <p class="muted">天氣資料：${out('https://open-meteo.com/', 'Open-Meteo')}</p>`;
  } catch {
    if (box.isConnected) box.innerHTML = `<p>現在讀不到即時天氣。請確認網路後重新整理，或直接點下面的預報連結。</p>`;
  }
}
function monthCard() {
  const m = spot().months[month];
  return `<div class="month"><div><h3>${month + 1} 月</h3><p>白天 ${m.hi}°，夜晚 ${m.lo}°<br>雨量 ${m.rain} 毫米${m.days == null ? '' : `，${m.days} 個雨天`}</p></div><div>${wear(m.wear)}</div><p style="grid-column:1/-1"><b>穿搭：</b>${esc(m.tip)}<br><b>當季：</b>${esc(m.season)}</p></div>`;
}
function monthsChart() {
  const M = spot().months, top = Math.max(...M.map(m => m.hi)) + 4, bot = Math.min(...M.map(m => m.lo)) - 5, R = Math.max(...M.map(m => m.rain)), y = t => (top - t) / (top - bot) * 100;
  return `<div class="months" id="months">${M.map((m, i) => `<button type="button" data-m="${i}" aria-pressed="${i === month}" aria-label="${i + 1} 月，${m.lo} 到 ${m.hi} 度"><span class="t"><b style="top:calc(${y(m.hi)}% - 17px)">${Math.round(m.hi)}</b><i style="top:${y(m.hi)}%;height:${y(m.lo) - y(m.hi)}%"></i><b style="top:calc(${y(m.lo)}% + 5px)">${Math.round(m.lo)}</b></span><span class="r"><i style="height:${m.rain / R * 100}%"></i></span>${i + 1}</button>`).join('')}</div>
  <p class="key"><span><i class="h"></i>日夜均溫 °C</span><span><i></i>月雨量</span><span>點月份看穿搭</span></p><div id="mcard" aria-live="polite">${monthCard()}</div>`;
}

/* ---------- 各單元 ---------- */
const V = {
  home: () => `<div class="house"><div class="wrap"><div class="sign${C.name.length > 2 ? ' long' : ''}"><h1><span class="vn" ${la()}>${esc(C.local)}</span>${esc(C.name)}</h1><p>${esc(C.intro)}</p></div>
    <nav class="wins" aria-label="單元入口">${VIEWS.map(([k, t]) => `<a href="#${k}"><div class="win"><i></i>${scene(k)}<i></i></div><span>${esc(tabName(k, t))}</span></a>`).join('')}</nav></div>${street()}</div>
    ${C.highlights ? sec('先看幾張', `<div class="strip">${C.highlights.map(h => `<div>${pic(h)}<a href="#${esc(h.view)}">${esc(h.t)}</a></div>`).join('')}</div>`) : ''}
    ${sec(`${esc(C.name)}現在的天氣`, `${spotChips()}<div id="now"><p>正在讀取即時天氣</p></div><a class="more" href="#weather">看每月穿搭與更多預報</a>`)}
    ${sec(`${month + 1} 月去${esc(C.name)}`, `${C.weather.spots ? `<p class="lead">${esc(spot().name)}的平均氣候</p>` : ''}${monthCard()}`)}${others()}`,
  weather: () => head('weather', '天氣穿搭', C.weather.note) + sec('現在與未來七天', `${spotChips()}${spot().alt ? `<p class="muted">${esc(spot().name)}海拔約 ${spot().alt.toLocaleString()} 公尺</p>` : ''}<div id="now"><p>正在讀取即時天氣</p></div><div class="links">${C.weather.links.map(l => `<a href="${href(l.url.replaceAll('{lat}', spot().lat).replaceAll('{lon}', spot().lon))}" target="_blank" rel="noopener">${esc(l.name)}<small>${esc(l.desc)}</small></a>`).join('')}</div>`)
    + sec(`${C.weather.spots ? esc(spot().name) : ''}每月穿什麼`, `<p class="lead">${esc(C.weather.best)}</p>${monthsChart()}`),
  eat: () => head('eat', '好吃', C.food.note || '先認識菜名，再挑店。米其林名單另外整理在一頁。') + sec('來這裡一定要吃', `<div class="dishes">${C.food.dishes.map(d => `<div>${pic(d)}<h3>${esc(d.name)}${d.local === d.name ? '' : `<span class="vn" ${la()}>${esc(d.local)}</span>`}</h3><p>${esc(d.desc)}</p></div>`).join('')}</div>`)
    + sec('在地名店', areaChips(C.food.places) + (inArea(C.food.places).length ? list(inArea(C.food.places), true) : `<p>${esc(area)}沒有收錄餐廳，換個地區看看。</p>`) + `<a class="more" href="#michelin">接著看${esc(tabName('michelin', '米其林'))}名單</a>`),
  michelin: () => {
    const M = C.michelin, bib = M.bib || [], cats = ['全部', ...new Set(bib.map(b => b.cat))], tiers = [...new Set(M.stars.map(o => o.tier))];
    return head('michelin', esc(tabName('michelin', '米其林')), M.summary)
      + tiers.map((t, i) => sec(esc(t || M.title || '一星餐廳'), `${i ? '' : `<p class="lead">${esc(M.edition)}。${esc(M.tag || '星級餐廳座位少，確定日期就先訂位。')}</p>`}<ul class="stars">${M.stars.filter(o => o.tier === t).map(o => item(o)).join('')}</ul>${M.green && i === tiers.length - 1 ? `<p style="margin-top:16px"><b>${esc(M.green.name)}</b>　${esc(M.green.desc)}</p>` : ''}`, 'red')).join('')
      + (M.facts ? sec('怎麼吃比較順', `<div class="facts">${M.facts.map(f => `<div><h3>${esc(f.t)}</h3><p>${esc(f.d)}</p></div>`).join('')}</div>`) : '')
      + (bib.length ? sec(`必比登推介 ${bib.length} 家`, chips('bib', cats, eatCat) + list(bib.filter(b => eatCat === '全部' || b.cat === eatCat), true)) : '')
      + sec('', `<p>${out(M.url, M.linkText || '到米其林官網看完整評語')}</p>`);
  },
  play: () => {
    const S = C.sights, A = [['室內', S.indoor], ['室外', S.outdoor]];
    return head('play', '好玩', S.note) + sec('', chips('place', ['全部', '室內', '室外'], place) + areaChips([...S.indoor, ...S.outdoor]) + A.map(a => [a[0], inArea(a[1])]).filter(a => a[1].length && (place === '全部' || a[0] === place)).map(a => `<h2 style="margin-top:18px">${a[0]}景點 ${a[1].length} 個</h2>${list(a[1])}`).join('') || '<p>這個地區沒有符合的景點，改選「全部」看看。</p>')
      + sec('出城走走', `<div class="facts">${S.trips.map(t => `<div>${pic(t)}<h3>${esc(t.name)} <span class="vn" ${la()}>${esc(t.local)}</span></h3><p class="muted">${esc(t.far)}</p><p>${esc(t.desc)}</p></div>`).join('')}</div>`);
  },
  buy: () => {
    const B = C.shopping;
    return head('buy', '必買', B.note) + B.groups.map(g => sec(esc(g.group), list(g.items))).join('')
      + sec('帶回台灣前先看', `<div class="facts">${B.rules.map(r => `<div><h3>${esc(r.t)}</h3><p>${esc(r.d)}</p></div>`).join('')}</div>`);
  },
  credits: () => `<header class="head"><div class="wrap"><div><h1>照片來源</h1><p>照片都來自維基共享資源，依各自的創用 CC 授權使用，顯示時可能裁切。</p></div></div></header>` + sec('', `<ul class="cred">${Object.values(C.photos).map(p => `<li>${out(p.page, decodeURIComponent(p.page.split('File:')[1] || '').replace(/_/g, ' '))}<br>${esc(p.by)}，${out(p.licUrl, p.lic)}</li>`).join('')}</ul>`),
  history: () => head('history', '歷史', C.history.intro) + sec('', `<ol class="line">${C.history.events.map(e => `<li><span class="y">${esc(e.y)}</span><div>${pic(e, 'side')}<h3>${esc(e.t)}</h3><p>${esc(e.d)}</p>${e.see ? `<p class="muted">現場看：${esc(e.see)}</p>` : ''}</div></li>`).join('')}</ol>`),
  tips: () => head('tips', '小知識', '看完再出門，會逛得更有趣，也少踩幾個坑。') + C.tips.map(g => sec(esc(g.group), `<div class="facts">${g.items.map(i => `<div><h3>${esc(i.t)}</h3><p>${esc(i.d)}</p></div>`).join('')}</div>`)).join(''),
  plan: () => {
    const P = C.plan, ns = Object.keys(P.options).map(Number), O = P.options[planN], R = arrange(O.days), nights = {};
    R.days.slice(0, -1).forEach(d => nights[d.stay] = (nights[d.stay] || 0) + 1);
    return head('plan', '行程', P.note) + sec('你要去幾天？', `<div class="ndays" id="ndays">${ns.map(n => `<button type="button" data-n="${n}" aria-pressed="${n === planN}">${n}<small> 天</small></button>`).join('')}</div>
      <label class="date" for="startd">出發日（選填，會避開休館日）<input type="date" id="startd" value="${esc(startD)}"></label>`)
      + sec(`${planN} 天：${esc(O.t)}`, `<div class="stay" aria-label="住宿分配">${Object.entries(nights).map(([k, v]) => `<span style="flex:${v}"><b>${esc(k)}</b>${v} 晚</span>`).join('')}</div>
      ${R.moved ? '<p class="lead">已依休館日調整幾天的順序。</p>' : ''}
      <p><button type="button" class="open" id="openall">全部展開</button></p>
      <div class="plan">${R.days.map((d, i) => `<details ${planN <= 5 || i === 0 ? 'open' : ''}><summary><b>第 ${i + 1} 天</b><span>${esc(d.title)}<small>${dayDate(i)}${i < planN - 1 ? `住${esc(d.stay)}` : '回家'}</small></span></summary>${shut(d, i) ? `<p class="warn">${esc(d.closedAlt || `這天${d.closedWhat}休館，請和其他天對調。`)}</p>` : ''}<ol>${d.stops.map(s => `<li><span>${esc(s.w)}</span><div><b>${esc(s.t)}</b><br>${esc(s.d)}</div></li>`).join('')}</ol></details>`).join('')}</div>`)
      + sec('排行程小提醒', `<ul class="notes">${P.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`);
  },
  prepare: () => {
    const P = C.prepare, X = C.currency, ck = store.get('pack-' + C.id, {});
    return head('prepare', '行前準備', P.intro || '簽證、交通、換匯、打包、會話和緊急電話。') + sec('入境文件', `<div class="facts">${P.entry.map(e => `<div><h3>${esc(e.t)}</h3><p>${esc(e.d)}</p><p>${out(e.url, e.link)}</p></div>`).join('')}</div>`)
      + sec('交通', `<div class="two">${P.transport.map(t => `<div><h3>${esc(t.t)}</h3><table>${t.rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table></div>`).join('')}</div><p style="margin-top:14px">${esc(P.transportNote)}</p>`)
      + sec('匯率換算', `<div class="fx"><label for="fxl">${esc(X.name)} ${esc(X.code)}<input id="fxl" inputmode="numeric" value="${X.amounts[2].toLocaleString()}"></label><label for="fxt">台幣 TWD<input id="fxt" inputmode="numeric"></label></div><div class="chips" id="fxq" style="margin-top:12px">${X.amounts.map(a => `<button type="button" data-a="${a}">${X.scale === 1 ? a : a / 10000 + ' 萬'}${X.scale === 1 ? ' ' : ''}${esc(X.unit)}</button>`).join('')}</div><p class="muted" id="fxn"></p>`)
      + sec('打包清單', `<p class="muted">勾選會記在這台裝置。</p><div class="pack">${P.packing.map((p, i) => `<label for="pk${i}"><input type="checkbox" id="pk${i}" data-pack="${esc(p)}" ${ck[p] ? 'checked' : ''}><span>${esc(p)}</span></label>`).join('')}</div>`)
      + (P.words ? sec(esc(P.phraseTitle), `<p class="muted">${esc(P.phraseNote)}</p><table>${P.words.map(w => `<tr><th scope="row" style="width:9em">${esc(w[0])}</th><td>${esc(w[1])}</td></tr>`).join('')}</table>`)
        : sec('救急會話', `<p class="muted">${esc(P.phraseNote || '中文諧音只供參考，按播放聽發音。手機沒有越南語音時，直接把字給店家看。')}</p><table class="say">${P.phrases.map(p => `<tr><td>${esc(p[0])}</td><td><span class="vn" ${la()}>${esc(p[1])}</span><span class="muted">${esc(p[2])}</span></td><td><button type="button" data-say="${esc(p[1])}" aria-label="播放 ${esc(p[0])}">播放</button></td></tr>`).join('')}</table>`))
      + sec('緊急電話', `<div class="sos">${P.emergency.map(e => `<div>${esc(e.t)}<a href="tel:${esc(e.n)}">${esc(e.show || e.n)}</a>${e.d ? `<span class="muted">${esc(e.d)}</span>` : ''}</div>`).join('')}</div>`)
      + sec('基本資訊', `<table>${P.facts.map(f => `<tr><th scope="row" style="width:6em">${esc(f[0])}</th><td>${esc(f[1])}</td></tr>`).join('')}</table>`);
  },
  saved: () => {
    const all = [...C.food.places, ...C.michelin.stars, ...(C.michelin.bib || []), ...C.sights.indoor, ...C.sights.outdoor, ...(C.shopping?.groups.flatMap(g => g.items) || [])].filter(o => saved[o.id]);
    return `<header class="head"><div class="wrap"><div><h1>我的收藏</h1><p>記在這台裝置，換手機或清除瀏覽資料就會消失。</p></div></div></header>` + sec('', all.length ? list(all, true) : '<p>還沒有收藏。在餐廳或景點旁按愛心，就會出現在這裡。</p><p><a class="more" href="#play">去挑景點</a></p>');
  }
};

/* ---------- 行程 ---------- */
let planN = 5, startD = '';
const dateOf = i => { const [y, m, d] = startD.split('-').map(Number); return new Date(y, m - 1, d + i) };
const shut = (d, i) => !!startD && !!d.closed?.includes(dateOf(i).getDay());
const dayDate = i => { if (!startD) return ''; const t = dateOf(i); return `${t.getMonth() + 1}/${t.getDate()}（${'日一二三四五六'[t.getDay()]}）` };
function arrange(ids) {
  const days = ids.map(k => C.plan.library[k]); let moved = false;
  for (let i = 0; i < days.length; i++) if (shut(days[i], i))
    for (const j of [...days.keys()].reverse()) if (j !== i && days[j].city && days[i].city && !shut(days[i], j) && !shut(days[j], i)) { [days[i], days[j]] = [days[j], days[i]]; moved = true; break }
  return { days, moved };
}

/* ---------- 匯率：頁面上每個外幣金額後面自動補台幣 ---------- */
let rate, live = false;
const nt = v => { const x = v * (C.currency.scale || 1e4) / rate, s = x < 100 ? 1 : x < 1000 ? 5 : x < 10000 ? 10 : 100; return (Math.round(x / s) * s).toLocaleString() };
const twd = e => { const { a, b } = e.dataset; e.textContent = `（約 NT$${nt(+a)}${b ? '–' + nt(+b) : ''}）` };
function addTwd() {
  const X = C.currency, one = X.scale === 1; if (X.code === 'TWD' || !X.unit) return;
  const u = one ? X.unit : '萬' + X.unit, num = '(\\d[\\d,.]*)';
  const re = new RegExp(`${num}${one ? '' : '(?:\\s*萬)?'}(?:\\s*[–到]\\s*${num})?\\s*${u}`, 'g');
  const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), nodes = [];
  while (w.nextNode()) if (w.currentNode.data.includes(u)) nodes.push(w.currentNode);
  for (const n of nodes) {
    const f = document.createDocumentFragment(); let p = 0;
    for (const m of n.data.matchAll(re)) {
      const e = document.createElement('span'); e.className = 'twd'; e.dataset.a = m[1].replace(/,/g, ''); if (m[2]) e.dataset.b = m[2].replace(/,/g, ''); twd(e);
      f.append(n.data.slice(p, p = m.index + m[0].length), e);
    }
    f.append(n.data.slice(p)); n.replaceWith(f);
  }
}
function rateNote() {
  const X = C.currency, t = rate < 20 ? `1 ${esc(X.name)}約 ${(1 / rate).toFixed(2)} 台幣` : `1 台幣約 ${Math.round(rate)} ${esc(X.code)}`;
  return live ? `台幣依今日匯率換算，${t}，換現鈔會再貴一些。${out('https://www.exchangerate-api.com', 'Rates By Exchange Rate API')}` : `台幣是概略換算，${t}，換匯以銀行牌價為準。`;
}
function showRate() { $('#fxfoot').innerHTML = rateNote(); const n = $('#fxn'); if (n) n.innerHTML = rateNote(); document.querySelectorAll('.twd').forEach(twd); const L = $('#fxl'); if (L) L.oninput() }
async function loadRate() {
  try { const r = (await (await fetch('https://open.er-api.com/v6/latest/TWD')).json()).rates[C.currency.code]; if (r) { rate = r; live = true; showRate() } } catch { }
}
function fx() {
  const L = $('#fxl'), T = $('#fxt'); if (!L) return;
  const num = e => +e.value.replace(/[^\d.]/g, '') || 0;
  L.oninput = () => T.value = Math.round(num(L) / rate).toLocaleString();
  T.oninput = () => L.value = Math.round(num(T) * rate).toLocaleString();
  $('#fxq').onclick = e => { const b = e.target.closest('[data-a]'); if (b) { L.value = (+b.dataset.a).toLocaleString(); L.oninput() } };
  L.oninput(); $('#fxn').innerHTML = rateNote();
}

/* ---------- 路由與互動 ---------- */
const cur = () => { const h = location.hash.slice(1); return V[h] ? h : 'home' };
function draw(top) {
  const v = cur(); main.innerHTML = V[v]();
  const tabs = $('#tabs'); tabs.hidden = v === 'home';
  tabs.innerHTML = VIEWS.map(([k, t]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${esc(tabName(k, t))}</a>`).join('');
  const on = tabs.querySelector('[aria-current]'); if (on) tabs.scrollLeft = on.offsetLeft - 60;
  $('#savedcount').textContent = Object.keys(saved).length;
  if (top) scrollTo(0, 0);
  addTwd(); fillNow(); fx();
}
addEventListener('hashchange', () => { if (location.hash === '#main') return; if (!C) return location.hash.length > 1 && V[location.hash.slice(1)] && location.reload(); month = cityMonth(); draw(true) });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!e.target.closest('#cities')) $('#cities').open = false;
  if (b?.dataset.land) { land = b.dataset.land; world(); [...document.querySelectorAll('[data-land]')].find(x => x.dataset.land === land)?.focus({ preventScroll: true }); return }
  if (!b) return; const d = b.dataset;
  if (d.n) { planN = +d.n; store.set('plan-' + C.id, planN); const y = scrollY; draw(); scrollTo(0, y); $(`[data-n="${planN}"]`).focus({ preventScroll: true }) }
  else if (b.id === 'openall') { const a = [...document.querySelectorAll('.plan details')], o = a.some(x => !x.open); a.forEach(x => x.open = o); b.textContent = o ? '全部收合' : '全部展開' }
  else if (d.save) {
    saved[d.save] ? delete saved[d.save] : saved[d.save] = 1; store.set('saved-' + C.id, saved);
    b.setAttribute('aria-pressed', !!saved[d.save]); $('#savedcount').textContent = Object.keys(saved).length;
    if (cur() === 'saved') draw();
  } else if (d.m) { month = +d.m; $('#mcard').innerHTML = monthCard(); document.querySelectorAll('#months button').forEach((x, i) => x.setAttribute('aria-pressed', i === month)) }
  else if (d.say) { const s = window.speechSynthesis; if (s) { s.cancel(); const u = new SpeechSynthesisUtterance(d.say); u.lang = C.speech || 'vi-VN'; u.rate = .8; const vo = s.getVoices().find(x => x.lang.startsWith(u.lang.split('-')[0])); if (vo) u.voice = vo; s.speak(u) } }
  else if (b.parentNode.dataset.chips) {
    const y = scrollY, g = b.parentNode.dataset.chips;
    if (g === 'bib') eatCat = d.v; else if (g === 'area') area = d.v; else if (g === 'spot') { spotId = C.weather.spots.find(x => x.name === d.v).id; store.set('spot-' + C.id, spotId) } else place = d.v;
    draw(); scrollTo(0, y); [...document.querySelectorAll(`[data-chips="${g}"] button`)].find(x => x.dataset.v === d.v)?.focus({ preventScroll: true });
  }
});
/* 照片讀不到時換成說明，點照片放大 */
document.addEventListener('error', e => { const f = e.target.closest?.('.pic'); if (e.target.tagName !== 'IMG' || !f) return; if (e.target.dataset.small) { e.target.src = e.target.dataset.small; delete e.target.dataset.small } else { f.classList.add('off'); f.innerHTML = '<em>照片讀不到</em>' } }, true);
const box = document.createElement('dialog'); box.className = 'zoom'; document.body.append(box);
document.addEventListener('click', e => {
  if (e.target === box || e.target.closest('[data-close]')) return box.close();
  const b = e.target.closest('button.pic:not(.off)'); if (!b) return;
  const p = C.photos?.[b.dataset.pic];
  box.innerHTML = `<div class="pic"><img src="${p ? href(p.big || p.url) : esc(b.dataset.src)}" ${p?.big ? `data-small="${href(p.url)}"` : ''} alt="${esc(b.dataset.t)}"></div><p><b>${esc(b.dataset.t)}</b>${p ? `<br>照片：${out(p.page, p.by)}，${out(p.licUrl, p.lic)}` : ''}</p><button type="button" data-close>關閉</button>`;
  box.showModal();
});
document.addEventListener('change', e => { if (e.target.id === 'startd') { startD = e.target.value; store.set('start-' + C.id, startD); const y = scrollY; draw(); scrollTo(0, y); return } const p = e.target.dataset?.pack; if (p) { const k = 'pack-' + C.id, o = store.get(k, {}); o[p] = e.target.checked; store.set(k, o) } });

/* 選國家的首頁：一個國家一棟房子，一扇窗是一個城市 */
let land = '全部';
function world() {
  const L = cities.countries.filter(c => c.cities.some(x => x.ready)), n = L.flatMap(c => c.cities.filter(x => x.ready)).length;
  if (!L.some(c => c.name === land)) land = '全部';
  main.innerHTML = `<div class="wrap world"><h1>你想去哪裡？</h1><p>${L.length} 個國家和地區、${n} 個城市。先選國家，再推開一扇窗。</p>
    <div class="chips lands">${['全部', ...L.map(c => c.name)].map(v => { const i = cities.countries.findIndex(c => c.name === v); return `<button type="button" class="${i < 0 ? '' : 'c' + i % 8}" data-land="${esc(v)}" aria-pressed="${v === land}">${esc(v)}</button>` }).join('')}</div>
    ${L.filter(c => land === '全部' || c.name === land).map(c => `<section class="land c${cities.countries.indexOf(c) % 8}"><h2>${esc(c.name)}</h2><div class="wins">${c.cities.filter(x => x.ready).map(x => `<a href="?city=${esc(x.id)}#home" style="--shutter:${esc(x.shutter)}"><div class="win"><i></i><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(CITY_SCENE[x.id] || {}).play || SCENE.play}</svg><i></i></div><span>${esc(x.name)}<small>${esc(x.desc || '')}</small></span></a>`).join('')}</div></section>`).join('')}</div>`;
}
/* 首頁最下方：其他城市 */
function others() {
  const a = cities.countries.flatMap(c => c.cities.filter(x => x.ready && x.id !== C.id).map(x => ({ ...x, country: c.name })));
  return a.length ? sec('換個地方', `<div class="links">${a.map(x => `<a href="?city=${esc(x.id)}#home">${esc(x.name)}<small>${esc(x.country)}${x.desc ? '，' + esc(x.desc) : ''}</small></a>`).join('')}</div><a class="more" href="?">回到選國家</a>`) : '';
}
const json = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u); return r.json() });
(async () => {
  try {
    cities = await json('data/cities.json');
    const all = cities.countries.flatMap(c => c.cities), want = new URLSearchParams(location.search).get('city');
    $('#citylist').innerHTML = cities.countries.map((c, i) => `<h3 class="c${i % 8}">${esc(c.name)}</h3>` + c.cities.map(x => x.ready ? `<a href="?city=${esc(x.id)}#home">${esc(x.name)}<small class="vn">${esc(x.local)}</small></a>` : `<span>${esc(x.name)}<small>準備中</small></span>`).join('')).join('') + '<a class="all" href="?">看所有國家</a>';
    if (!all.some(c => c.id === want && c.ready) && ['', '#', '#home', '#main'].includes(location.hash)) { $('#cityname').textContent = '選城市'; $('.savedlink').hidden = true; $('#tabs').hidden = true; $('#foot').innerHTML = '<p>選好城市後，天氣、美食、景點、行程和行前準備都在裡面。</p>'; return world() }
    const id = (all.find(c => c.id === want && c.ready) || all.find(c => c.id === cities.default)).id;
    C = await json(`data/${id}.json`);
    saved = store.get('saved-' + id, {}); month = cityMonth(); rate = C.currency.fallbackPerTWD;
    planN = store.get('plan-' + id, 0); if (!C.plan.options[planN]) planN = C.plan.default; startD = store.get('start-' + id, ''); spotId = store.get('spot-' + id, ''); dressUp(C.art);
    for (const k in C.theme) document.documentElement.style.setProperty('--' + k, C.theme[k]);
    document.title = `${C.name}｜推窗旅行`; $('#cityname').textContent = C.name;
    $('#foot').innerHTML = `<p>資料查證日 ${esc(C.checked)}。票價、時間與規定會變，出發前請再確認一次。<a href="#credits">照片來源與授權</a></p><p id="fxfoot"></p><ul>${C.sources.map(s => `<li>${out(s[1], s[0])}</li>`).join('')}</ul>`;
    draw(); showRate(); loadRate();
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="wrap loading"><h1>讀不到城市資料</h1><p>${location.protocol === 'file:' ? '直接點開檔案時，瀏覽器不允許讀取 data 資料夾。請上傳到 GitHub Pages，或在這個資料夾執行 python3 -m http.server 再開 http://localhost:8000。' : '請檢查 data 資料夾是否已上傳，以及 JSON 格式是否正確。'}</p></div>`;
  }
})();
}
