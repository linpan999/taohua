// 返现计算与 offer 文字解析。只认识:卡片型号、公开规则、手动录入的优惠。
(function (g) {
  const CATS = ["餐饮", "超市", "网购", "加油", "药店", "打车", "公共交通", "流媒体", "娱乐", "家装", "百货", "批发会员店", "旅行", "发卡行平台订旅行", "水电网", "其他"];
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100, sum = (a, f) => a.reduce((s, x) => s + f(x), 0), pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), dt = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }, days = (a, b) => Math.round((dt(b) - dt(a)) / 864e5), endM = ym => { const [y, m] = ym.split("-").map(Number); return iso(new Date(y, m, 0)); };
  const num = v => { if (v == null || v === "") return null; if (typeof v === "number") return isFinite(v) ? v : null; const n = parseFloat(String(v).replace(/[,$¥\s%]/g, "")); return isFinite(n) ? n : null; };
  const usd = n => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), m0 = n => Number.isInteger(n) ? "$" + n.toLocaleString("en-US") : usd(n);
  const key = s => (s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, ""), words = s => (s || "").split(/[,,、;;\n]/).map(key).filter(Boolean);
  const near = (a, b) => { // 长店名允许拼错一两个字母
    const n = Math.max(a.length, b.length), max = n >= 10 ? 2 : n >= 7 ? 1 : 0; if (!max || Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > max) return false; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length] <= max; };
  const hit = (list, m) => { const k = key(m); return !!k && words(alias(list || "")).some(w => k.includes(w) || (k.length > 3 && k.length >= w.length * .75 && w.startsWith(k)) || near(k, w)); };
  const GEN = [[/^(?:gas|pump|fuel|gasoline|gas\s*(?:station|pump)|加油站?|油站|汽油|油费)$/i, "加油"], [/^(?:grocer(?:y|ies)|supermarket|超市|买菜)$/i, "超市"], [/^(?:dining|restaurants?|food|coffee|lunch|dinner|吃饭|餐厅|餐馆|餐饮|外卖|咖啡)$/i, "餐饮"], [/^(?:pharmacy|drug\s*store|药店|买药)$/i, "药店"]];
  const generic = m => { const t = (m || "").trim(); for (const [re, c] of GEN) if (re.test(t)) return c; return ""; }; // 只说了要做什么，没说哪家店
  const KNOWN = [[/\bgas\b|\bfuel\b|加油|cumberland\s*farms|\bgulf\b|citgo|valero|\bhess\b|\bgetty\b|circle\s*k\b|wawa|quick\s*chek|marathon\s*gas/i, "加油"], [/cost[ou]?[sc]+o|bj'?s|sam'?s\s*club/i, "批发会员店"], [/uber\s*eats|doordash|grubhub|chowbus|fantuan|hungry\s*panda/i, "餐饮"], [/whole\s*foods|trader\s*joe|wegmans|hannaford|price\s*chopper|market\s*32|shoprite|stop\s*&?\s*shop|aldi\b|kroger|safeway|publix|h\s?mart|ranch|weee|supermarket|grocery|超市|买菜/i, "超市"], [/walmart|target\b/i, "其他"], [/amazon|ebay|temu|best\s*buy|chewy|apple\s*store|lululemon|\.com/i, "网购"], [/macy|nordstrom|kohl|jcpenney|bloomingdale|marshalls|tj\s*maxx/i, "百货"], [/cvs|walgreens|rite\s*aid|pharmacy|药/i, "药店"], [/home\s*depot|lowe'?s|ace\s*hardware/i, "家装"], [/netflix|spotify|hulu|disney|youtube|peacock|paramount|hbo/i, "流媒体"], [/uber|lyft/i, "打车"], [/cdta|\bmta\b|amtrak|metro|transit/i, "公共交通"], [/shell|exxon|mobil\b|sunoco|stewart'?s|speedway|\bbp\b|chevron|加油/i, "加油"], [/delta|united|jetblue|southwest|airlines?|airbnb|hotel|marriott|hilton|hyatt|expedia|booking/i, "旅行"], [/starbucks|dunkin|mcdonald|chipotle|panera|subway|restaurant|cafe|café|coffee|pizza|sushi|noodle|bakery|grill|boba|餐|饭|咖啡|奶茶/i, "餐饮"], [/national\s*grid|verizon|t-?mobile|at&t|spectrum|xfinity|electric|utility/i, "水电网"], [/cinema|regal|amc\b|theat|ticketmaster|museum|电影/i, "娱乐"]];
  // 中文店名 -> 规则里用的英文名
  const ALIAS = [[/[\s,\-–]*pay[\s-]*at[\s-]*(?:the[\s-]*)?pump\b/i, ""], [/\bcu[mn]b[eau]?r?land(?:\s*farms?)?(?![a-z])/i, "Cumberland Farms"], [/好市多|开市客|\bcos[st]?t?[ou]?co\b/i, "Costco"], [/亚马逊/, "Amazon"], [/沃尔玛/, "Walmart"], [/塔吉特/, "Target"], [/全食(超市)?/, "Whole Foods"], [/缺德舅|乔氏(超市)?|乔之家/, "Trader Joe's"], [/奥乐齐|阿尔迪/, "Aldi"], [/百思买/, "Best Buy"], [/家得宝/, "Home Depot"], [/劳氏/, "Lowe's"], [/星巴克/, "Starbucks"], [/麦当劳/, "McDonald's"], [/唐恩都乐|邓肯/, "Dunkin"], [/优步/, "Uber"], [/来福车/, "Lyft"], [/沃尔格林/, "Walgreens"], [/梅西百货?/, "Macy's"], [/网飞|奈飞/, "Netflix"], [/壳牌/, "Shell"], [/埃克森/, "Exxon"], [/韩亚龙|H\s?mart/i, "H Mart"], [/大华超市|九九大华/, "99 Ranch"]];
  const alias = m => { let t = m || ""; for (const [re, n] of ALIAS) t = t.replace(re, n); return t; };
  const D = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }, U = { 十: 10, 百: 100, 千: 1000 };
  function cn(s) { if (!s) return null; if (/^[零〇一二两三四五六七八九]+$/.test(s)) return +[...s].map(c => D[c]).join(""); let t = 0, w = 0, n = 0, last = 1, zero = false; for (const c of s) { if (c === "万") { t += (w + n) * 10000; w = n = 0; last = 10000; } else if (U[c]) { w += (n || 1) * U[c]; n = 0; last = U[c]; zero = false; } else { n = D[c]; if (!n) zero = true; } } return t + w + (n && last >= 100 && !zero ? n * last / 10 : n); }
  const CN = "[零〇一二两三四五六七八九十百千万]+";
  // 把一句话拆成商家和价格。voice=true 时,句末没有单位的数字也当作价格
  function say(text, voice) {
    let s = alias(text).replace(/[，。！？!?]/g, " ").replace(/(\d),(?=\d{3})/g, "$1").trim(), price = null, m; const one = x => x == null ? 0 : /\d/.test(x) ? +x : D[x] || 0;
    const take = v => { price = r2(v); s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length); }, N = `(?:\\d+(?:\\.\\d+)?|${CN})`, val = x => /\d/.test(x) ? +x : cn(x);
    if ((m = s.match(new RegExp(`(${N})\\s*(?:块钱?|元|刀)\\s*(?:(\\d{2})(?!\\d)|([\\d零一二三四五六七八九])\\s*(?:毛|角)?\\s*(?:([\\d零一二三四五六七八九])\\s*分?)?)?`)))) take(val(m[1]) + (m[2] ? +m[2] / 100 : one(m[3]) / 10 + one(m[4]) / 100));
    else if ((m = s.match(/(\d+)\s*dollars?\s*(?:and\s*)?(\d{1,2})\s*cents?/i))) take(+m[1] + +m[2] / 100);
    else if ((m = s.match(new RegExp(`(${CN})点(${CN})\\s*(?:美元|美金)?`)))) take(parseFloat(cn(m[1]) + "." + [...m[2]].map(c => D[c]).join("")));
    else if ((m = s.match(new RegExp(`(${N})\\s*(?:美元|美金|dollars?|bucks|usd)`, "i"))) || (m = s.match(/\$\s*(\d+(?:\.\d+)?)/))) take(val(m[1]));
    else if (voice && !/forever\s*21$/i.test(s) && ((m = s.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*$/)) || (m = s.match(new RegExp(`(${CN})\\s*$`))))) take(val(m[1]));
    s = s.replace(/^\s*(?:我|今天|刚刚?|想|要|准备|打算|在|去|到|从|用|i|at|from|to|went|spent|spend|going|buy|bought|shopping)(?:\s+|(?=[\u4e00-\u9fffA-Z]))/i, "");
    for (let i = 0; i < 5; i++) s = s.replace(/^\s*(?:我|今天|刚刚?|想|要|准备|打算|在|去|到|从)\s*/, "").replace(/^\s*(?:i|at|from|to|went|spent|spend|going|buy|bought|shopping|in|on)\s+/i, "").replace(/\s*(?:买了?|花了?|消费|一共|总共|大概|大约|差不多|的?东西|购物|付了?|的|了|for|about|around|spent|at)\s*$/i, "");
    return { merchant: s.replace(/\s+/g, " ").trim(), price: price > 0 ? price : null };
  }
  const guess = m => { const g0 = generic(m); if (g0) return g0; for (const [re, c] of KNOWN) if (re.test(m || "")) return c; return null; };
  function periodOf(o, date) {
    const y = date.slice(0, 4), q = Math.ceil(+date.slice(5, 7) / 3); let a = "0000-00-00", b = "9999-99-99";
    if (o.period === "month") { a = date.slice(0, 7) + "-01"; b = endM(date.slice(0, 7)); } if (o.period === "quarter") { a = y + "-" + pad(q * 3 - 2) + "-01"; b = endM(y + "-" + pad(q * 3)); } if (o.period === "year") { a = y + "-01-01"; b = y + "-12-31"; }
    return [o.start && o.start > a ? o.start : a, o.end && o.end < b ? o.end : b];
  }
  const live = (o, date) => (!o.start || o.start <= date) && (!o.end || o.end >= date);
  // 一张卡的全部规则 = 公开常驻 + 公开季度 + 公开商家活动 + 我的专属优惠,并合上我标记的激活与已用额度
  // 账本里的消费会自动占用额度;手动填过“已用额度”后,只累加之后记的账
  const buysOf = (S, id, since) => (S.buys || []).filter(b => !b.refunded && (b.at || 0) > (since || 0)).flatMap(b => (b.alloc || []).filter(a => a.id === id).map(a => ({ date: b.date, spend: a.spend, back: a.back })));
  const bonusLeft = (S, c) => c.bonusLeft > 0 ? Math.max(0, r2(c.bonusLeft - sum((S.buys || []).filter(b => b.cardId === c.id && !b.refunded && (b.at || 0) > (c.bonusAt || 0) && (!c.bonusBy || b.date <= c.bonusBy)), b => b.amount))) : 0;
  // Discover 已并入 Capital One，它的卡也能看到 Capital One 的优惠
  const sees = (banks, issuer) => (banks || []).includes(issuer) || issuer === "Discover" && (banks || []).includes("Capital One");
  const firstYear = c => { if (!/^\d{4}-\d\d-\d\d$/.test(c.opened || "")) return false; const d = dt(c.opened); d.setFullYear(d.getFullYear() + 1); const t = iso(new Date()); return c.opened <= t && t < iso(d); };
  function rules(S, K, c) {
    const L = [], act = k => S.acts[c.id + "~" + k] || {}, add = (o, kind, k) => { const a = act(k); L.push({ ...o, id: c.id + "~" + k, key: k, kind, cardId: c.id, buys: buysOf(S, c.id + "~" + k, a.setAt), type: o.type || "percent", activated: !!a.on, usedSpend: a.usedSpend || 0, usedBack: a.usedBack || 0, usedN: a.usedN || 0, usedAt: a.usedAt, cats: o.pick ? (a.pick ? (o.wide && o.wide[a.pick]) || [a.pick] : []) : o.cats || [], picked: a.pick }); };
    const t = K.cards.find(x => x.id === c.tpl); if (t) for (const p of (t.perm || []).filter(p => !p.y1only || firstYear(c))) add({ mode: "total", src: t.src, srcName: t.srcName, checked: t.checked, ...p, ...(p.rate1 && firstYear(c) ? { rate: p.rate1 } : {}) }, "perm", "perm-" + p.key);
    (Array.isArray(c.extra) ? c.extra : []).forEach((p, i) => { if (p && p.rate > 0 && (p.cat || p.merchants)) add({ mode: "total", name: "自己加的：" + (p.cat || p.merchants), cats: p.cat ? [p.cat] : [], merchants: p.cat ? "" : p.merchants || "", rate: p.rate }, "perm", "u-" + i); });
    for (const q of K.quarters) if ((q.tpl || []).includes(c.tpl)) add({ ...q, needAct: true }, "quarter", q.key);
    for (const q of S.qs || []) if ((q.tpl || []).includes(c.tpl) && !K.quarters.some(k => k.start === q.start && k.tpl.includes(c.tpl))) add({ ...q, needAct: true }, "quarter", "q-" + q.id);
    const iss = t ? t.issuer : c.issuer; for (const d of K.deals) if (d.tpl ? d.tpl.includes(c.tpl) : sees(d.issuers, iss)) add({ ...d, needAct: true, name: d.name || d.merchants }, "deal", d.key);
    for (const o of S.offers) if (o.cardId === c.id) { const a = act("my-" + o.id); L.push({ ...o, buys: buysOf(S, c.id + "~my-" + o.id, a.setAt), id: c.id + "~my-" + o.id, key: "my-" + o.id, offerId: o.id, kind: o.kind === "perm" ? "perm" : "private", mode: "total", needAct: o.kind !== "perm" && o.needAct !== false, activated: !!o.activated, usedSpend: a.usedSpend || 0, usedBack: a.usedBack || 0, usedN: a.usedN || 0, usedAt: a.usedAt }); }
    return L;
  }
  function usage(o, date) { const [a, b] = periodOf(o, date), ok = o.usedAt && o.usedAt >= a && o.usedAt <= b, bs = (o.buys || []).filter(x => x.date >= a && x.date <= b), s = r2((ok ? o.usedSpend : 0) + sum(bs, x => x.spend)), k = r2((ok ? o.usedBack : 0) + sum(bs, x => x.back)), n = (ok ? o.usedN : 0) + bs.length; return { spend: s, back: k, n, leftSpend: o.cap ? Math.max(0, r2(o.cap - s)) : null, leftBack: o.maxBack ? Math.max(0, r2(o.maxBack - k)) : null, leftN: o.type === "fixed" ? Math.max(0, (o.uses || 1) - n) : null }; }
  const whereOf = o => o.where === "pump" || /pay[\s-]*at[\s-]*(?:the[\s-]*)?pump/i.test(o.merchants || "") ? "pump" : o.where || "";
  // 加油时，“仅限门店”多半指进店消费，油枪上刷卡不一定算；“仅限油枪”反过来
  const fits = (o, web, pump) => { const w = whereOf(o); return !(w === "web" && web === false || w === "store" && (web === true || pump === true) || w === "pump" && (web === true || pump === false)); };
  const match = (o, cat, m, web, pump) => fits(o, web, pump) && !hit(o.exclude, m) && ((o.cats || []).includes("全部消费") || (o.cats || []).includes(cat) || hit(o.merchants, m));
  // 点数怎么折成美元：用户填了估值就按最低值算，没填按每点 1 美分；现金卡不变
  const unitOf = (K, c) => c.unit === "pt" || c.unit === "$" ? c.unit : (K.cards.find(x => x.id === c.tpl) || {}).points ? "pt" : "$";
  const valK = (K, c) => unitOf(K, c) === "pt" && c.cppLo > 0 ? c.cppLo : 1;
  const baseOf = (K, c) => { const t = K.cards.find(x => x.id === c.tpl); return t ? { base: t.base || 0, ftf: t.ftf || 0 } : { base: c.base || 0, ftf: c.ftf || 0 }; };
  function evalCard(S, K, c, q) {
    const { cat, merchant, date } = q, amt = q.amount, parts = [], alloc = [], todo = [], near = [], { base, ftf } = baseOf(K, c), mine = rules(S, K, c).filter(o => !(o.ap && q.noAp) && live(o, date) && match(o, cat, merchant, q.web, q.pump)), on = o => !o.needAct || o.activated;
    const calc = o => {
      if (o.minSpend && amt < o.minSpend) return { b: 0, s: 0, short: r2(o.minSpend - amt) }; const u = usage(o, date);
      if (o.type === "fixed") return u.leftN < 1 ? { b: 0, s: 0 } : { b: Math.min(o.fixed || 0, amt), s: amt };
      let s = u.leftSpend == null ? amt : Math.min(amt, u.leftSpend), b = s * (o.rate || 0) / 100; if (u.leftBack != null && b > u.leftBack) { b = u.leftBack; s = o.rate ? b / o.rate * 100 : 0; } return { s: r2(s), b: r2(b), capped: s < amt - .005 };
    };
    const baseAll = r2(amt * base / 100); let best = null, back;
    for (const o of mine.filter(o => (o.kind === "perm" || o.kind === "quarter") && o.mode !== "add")) { const x = calc(o), e = { o, x, all: r2(x.b + (amt - x.s) * base / 100) }; if (on(o)) { if (!best || e.all > best.all) best = e; } else todo.push(e); }
    if (best && best.all > baseAll) { back = best.all; alloc.push({ o: best.o, spend: best.x.s, back: best.x.b }); parts.push([best.o.name + " " + best.o.rate + "%", best.x.b]); if (best.x.capped) parts.push([`超出上限的 ${usd(amt - best.x.s)} 按 ${base}%`, r2((amt - best.x.s) * base / 100)]); } else { back = baseAll; parts.push([`基础返现 ${base}%`, baseAll]); }
    for (const o of mine.filter(o => o.kind === "quarter" && o.mode === "add")) { const x = calc(o); if (!on(o)) { todo.push({ o, x, add: x.b }); continue; } if (x.b > 0) { back += x.b; alloc.push({ o, spend: x.s, back: x.b }); parts.push([`${o.name} 再加 ${o.rate}%`, x.b]); } }
    let bp = null; for (const o of mine.filter(o => o.kind === "private" || o.kind === "deal")) { const x = calc(o); if (x.short) near.push({ o, short: x.short }); if (!on(o)) { todo.push({ o, x, add: x.b }); continue; } if (x.b > 0 && (!bp || x.b > bp.x.b)) bp = { o, x }; }
    if (bp) { back += bp.x.b; alloc.push({ o: bp.o, spend: bp.x.s, back: bp.x.b }); parts.push([(bp.o.kind === "private" ? "专属优惠 " : "商家活动 ") + (bp.o.name || bp.o.merchants), bp.x.b]); }
    back = r2(Math.min(back, amt)); const miss = todo.map(t => ({ o: t.o, more: r2(t.add != null ? ((t.o.kind === "private" || t.o.kind === "deal") && bp ? t.add - bp.x.b : t.add) : t.all - Math.max(baseAll, best ? best.all : 0)) })).filter(t => t.more > .005);
    const fee = q.foreign ? r2(amt * ftf / 100) : 0; if (fee) parts.push([`境外手续费 ${ftf}%`, -fee]);
    const bl = bonusLeft(S, c), B = c.bonus && bl > 0 && (!c.bonusBy || c.bonusBy >= date) ? { amount: c.bonus, left: bl, by: c.bonusBy, done: amt >= bl } : null;
    const k = valK(K, c), val = r2(back * k); if (k !== 1 && back) parts.push([`点数按每点 ${k} 美分估`, r2(val - back)]);
    return { card: c, back, val, fee, final: r2(amt - val + fee), parts, alloc, miss, near, bonus: B };
  }
  // 卡组织：自己确认过的 > 目录里的 > 从卡名猜。sure=false 表示同一款卡发过几种，要看卡面
  const noApple = m => /walmart|沃尔玛/i.test(m || ""); // 不收 Apple Pay 的店
  const isWeb = m => /\.com|online|官网|网购|网上|网店|amazon|亚马逊|ebay|temu|shein|chewy|doordash|grubhub|uber|lyft|优步|来福车|instacart|netflix|spotify|hulu|网飞|奈飞/i.test(m || "");
  // 网上买时：百货、Target、Walmart 和认不出的店归“网购”；超市、会员店等仍按店的类别
  const catOf = (m, web) => { const g = guess(alias(m)); return web && (m || "").trim() && (!g || g === "其他" || g === "百货") ? "网购" : web === false && g === "网购" ? "其他" : g; };
  const guessNet = t => /amex|american\s*express|运通/i.test(t) ? "Amex" : /visa/i.test(t) ? "Visa" : /master\s*card|万事达/i.test(t) ? "Mastercard" : /discover/i.test(t) ? "Discover" : /freedom\s*flex|double\s*cash|custom\s*cash|strata|paypal|apple\s*card/i.test(t) ? "Mastercard" : /freedom\s*unlimited|sapphire|active\s*cash|autograph|venture\s*x\b|amazon/i.test(t) ? "Visa" : "";
  const netOf = (K, c) => { const t = K.cards.find(x => x.id === c.tpl), debit = !!(t ? t.debit : c.debit || /debit|借记/i.test(c.name || "")); if (c.net) return { net: c.net, sure: true, debit }; if (t) return { net: t.net || guessNet(t.name + " " + t.issuer), sure: !t.netAsk && !!t.net, debit }; const g = guessNet((c.name || "") + " " + (c.issuer || "")); return { net: g, sure: !!g, debit }; };
  // 店家收不收：返回 no / ask / yes。Costco 门店和加油站的信用卡只收 Visa；官网另收 Mastercard
  const takes = (K, c, merchant, web = isWeb(merchant)) => { if (!hit("Costco", merchant)) return "yes"; const { net, sure, debit } = netOf(K, c); if (net === "Amex") return "no"; if (debit) return "yes"; if (!net) return "ask"; const ok = net === "Visa" || web && net === "Mastercard"; return sure ? (ok ? "yes" : "no") : "ask"; };
  // 只写了 gas、超市这类词时，看看去哪家能用上专属优惠或商家返现
  function better(S, K, op, base) {
    const cat = generic(op.merchant); if (!cat) return []; const now = op.date, seen = new Set(), out = [], names = [];
    const all = { ...S, offers: S.offers.map(o => ({ ...o, activated: true })) }; // 没标激活的专属优惠也列出来，但注明
    for (const c of S.cards) for (const o of rules(all, K, c)) if (o.merchants && live(o, now) && (!o.needAct || o.activated)) names.push(...o.merchants.split(/[,，、;；\n]/));
    for (const n of names.map(x => x.trim())) { const nm = alias(n), k = key(nm); if (!k || seen.has(k) || generic(n) || guess(nm) !== cat) continue; seen.add(k); const q = [{ ...op, shown: undefined, merchant: nm, cat }], r = compare(S, K, q)[0], x = compare(all, K, q)[0]; if (x && (!r || x.best.final < r.best.final - .005) && x.best.final < base - .005) out.push({ name: nm, best: x.best, need: true }); else if (r && r.best.final < base - .005) out.push({ name: nm, best: r.best }); }
    return out.sort((a, b) => a.best.final - b.best.final).slice(0, 4);
  }
  function compare(S, K, ops) {
    const P = []; ops.forEach((op, i) => { if (!(op.price > 0)) return; op = { ...op, shown: op.merchant, merchant: alias(op.merchant), web: op.web ?? isWeb(op.merchant), noAp: op.noAp ?? noApple(op.merchant) }; op.pump = op.cat === "加油" && !op.web && !op.inside; const portal = r2(op.price * (op.portal || 0) / 100), can = new Map(S.cards.map(c => [c, takes(K, c, op.merchant, op.web)])), barred = S.cards.filter(c => can.get(c) === "no"), all = S.cards.filter(c => can.get(c) !== "no").map(c => { const e = evalCard(S, K, c, { ...op, amount: op.price }); return { ...e, ask: can.get(c) === "ask", portal, final: r2(e.final - portal), total: r2(e.val + portal) }; }).sort((a, b) => a.final - b.final || (a.ask ? 1 : 0) - (b.ask ? 1 : 0) || (b.bonus ? 1 : 0) - (a.bonus ? 1 : 0)); if (all.length) P.push({ i, op, best: all[0], all, barred }); });
    return P.sort((a, b) => a.best.final - b.best.final);
  }
  // 一笔消费实际用某张卡时的返现;编辑旧记录时不把它自己算进已用额度
  function evalBuy(S, K, b) { const c = S.cards.find(x => x.id === b.cardId); if (!c || !(b.amount > 0)) return { back: 0, alloc: [] }; const T = { ...S, buys: (S.buys || []).filter(x => x.id !== b.id) }, e = evalCard(T, K, c, { cat: b.cat, merchant: alias(b.merchant), amount: b.amount, date: b.date, foreign: b.foreign, web: b.web, noAp: b.noAp, pump: b.pump }); return { back: e.back, fee: e.fee, alloc: e.alloc.filter(a => a.o.cap || a.o.maxBack || a.o.type === "fixed").map(a => ({ id: a.o.id, spend: a.spend, back: a.back })) }; }
  function monthOf(S, ym) { const L = (S.buys || []).filter(b => b.date.slice(0, 7) === ym), ok = L.filter(b => !b.refunded), by = f => { const m = {}; for (const b of ok) { const k = f(b); m[k] = r2((m[k] || 0) + b.amount); } return Object.entries(m).sort((a, b) => b[1] - a[1]); }; return { list: L, spend: r2(sum(ok, b => b.amount)), back: r2(sum(ok, b => (b.back || 0) + (b.portal || 0))), cats: by(b => b.cat), cards: by(b => b.cardId || "") }; }
  /* 文字识别 */
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const DRE = [[/(20\d\d)\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})/, m => [+m[1], +m[2], +m[3]]], [/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d\d|\d\d)\b/, m => [+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[1], +m[2]]], [/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[.\-]?\s*(\d{1,2})(?:st|nd|rd|th)?(?:\s*[,\-]?\s*(20\d\d))?/i, m => [m[3] ? +m[3] : 0, MON[m[1].toLowerCase()], +m[2]]], [/(\d{1,2})\s*月\s*(\d{1,2})\s*日?/, m => [0, +m[1], +m[2]]], [/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/, m => [0, +m[1], +m[2]]]];
  function findDate(s, now) { for (const [re, f] of DRE) { const m = s.match(re); if (!m) continue; let [y, mo, d] = f(m); if (mo < 1 || mo > 12 || d < 1 || d > 31) continue; if (!y) { y = +now.slice(0, 4); if (y + "-" + pad(mo) + "-" + pad(d) < now) y++; } const x = new Date(y, mo - 1, d); if (x.getMonth() === mo - 1) return { date: iso(x) }; } return null; }
  const clean = t => t.replace(/\r/g, "").replace(/[’‘]/g, "'").split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean), alpha = s => (s.match(/[A-Za-z\u4e00-\u9fff]/g) || []).length, tidy = s => s.replace(/[|»>•·~_=*]+/g, " ").replace(/^[\W\d_]+(?=[A-Za-z\u4e00-\u9fff])/, "").replace(/\s+/g, " ").replace(/[\s\-–,.:$]+$/, "").trim();
  /* 截图按版面读：先找出每条优惠的返现文字，再认出店名那一列，把左边的 logo 和右边的箭头排除掉 */
  const med = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0;
  function anchors(words) {
    const W = words.filter(w => w.text.trim()).map(w => ({ ...w, h: w.y1 - w.y0, cy: (w.y0 + w.y1) / 2 })), out = [];
    for (const w of W) { if (!/^(?:\$\d[\d,]*(?:\.\d\d)?|\d{1,2}(?:\.\d+)?%)$/.test(w.text.trim())) continue;
      const line = W.filter(v => Math.abs(v.cy - w.cy) < w.h * .6).sort((a, b) => a.x0 - b.x0), i = line.indexOf(w), next = line.slice(i + 1).filter(v => v.x0 - w.x1 < w.h * 9); const wrap = !next.length && i && /^(?:earn|get|receive)$/i.test(line[i - 1].text); if (!wrap && !next.slice(0, 2).some(v => /^(?:cash|back|off|statement)/i.test(v.text))) continue;
      let a = i; while (a > 0 && /^(?:up|to|get|earn|extra)$/i.test(line[a - 1].text) && line[a].x0 - line[a - 1].x1 < w.h * 1.5) a--; let b = i; while (b < line.length - 1 && line[b + 1].x0 - line[b].x1 < w.h * 1.5 && /[a-z]/i.test(line[b + 1].text)) b++;
      out.push({ x0: line[a].x0, x1: line[b].x1, cy: w.cy, h: w.h, words: line.slice(a, b + 1), wrap }); }
    return { W, all: out, A: out.sort((a, b) => a.cy - b.cy).filter((a, i, L) => !i || a.cy - L[i - 1].cy > a.h) };
  }
  function grid(words, width) { // 两栏格子：同一高度上左右各有一条优惠时，返回中缝
    const { all } = anchors(words); let n = 0; const L = [], R = []; for (const a of all) if (all.some(b => b !== a && Math.abs(b.cy - a.cy) < a.h * 3 && Math.abs(b.x0 - a.x0) > width * .3)) { n++; ((a.x0 + a.x1) / 2 < width / 2 ? L : R).push(a); }
    return n >= 2 && n >= all.length * .5 && L.length && R.length ? width / 2 : 0;
  }
  function columns(words, width) { // 店名一列的左边缘：在多条优惠里反复出现的同一个起点
    const { W, A } = anchors(words); if (A.length < 2) return null; const ax = med(A.map(a => a.x0)), h = med(A.map(a => a.h)), pitch = med(A.slice(1).map((a, i) => a.cy - A[i].cy)), tol = Math.max(5, width * .008);
    const near = W.filter(w => w.x0 <= ax + tol && w.x1 - w.x0 > h * .4 && /[a-z]{2}/i.test(w.text) && A.some(a => Math.abs(a.cy - w.cy) < pitch * .55)); let best = null;
    for (const w of near) { const g = near.filter(v => Math.abs(v.x0 - w.x0) <= tol), rows = new Set(g.map(v => A.reduce((m, a, i) => Math.abs(a.cy - v.cy) < Math.abs(A[m].cy - v.cy) ? i : m, 0))).size, n = rows * 10 + g.length; if (rows >= Math.max(2, A.length * .5) && (!best || n > best.n)) best = { n, x: med(g.map(v => v.x0)) }; }
    return best ? { left: best.x, right: Math.max(...A.map(a => a.x1)), h } : null;
  }
  const SHOPS = "Walmart|Target|Costco|Sam's Club|BJ's|Amazon|Best Buy|Home Depot|Lowe's|Ace Hardware|Macy's|Bloomingdale's|Nordstrom|Nordstrom Rack|Kohl's|JCPenney|Saks Fifth Avenue|Saks OFF 5TH|Neiman Marcus|Dillard's|Marshalls|TJ Maxx|HomeGoods|Burlington|Ross|Old Navy|Gap|Banana Republic|Athleta|J.Crew|J.Crew Factory|Madewell|Free People|Anthropologie|Urban Outfitters|American Eagle|Aerie|Abercrombie & Fitch|Hollister|Victoria's Secret|Bath & Body Works|Sephora|Ulta|Lululemon|Nike|adidas|Under Armour|Puma|New Balance|Reebok|Converse|Vans|Crocs|UGG|Skechers|Foot Locker|Finish Line|DSW|Famous Footwear|Brooks Running|Hoka|The North Face|Patagonia|Columbia|REI|Dick's Sporting Goods|Eddie Bauer|L.L.Bean|Lands' End|Levi's|Calvin Klein|Tommy Hilfiger|Ralph Lauren|Coach|Kate Spade|Michael Kors|Tory Burch|Fossil|Pandora|Kay Jewelers|Zales|Jared|Ray-Ban|Oakley|Sunglass Hut|Warby Parker|LensCrafters|GlassesUSA|1-800 Contacts|Stanley|Yeti|Hydro Flask|Williams Sonoma|Pottery Barn|Pottery Barn Kids|West Elm|Crate & Barrel|CB2|Wayfair|Overstock|IKEA|Ashley|Bed Bath & Beyond|The Container Store|Dyson|Shark|Ninja|KitchenAid|Vitamix|Keurig|Nespresso|Samsung|Apple|Dell|HP|Lenovo|Microsoft|Logitech|Sonos|Bose|Verizon|AT&T|AT&T Fiber|T-Mobile|Metro by T-Mobile|Xfinity|Spectrum|Mint Mobile|Visible|Cricket|Google Fi|DirecTV|Hulu|Disney+|Netflix|Paramount+|Peacock|YouTube TV|Sling|Spotify|SiriusXM|Audible|HSN|QVC|Office Depot|Office Depot OfficeMax|Staples|Walgreens|CVS|Rite Aid|GNC|Vitamin Shoppe|iHerb|Liquid I.V.|Petco|PetSmart|Chewy|BarkBox|GiftCards.com|Groupon|eBay|Etsy|Temu|SHEIN|AliExpress|Zappos|Stitch Fix|ThredUp|Poshmark|StockX|Booking.com|Expedia|Hotels.com|Priceline|Vrbo|Airbnb|Marriott|Hilton|Hyatt|IHG|Wyndham|Best Western|Hertz|Avis|Budget|Enterprise|National|Turo|Delta|United|JetBlue|Southwest|Alaska Airlines|Viator|GetYourGuide|StubHub|SeatGeek|Ticketmaster|Vivid Seats|Fandango|AMC Theatres|Regal|Panera Bread|Starbucks|Dunkin'|McDonald's|Burger King|Wendy's|Taco Bell|KFC|Popeyes|Subway|Jimmy John's|Chipotle|Domino's|Pizza Hut|Papa John's|Sonic|Arby's|Dairy Queen|Five Guys|Shake Shack|Sweetgreen|Cava|Olive Garden|Applebee's|Chili's|IHOP|Denny's|Red Lobster|Outback Steakhouse|Cheesecake Factory|Buffalo Wild Wings|DoorDash|Uber|Uber Eats|Grubhub|Instacart|Lyft|HelloFresh|Blue Apron|Factor|Wonder|Hannaford|Price Chopper|ShopRite|Stop & Shop|Aldi|Whole Foods|Trader Joe's|Wegmans|Kroger|Publix|Safeway|Cumberland Farms|Sunoco|Shell|Exxon|Mobil|BP|Gulf|Citgo|Speedway|7-Eleven|Circle K|Stewart's|Valvoline Instant Oil Change|Jiffy Lube|Midas|Firestone|Goodyear|Pep Boys|AutoZone|Advance Auto Parts|O'Reilly|Safelite|Total Wine & More|Drizly|Vivino|1-800-Flowers|FTD|ProFlowers|Teleflora|Harry & David|Edible Arrangements|Shutterfly|Vistaprint|Snapfish|Hallmark|American Girl|LEGO|Disney Store|Build-A-Bear|Carter's|OshKosh|The Children's Place|Gymboree|Michaels|JOANN|Hobby Lobby|Barnes & Noble|GameStop|Casper|Purple|Tempur-Pedic|Saatva|Nectar|Sleep Number|Cole Haan|Clarks|Aldo|Steve Madden|Nine West|Express|Forever 21|H&M|Zara|Uniqlo|ASOS|Boden|Talbots|Ann Taylor|LOFT|Chico's|White House Black Market|Lane Bryant|Torrid|Fanatics|Golf Galaxy|Bass Pro Shops|Cabela's|Tractor Supply|Harbor Freight|TurboTax|H&R Block|NordVPN|Norton|McAfee|Adobe|Canva|Squarespace|GoDaddy|ADT|SimpliSafe|Ring|Johnson Fitness & Wellness|Peloton|Planet Fitness|Life Time|SkinCeuticals|Clinique|Estee Lauder|MAC|Lancome|Kiehl's|L'Occitane|Olay|Dermstore|Azuna|Meta|FedEx|UPS|Public Storage|U-Haul".split("|").map(n => [n, key(n)]);
  const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
  function shopOf(text) { // logo 里读到的字和常见商家比对；拿不准就不填
    const L = text.split("\n").map(key).filter(x => x.length > 1), all = key(text); if (all.length < 3) return ""; let best = null; const T = [all, ...L, ...L.slice(1).map((x, i) => L[i] + x)];
    for (const [n, k] of SHOPS) for (const t of T) { if (k.length < 3 || Math.abs(k.length - t.length) > k.length * .3) continue; const d = lev(k, t); if (d <= (k.length < 5 ? 0 : k.length * .25)) { const s = k.length - d * 2.5; if (!best || s > best.s) best = { n, s }; } }
    if (!best) for (const [n, k] of SHOPS) if (k.length >= 5 && T.some(t => t.includes(k)) && (!best || k.length > best.s)) best = { n, s: k.length }; return best ? best.n : "";
  }
  function tiles(words, width) { // 只有 logo 的格子：返现上面紧挨着的是“Online / In-Store”这类说明，而不是店名
    const { W, all } = anchors(words), A = all.filter(a => !W.some(w => !a.words.includes(w) && Math.abs(w.cy - a.cy) < a.h * .6 && Math.min(Math.abs(w.x1 - a.x0), Math.abs(a.x1 - w.x0)) < a.h * 2)); const P = /^(online|in[- ]?store|in[- ]?app|at the pump)/i;
    const out = A.map(a => { const up = W.filter(w => w.cy < a.cy - a.h * .8 && a.cy - w.cy < a.h * 6 && w.x1 > a.x0 - width * .12 && w.x0 < a.x1 + width * .12); if (!up.length) return null; const near = Math.max(...up.map(w => w.cy)), line = up.filter(w => near - w.cy < a.h * .6).sort((p, q) => p.x0 - q.x0), t = line.map(w => w.text).join(" "); return P.test(t) ? { ...a, place: t, py: near } : null; }).filter(Boolean);
    return out.length >= 2 && out.length >= A.length * .5 ? out : null;
  }
  const placeOf = t => { if (/pump/i.test(t) && !/store|online/i.test(t)) return "pump"; const on = /online|in[- ]?app/i.test(t), st = /store|pump/i.test(t); return on && !st ? "web" : st && !on ? "store" : ""; };
  const DETAIL = /\bonly\b|online|in[- ]?store|gas\s*pump|\bexp|\bleft\b|remaining|valid|minimum|\bmin\b|spend|up to|\badded\b|\bactivate/i;
  function offerRows(words) { // 返回整理好的文字：每条优惠依次是店名、返现、其他说明
    const { W, A } = anchors(words); if (!A.length) return ""; const cuts = [-Infinity];
    for (let i = 1; i < A.length; i++) { const ys = [...new Set(W.filter(w => w.cy >= A[i - 1].cy && w.cy <= A[i].cy).map(w => w.cy)), A[i - 1].cy, A[i].cy].sort((a, b) => a - b); let g = 0, at = (A[i - 1].cy + A[i].cy) / 2; for (let j = 1; j < ys.length; j++) if (ys[j] - ys[j - 1] > g) { g = ys[j] - ys[j - 1]; at = (ys[j] + ys[j - 1]) / 2; } cuts.push(at); } cuts.push(Infinity);
    return A.map((a, i) => { const skip = new Set(a.words), R = W.filter(w => w.cy > cuts[i] && w.cy < cuts[i + 1] && Math.abs(w.cy - a.cy) < a.h * 7 && !skip.has(w)), minX = Math.min(a.x0, ...R.map(w => w.x0)), side = a.x0 - minX > a.h * 4 && !W.some(w => Math.abs(w.cy - a.cy) < a.h * .6 && w.x1 <= a.x0 && a.x0 - w.x1 < a.h * 1.2 && !skip.has(w) && /^(?:more|\$\S+|or|and|spend)\W*$/i.test(w.text));
      const lines = []; for (const w of R.sort((p, q) => p.cy - q.cy)) { const right = side && w.x0 >= a.x0 - a.h * .5 || side && w.x0 > a.x0 - a.h * 3 && /^\d+d$|^left$/i.test(w.text), L = lines.find(l => l.right === right && Math.abs(l.cy - w.cy) < a.h * .6); L ? L.w.push(w) : lines.push({ right, cy: w.cy, w: [w] }); }
      const txt = l => l.w.sort((p, q) => p.x0 - q.x0).map(w => w.text).join(" ").trim(), names = lines.filter(l => !l.right && (side || l.cy < a.cy) && !DETAIL.test(txt(l)) && alpha(txt(l)) > 1), rest = lines.filter(l => !names.includes(l));
      const pick = side ? names : names.slice(-2).filter((l, j, N) => j === N.length - 1 || N[N.length - 1].cy - l.cy < a.h * 1.9); return [pick.map(txt).join(" "), a.words.map(w => w.text).join(" ") + (a.wrap ? " back" : ""), ...rest.map(txt)].filter(Boolean).join("\n"); }).join("\n");
  }
  function parseOffers(text, now) {
    const L = clean(text), out = []; let name = "", cur = null;
    const exp = l => { let m; if (/exp|end|valid|through|until|thru|截止|有效|到期/i.test(l)) { const d = findDate(l, now); if (d) return d.date; } if ((m = l.match(/(\d+)\s*(?:d\b|days?)\s*(?:left|remaining)?/i)) || (m = l.match(/剩\s*(\d+)\s*天/))) { const d = dt(now); d.setDate(d.getDate() + +m[1]); return iso(d); } return null; };
    for (const l of L) {
      let m, o = null;
      if ((m = l.match(/(?:spend|purchase\s*of|满)\s*\$?(\d[\d,]*(?:\.\d\d)?)(?:\s*or\s*more)?.{0,40}?(?:earn|get|receive|back|返|减)\D{0,8}?\$?(\d[\d,]*(?:\.\d\d)?)(\s*%)?/i))) o = m[3] ? { type: "percent", rate: num(m[2]), minSpend: num(m[1]) } : { type: "fixed", minSpend: num(m[1]), fixed: num(m[2]) };
      else if ((m = l.match(/(\d{1,2}(?:\.\d+)?)\s*%\s*(?:cash\s*)?(?:back|off|返|statement)/i)) || (m = l.match(/返(?:现)?\s*(\d{1,2}(?:\.\d+)?)\s*%/))) o = { type: "percent", rate: num(m[1]) };
      else if ((m = l.match(/\$(\d+(?:\.\d\d)?)\s*(?:cash\s*)?(?:back|statement\s*credit)(?:.{0,20}\$(\d+(?:\.\d\d)?))?/i))) o = { type: "fixed", fixed: num(m[1]), minSpend: m[2] ? num(m[2]) : null };
      const ms = !o && cur && !cur.minSpend && !/up\s*to|max/i.test(l) && l.match(/(?:spend|minimum|min\.?|purchase)\D{0,14}\$(\d[\d,]*(?:\.\d\d)?)/i); if (ms) { cur.minSpend = num(ms[1]); continue; }
      const e = exp(l), cap = l.match(/(?:up\s*to(?:\s*a\s*total\s*of)?|max(?:imum)?(?:\s*of)?|最高)\s*\$?(\d[\d,]*(?:\.\d\d)?)(?![\d.]*\s*%)/i);
      if (o) { const own = tidy(l.slice(0, m.index).replace(/(earn|get|enjoy|up to)\s*$/i, "")); cur = { merchants: own && alpha(own) > 2 && !(name && key(own).endsWith(key(name))) ? own : name, low: [], ...o }; if (!cur.merchants) cur.low.push("商家"); out.push(cur); name = ""; }
      if (cap && cur && !(o && o.type === "fixed")) cur.maxBack = num(cap[1]);
      if (e && cur && !cur.end) cur.end = e;
      if (cur && /^(online|in[- ]?store|at the pump)$/i.test(l)) cur.where = placeOf(l); else if (cur && /online\s*only|only\s*online|仅限(?:网上|线上|官网)/i.test(l)) cur.where = "web"; else if (cur && /pump\s*only|仅限油枪/i.test(l)) cur.where = "pump"; else if (cur && /in[- ]?stores?\s*only|only\s*in[- ]?store|gas\s*pump\s*only|仅限(?:门店|店内)/i.test(l)) cur.where = "store";
      if (/\b(added|activated)\b|已激活|已添加/i.test(l) && cur) cur.activated = true;
      if (!o && !e && !cap) { const t = tidy(l); if (alpha(t) > 1 && !/^(add(ed)?( to card)?|activated?|new|expir.*|all offers|offers.*|see .*|view .*|online|in[- ]?store.*|details|terms.*)$/i.test(t)) name = t; }
    }
    out.forEach(o => { if (whereOf(o) === "pump") { o.where = "pump"; o.merchants = alias(o.merchants).trim(); } if (!o.end) o.low.push("有效期"); }); return out;
  }
  const E = { unitOf, valK, fits, whereOf, sees, better, generic, firstYear, noApple, isWeb, catOf, netOf, guessNet, takes, CATS, alias, say, bonusLeft, evalBuy, monthOf, r2, iso, dt, days, num, usd, m0, key, hit, guess, periodOf, live, rules, usage, baseOf, evalCard, compare, findDate, grid, tiles, placeOf, shopOf, columns, offerRows, parseOffers };
  g.Engine = E; if (typeof module !== "undefined") module.exports = E;
})(typeof self !== "undefined" ? self : globalThis);
