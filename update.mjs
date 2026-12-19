// 每天由 GitHub 自动运行：读取公开网页，把结果写进 live.json。不接触任何个人数据。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
const UA = "Mozilla/5.0 (compatible; taohua-personal-offer-reader/1.0)";
const FEEDS = [["Doctor of Credit", "https://www.doctorofcredit.com/feed/"], ["Frequent Miler", "https://frequentmiler.com/feed/"]];
const MON = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const p2 = n => String(n).padStart(2, "0"), iso = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
export const plain = s => String(s ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32)).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d || 32))
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&apos;|&rsquo;|&lsquo;/g, "'").replace(/&ndash;|&mdash;/g, "-").replace(/&reg;|&trade;/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
  .replace(/[’‘]/g, "'").replace(/[–—]/g, "-").replace(/[®™]/g, "").replace(/[*_#]/g, " ").replace(/\s+/g, " ").trim();

/* ---------- 订阅源 → 线索 ---------- */
const BANKS = [[/\bam(?:ex|erican express)\b/i, "Amex"], [/\bchase\b/i, "Chase"], [/\bciti\b/i, "Citi"], [/\bcapital one\b/i, "Capital One"], [/\b(?:bofa|bank of america|(?:bank )?ameri ?deals?)\b/i, "Bank of America"], [/\bwells(?: fargo)?\b/i, "Wells Fargo"], [/\bdiscover\b/i, "Discover"]];
export const banksOf = t => BANKS.filter(([re]) => re.test(t)).map(x => x[1]);
export function endOf(text, pub) { // 文中的截止日；旧文章更新时摘要可能过时，只接受发布日之后 200 天内的日期
  const day0 = pub.slice(0, 10), y0 = +pub.slice(0, 4), out = [], ok = (y, m, d) => { const s = iso(y, m, d), n = (new Date(s) - new Date(day0)) / 864e5; if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && n >= 0 && n <= 200) out.push(s); };
  const re = /(?:through|thru|until|by|before|expires?|ends?|-|valid to)\s*(?:on\s*)?(?:(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?|([A-Z][a-z]{2,8})\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (20\d\d))?)/g;
  for (const x of text.matchAll(re)) { const m = x[1] ? +x[1] : MON.findIndex(n => n.startsWith(x[4].toLowerCase())) + 1, d = +(x[2] || x[5]), y = x[3] || x[6]; if (!m) continue; if (y) ok(+y < 100 ? 2000 + +y : +y, m, d); else { ok(y0, m, d); ok(y0 + 1, m, d); } }
  return out[0] || "";
}
const money = s => s ? +s.replace(/,/g, "") : undefined;
export function lead(title, desc, pub) {
  const t = title.replace(/\[[^\]]*\]\s*|^\([^)]*\)\s*/g, "").trim(), banks = banksOf(t);
  if (/\b(?:Q[1-4]|quarter(?:ly)?)\b/i.test(t) && /categor|5%|rotating/i.test(t) && /discover|freedom|dividend|5%|rotating/i.test(t)) return { kind: "quarter", banks };
  if (!banks.length || !/\b(?:offers?|ameri ?deals?|amex\/|chase\/|citi,)/i.test(t) && !/^[^:]{0,60}:.*\bback\b/i.test(t)) return null;
  if (/best posts|checking|savings|sign.?up|welcome|referral|retention|brokerage|mortgage|transfer bonus|annual fee|offering|spending offers|\d{2},?\d{3}|\d+k\b|points?\b|miles\b/i.test(t)) return null;
  const m = "\\$([\\d,]+(?:\\.\\d+)?)", g = re => money((t.match(new RegExp(re, "i")) || [])[1]);
  const cap = g(`up to ${m}`) ?? g(`${m}(?: cash ?back)? max`), noCap = t.replace(/up to \$[\d,.]+(?:[^,;]*back)?/gi, " ").replace(/\(?\$[\d,.]+(?: cash ?back)? max\)?/gi, " "), h = re => money((noCap.match(new RegExp(re, "i")) || [])[1]);
  const pct = t.match(/(?:\d+(?:\.\d+)?\s*-\s*)?(\d+(?:\.\d+)?)%/), range = /\d\s*-\s*\d+(?:\.\d+)?%/.test(t), min = h(`spend(?:ing)? ${m}`) ?? h(`(?:on|off) ${m}`), fixed = pct ? undefined : h(`(?:get|receive|earn|save) ${m}`) ?? h(`${m}(?: statement credit| cash ?back| back| off)`);
  if (!pct && !(fixed > 0)) return null;
  // 商家名：先试 “at X”，再试冒号后、数字前的一段
  let who = (t.match(/\b(?:back|off|credit)\b.*?\b(?:at|on|with)\s+(?!\$)([^(,;]+)/i) || [])[1] || (t.match(/:\s*(?!\s|(?:get|spend|earn|save)\b|\$|\d)([^,(]+?)\s*(?:,|\$|\d+%|$)/i) || [])[1] || (t.match(/offers?:?\s+(?!(?:get|spend|earn|save)\b|\$|\d)([^,($]+?)\s+\$/i) || [])[1] || (t.match(/\d(?:%|x)\s+(?:back\s+)?at\s+([^(,;]+)/i) || [])[1] || (t.match(/^([^:$%]{2,50}?)\s+(?:amex|chase|citi|capital one|bofa|wells fargo)\s+offers?\s*:/i) || [])[1] || "";
  who = who.replace(/\s+(?:via|through|with)\s.*$/i, "").replace(/\s*\b(?:when you spend|spend|up to|select|purchases?)\b.*$/i, "").replace(/\s+&\s+/g, ", ").trim(); if (who.length > 60) who = "";
  return { kind: "offer", banks, merchants: who, type: pct ? "percent" : "fixed", rate: pct && !range ? +pct[1] : undefined, fixed, minSpend: min, maxBack: pct ? cap : undefined, end: endOf(title, pub) || endOf(desc, pub), targeted: /targeted/i.test(title) };
}
export function parseFeed(xml, srcName) {
  if (!/<rss|<feed/i.test(xml)) throw new Error("不是订阅源"); const out = [];
  for (const [, b] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const tag = n => (b.match(new RegExp(`<${n}\\b[^>]*>([\\s\\S]*?)</${n}>`, "i")) || [])[1] || "", title = plain(tag("title")), src = plain(tag("link")), at = new Date(plain(tag("pubDate"))); if (!title || !/^https:\/\//.test(src) || isNaN(at)) continue;
    const L = lead(title, plain(tag("description")), at.toISOString()); if (L) out.push({ ...L, title: title.slice(0, 200), src, srcName, at: at.toISOString().slice(0, 10) });
  }
  return out;
}

/* ---------- Chase 官方公告 → 季度规则（写得清楚才收） ---------- */
const CAT = [[/^(?:select )?(?:grocery stores?|groceries|supermarkets?)$/, "超市"], [/^(?:restaurants?|dining)$/, "餐饮"], [/^gas(?: stations?)?$/, "加油"], [/^(?:ev|electric vehicle) charging(?: stations?)?$/, "@EVgo, ChargePoint"], [/^(?:public )?transit$|^public transportation$/, "公共交通"], [/^(?:top |select )?(?:live )?entertainment$/, "娱乐"], [/^(?:top |select )?streaming(?: services?)?$/, "流媒体"], [/^drug ?stores?$/, "药店"], [/^home improvement(?: stores?)?$/, "家装"], [/^department stores?$/, "百货"], [/^wholesale clubs?$/, "批发会员店"], [/^(?:select )?utilities$/, "水电网"], [/^hotels?$|^travel$/, "旅行"], [/^(amazon(?:\.com)?|walmart|target|paypal|whole foods(?: market)?|lowe's|norwegian cruise line|mcdonald's|american red cross|united way)$/, "@"]];
const START = ["01-01", "04-01", "07-01", "10-01"], END = ["03-31", "06-30", "09-30", "12-31"];
export function chase(html, src, q, y) {
  const t = plain(html), heads = [...html.matchAll(/<(title|h1)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(x => plain(x[2]).replace(/\s*\|.*$/, "")), Q = `(?:Q${q}|the \\w+ quarter of) ${y}`;
  const m = heads.map(h => h.match(new RegExp(`Announces ${Q} 5% Cash Back Categories: (.{3,200})$`, "i"))).find(Boolean) || t.match(new RegExp(`Offers 5% Cash Back on (.{3,200}?) in ${Q}`, "i")); if (!m) throw Object.assign(new Error("公告标题不是预期的写法"), { early: true });
  const cats = [], shops = [], zh = []; for (const raw of m[1].toLowerCase().split(/\s*(?:,\s*and\s|,|\band\b|&)\s*/).filter(Boolean)) { const hit = CAT.find(([re]) => re.test(raw.replace(/\s+(?:donations?|purchases)$/, "").trim())); if (!hit) throw new Error("有不认识的类别：" + raw.slice(0, 40)); if (hit[1][0] !== "@") { if (!cats.includes(hit[1])) cats.push(hit[1]); zh.push(hit[1]); } else { const n = hit[1].slice(1) || raw.replace(/\s+(?:donations?|purchases)$/, "").trim().replace(/\b\w/g, c => c.toUpperCase()).replace(/'S\b/, "'s"); shops.push(n); zh.push(hit[1].length > 1 ? "充电站" : n); } }
  if (!cats.length && !shops.length) throw new Error("没有读到类别"); const cap = (t.match(/up to \$([\d,]+)/i) || [])[1]; if (money(cap) !== 1500) throw new Error("消费上限和往常不同");
  const a = t.match(/activat[^.]{0,160}?(?:through|by|until) ([A-Z][a-z]+) (\d{1,2})(?:st|nd|rd|th)?,? (20\d\d)/i) || t.match(/until ([A-Z][a-z]+) (\d{1,2})(?:st|nd|rd|th)?,? (20\d\d),? to activate/i), mon = a ? MON.indexOf(a[1].toLowerCase()) + 1 : 0, start = `${y}-${START[q - 1]}`, end = `${y}-${END[q - 1]}`, by = mon ? iso(+a[3], mon, +a[2]) : undefined;
  return { key: `chase-${y}q${q}`, tpl: ["cff", "cf"], name: `第${"一二三四"[q - 1]}季：${[...new Set(zh)].join("、")}`, cats, merchants: shops.join(", "), exclude: cats.includes("超市") ? "Walmart, Target" : "", rate: 4, mode: "add", cap: 1500, start, end, ...(by && by >= start && by <= end ? { actBy: by } : {}), note: "共 5%。自动读自 Chase 公告，细则以公告为准。", src, srcName: "Chase" };
}

/* ---------- 运行 ---------- */
async function get(u) { const r = await fetch(u, { headers: { "user-agent": UA, accept: "text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.5" }, redirect: "follow", signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Object.assign(new Error("网站返回 " + r.status), { status: r.status }); return (await r.text()).slice(0, 5e6); }
export async function run(old, now = new Date(), load = get) {
  const today = now.toISOString().slice(0, 10), ago = n => new Date(now - n * 864e5).toISOString().slice(0, 10), st = [], leads = new Map((old.leads || []).map(l => [l.src, l])), qs = new Map((old.quarters || []).map(q => [q.key, q]));
  for (const [name, u] of FEEDS) try { const L = parseFeed(await load(u), name); for (const l of L) leads.set(l.src, l); st.push({ name, ok: true, at: now.toISOString() }); } catch (e) { st.push({ name, ok: false, at: (old.status || []).find(s => s.name === name)?.at || "", why: String(e.message || e).slice(0, 80) }); }
  let q = Math.floor(now.getUTCMonth() / 3) + 1, y = now.getUTCFullYear(), note = "", ok = true;
  for (let i = 0; i < 2; i++) { const key = `chase-${y}q${q}`; if (!qs.has(key)) { const src = `https://media.chase.com/news/chase-freedom-${y}-q${q}-categories`; try { qs.set(key, { ...chase(await load(src), src, q, y), checked: today }); } catch (e) { const far = new Date(`${y}-${START[q - 1]}`) - now > 10 * 864e5; if (e.status !== 404 && !(e.early && far)) { ok = false; note = String(e.message || e).slice(0, 80); } } } if (++q > 4) { q = 1; y++; } }
  st.push({ name: "Chase 季度公告", ok, at: ok ? now.toISOString() : (old.status || []).find(s => s.name === "Chase 季度公告")?.at || "", ...(note ? { why: note } : {}) });
  return { v: 1, at: now.toISOString(), status: st, quarters: [...qs.values()].filter(x => x.end >= ago(1)), leads: [...leads.values()].filter(l => l.kind === "quarter" ? l.at >= ago(100) : l.end ? l.end >= today : l.at >= ago(30)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 80) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let old = {}; try { if (existsSync("live.json")) old = JSON.parse(readFileSync("live.json", "utf8")); } catch { }
  const r = await run(old); writeFileSync("live.json", JSON.stringify(r, null, 1) + "\n"); for (const s of r.status) console.log(s.ok ? "成功" : "没读到", s.name, s.why || ""); console.log(`线索 ${r.leads.length} 条，季度规则 ${r.quarters.length} 条`);
  if (r.status.every(s => !s.ok)) process.exitCode = 1;
}
