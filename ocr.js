// 本机识别：引擎与语言数据都来自本应用自带的 ocr/ 文件，图片不会离开浏览器。
(function (g) {
  let eng = null, engLang = "";
  const abs = p => new URL(p, document.baseURI).href;
  const load = p => new Promise((ok, no) => { const s = document.createElement("script"); s.src = abs(p); s.onload = ok; s.onerror = () => no(new Error("识别组件没有加载成功:" + p)); document.head.append(s); });
  const bytes = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function engine(zh, say) {
    const want = zh ? "eng+chi" : "eng"; if (eng && engLang === want) return eng;
    if (eng) { await eng.terminate(); eng = null; }
    say("正在加载识别组件(首次约 8 MB)…");
    if (!g.Tesseract) await load("tesseract.min.js");
    g.OCRDATA ||= {}; if (!g.OCRDATA.eng) await load("eng.js"); if (zh && !g.OCRDATA.chi_sim) await load("chi_sim.js");
    const langs = [{ code: "eng", data: bytes(g.OCRDATA.eng) }]; if (zh) langs.push({ code: "chi_sim", data: bytes(g.OCRDATA.chi_sim) });
    const make = blob => g.Tesseract.createWorker(langs, 1, { workerPath: abs("worker.min.js"), corePath: abs("tesseract-core-lstm.wasm.js"), workerBlobURL: blob, cacheMethod: "none", gzip: true, logger: m => { if (m.status === "recognizing text") say("识别中 " + Math.round(m.progress * 100) + "%"); }, errorHandler: () => { } });
    const limit = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("识别组件启动超时")), 60000))]);
    try { eng = await limit(make(true)); } catch (e) { eng = await limit(make(false)); }
    engLang = want; return eng;
  }
  async function canvas(file, keep) {
    const url = URL.createObjectURL(file), im = new Image();
    try { await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error("无法打开这张图片，请换成 JPG 或 PNG")); im.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const w = im.naturalWidth, h = im.naturalHeight; let k = w < 1100 ? Math.min(2.5, 1600 / w) : w > 2200 ? 2200 / w : 1; if (w * h * k * k > 14e6) k = Math.sqrt(14e6 / w / h);
    const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    if (keep) { const o = c.raw = document.createElement("canvas"); o.width = c.width; o.height = c.height; o.getContext("2d", { willReadFrequently: true }).drawImage(c, 0, 0); }
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data; let t = 0; const H = new Uint32Array(256);
    for (let i = 0; i < a.length; i += 4) { const v = (a[i] * 77 + a[i + 1] * 150 + a[i + 2] * 29) >> 8; a[i] = v; H[v]++; t += v; }
    const N = a.length / 4, inv = t / N < 110; let lo = 0, hi = 255, s = 0; while (s < N * .01) s += H[lo++]; s = 0; while (s < N * .01) s += H[hi--]; const r = 255 / Math.max(40, hi - lo);
    for (let i = 0; i < a.length; i += 4) { let v = Math.max(0, Math.min(255, (a[i] - lo) * r)); if (inv) v = 255 - v; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  }
  const boxes = d => (d.words || []).map(w => ({ text: w.text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 }));
  /* 只有 logo 的格子 */
  const crop = (src, x, y, w, h, k) => { const o = document.createElement("canvas"); o.width = Math.max(8, Math.round(w * k)); o.height = Math.max(8, Math.round(h * k)); const t = o.getContext("2d", { willReadFrequently: true }); t.fillStyle = "#fff"; t.fillRect(0, 0, o.width, o.height); t.imageSmoothingQuality = "high"; t.drawImage(src, x, y, w, h, 0, 0, o.width, o.height); return o; };
  function trim(cv) { // 去掉四周空白，得到 logo 的范围
    const { width: W, height: H } = cv, a = cv.getContext("2d").getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (a[i] + a[i + 1] + a[i + 2] < 690) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return x1 - x0 > 12 && y1 - y0 > 8 ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : null;
  }
  function sign(cv, b) { // logo 的指纹：缩成 16x8 的明暗图，用来下次认出同一个 logo
    const s = crop(cv, b[0], b[1], b[2], b[3], 1), t = document.createElement("canvas"); t.width = 16; t.height = 8; const x = t.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, 16, 8); const a = x.getImageData(0, 0, 16, 8).data; let h = ""; for (let i = 0; i < a.length; i += 4) h += Math.min(15, (a[i] * 77 + a[i + 1] * 150 + a[i + 2] * 29) >> 12).toString(16); return (b[2] / b[3]).toFixed(2) + ":" + h;
  }
  const alike = (p, q) => { const [a, x] = p.split(":"), [b, y] = q.split(":"); if (!x || !y || x.length !== y.length || Math.abs(a / b - 1) > .12) return 99; let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(parseInt(x[i], 16) - parseInt(y[i], 16)); return s / x.length; };
  g.LOGOS = {"1.01:ffeb75333357befffa433444444334ae83335989989533384333444444753334434799a978a984348333699aaaa84338ea433333333334aeffeb75333347aeff":"GiftCards.com","2.07:fffffffeedeffffffffffffecedffffffffffffecddfffffdcffffcfecdefffdaecabb8bbb9abac9aea7aa8988b98a7abca9cc9babc9ab9affedfdfedfddfdff":"Cumberland Farms","5.95:fffffdffdfeefdaeeeeedbeeceedfacdabababdbbbbae8ea998cbbd9b9abe8f8aa9edccac9add8f8b99fdda9c9ace8eaabafeccbcbcaeacddddfeeededddfdae":"Sam's Club","2.68:fffd648aa846dfffffe20cffffd02effffb02ffffff30affffe30bffffb03efffffe84588648efffffffffddddffffff47f7be57f4fd7f7626f65e35f2ec6fa9":"Oakley","4.78:c59fffffffffffff9b7e9caeadac9a9a8bae7c7eab996a9b96ee9e9ecacb6bce96de9c8dabc87dcd8bae9bbbeb976acb9b7fccecfcab9adcd5afffffffffffff":"Target","5.26:fffffffd999fffffeecedcdbaa8efdeecb5b8689aa7aeadaa93a57a9a989c9b9873a59dad88aaaab654959ebe88b99ad544639ebe889babd665639ebe988c8bd":"AT&T Fiber","5.55:7c8eeeeefefefeee588f999ad9b9e8ab368f3434a373d546223f4a857353d568311f49955433c59a621f68935522a7cb675f8cbaa877a8dc6b8fcfdfeddcdcee":"Stanley","6.54:dcdeeebeeeddeeeebcccdcbcdeccdddcaabaaa9baabaa999d8dcab8db9e9b78ad8dcbc8db8e9b7abbabbbd8ea7ca99abcdbbdecfa8bebddceeddffef9adfdeee":"Bloomingdale's","2.69:87aaffffffffffffdadaceeedfcdccdef9caabdaabcb8dabf9e9c8bab8ba9ac8f9eac9adb8abbabafbfdeedfeddedeeeffffffeffffeffffffffedceededefff":"Panera Bread","3.05:f978ffffffffffffdcbcbffac88b7c88da98afe2b6977a68bedb9fb8bae83daddbaaaf757ae638adccc99f6b4ae667adedcbcfcfbdfb8adefcabffffffffffff":"AT&T","1.00:fffd97555579dffffd655555555556dfc55555555555555c79b79bdcb9bd8a9789c9bbbbcec8bea8d77677788777677dfd877777777778dffffdb988889bdfff":"HSN","1.94:33333333333333333333333333333333335665433333333333788899898887333337998789765333333566766776533333333333333333333333333333333333":"Office Depot OfficeMax","2.91:44544545ffffffff45554546ffffffff333963389559667601043203211321210115540111331014003a32011155101702031201111210110311211230042121":"Nordstrom Rack","8.91:b9cbbefa7ecdadfbd9cdbffc8fdaccfde8cdaffd7ff8dcfdc8dbaefd7ef8ccfbb8ecaefb7ef89dfcd9eeaffd8ff9bdfdf9cdafff8fdbddedf9bcbeff8eaedddb":"Free People","3.07:9ddddcbdcdbeebddccdbfeccecaeeaebeddcfeccecaddcddffdedfdedededeedfffdeeeeeeeeeffffffdddddbcbebefffffbdccfbcbfbffffffcccbeabbebfff":"Victoria's Secret","5.89:6fffee8fffffffff8ecddc9cecfcdecc7b77a986b6e789767898767988dc77b99898767a78bc77ca6b67997ba59789dbceccddced6dbddeeffffffffe7ffffff":"Booking.com","4.80:9deaffafffffffffcdbbecbdefeefffedbcbaac99dbbebedb8dab8b989a9a7bc97a9a88977a976abdcdccc8cbbdccbcbfffffe9ffffffffffffffdbfffffffff":"Walgreens","1.56:fffffffe935effffffffffe60018fffffffffecc2001bffffffea32a91003dfffffb1002c50007fffebc60005b30019fa415c30019a1002c40018a1002b70015":"adidas"}; // 事先教会的几个标志，只存指纹
  const known = () => { let m = {}; try { m = JSON.parse(localStorage.getItem("logos") || "{}"); } catch { } return { ...(g.LOGOS || {}), ...m }; };
  const recall = sg => { let best = null; for (const [k, n] of Object.entries(known())) { const d = alike(k, sg); if (d < 1.1 && (!best || d < best.d)) best = { n, d }; } return best ? best.n : ""; };
  const learn = (sg, n) => { if (!sg || !n) return; try { const m = JSON.parse(localStorage.getItem("logos") || "{}"); m[sg] = n.slice(0, 80); const K = Object.keys(m); while (K.length > 300) delete m[K.shift()]; localStorage.setItem("logos", JSON.stringify(m)); } catch { } };
  async function logoTiles(c, T, run, reads) {
    const W = c.width, ys = [...new Set(T.map(t => Math.round(t.cy)))].sort((a, b) => a - b), gaps = ys.slice(1).map((y, i) => y - ys[i]).filter(v => v > W * .2), pitch = gaps.length ? Math.min(...gaps) : W * .415, out = [];
    for (const t of T.sort((a, b) => Math.abs(a.cy - b.cy) < t0(a) ? a.x0 - b.x0 : a.cy - b.cy)) { const cx = (t.x0 + t.x1) / 2, half = cx < W / 2 ? [W * .03, W * .467] : [W * .533, W * .967], top = Math.max(0, t.cy - Math.min(pitch * .73, W * .31)), bot = t.py - t.h * .95; if (bot - top < t.h) continue;
      const raw = crop(c.raw, half[0], top, half[1] - half[0], bot - top, 1), b = trim(raw); let name = "", sg = "", img = "";
      if (b) { sg = sign(raw, b); name = recall(sg); const p = 8, th = crop(raw, b[0] - p, b[1] - p, b[2] + 2 * p, b[3] + 2 * p, Math.min(1, 320 / b[2])); img = th.toDataURL("image/jpeg", .8);
        if (!name) { const k = Math.min(3, Math.max(1, 620 / b[2])), G = crop(c, half[0] + b[0] - 14, top + b[1] - 14, b[2] + 28, b[3] + 28, k); for (const m of ["6", "7", "11"]) { name = g.Engine.shopOf((await run(G, m)).text || ""); if (name) break; } } }
      // 数字读三遍，多数一致才算数
      const val = s => { const m = String(s).match(/(\$)?(\d[\d,]*(?:\.\d+)?)(%)?/); return m && (m[1] || m[3]) ? (m[1] ? "$" : "") + m[2].replace(/,/g, "") + (m[3] ? "%" : "") : ""; }, near = R => R.filter(w => Math.abs((w.y0 + w.y1) / 2 - t.cy) < t.h && w.x0 > t.x0 - t.h * 2 && w.x1 < t.x1 + t.h * 2).map(w => val(w.text)).find(Boolean) || "";
      const own = val(t.words.map(w => w.text).join(" ")), line = crop(c, t.x0 - t.h, t.cy - t.h, t.x1 - t.x0 + 2 * t.h, 2 * t.h, 2), votes = [own, ...reads.map(near), val((await run(line, "7")).text)].filter(Boolean), cnt = v => votes.filter(x => x === v).length, v = [...new Set(votes)].sort((a, b) => cnt(b) - cnt(a) || b.length - a.length)[0], upto = /up\s*to/i.test(t.words.map(w => w.text).join(" ")), n = parseFloat(v.replace(/[$%]/g, ""));
      const fixed = v[0] === "$"; out.push({ merchants: name, type: fixed ? "fixed" : "percent", ...(fixed ? { fixed: upto ? "" : n } : { rate: n }), where: g.Engine.placeOf(t.place), end: "", img, sig: sg, hint: [upto ? `页面写的是“最高 ${v}”，实际可能更少${fixed ? "，看清条件后再填金额" : ""}` : "", new Set(votes).size > 1 && cnt(v) < 3 ? `返现数字没看清，请核对是不是 ${v}` : ""].filter(Boolean).join("；") }); }
    return out;
  }
  const t0 = a => a.h * 2;
  // 优惠列表：第一遍找出店名那一列，盖掉 logo 和箭头后再读一遍
  async function offers(file, say) {
    const c = await canvas(file, true), w = await engine(false, say), run = async (cv, m) => { await w.setParameters({ tessedit_pageseg_mode: m, preserve_interword_spaces: "1" }); return (await w.recognize(cv)).data; };
    const d = await run(c, "6"), E = g.Engine; let bx = boxes(d), e = null; const sparse = async cv => run(cv, "11");
    if (!E.columns(bx, c.width) || !E.grid(bx, c.width)) { e = boxes(await sparse(c)); if (E.grid(e, c.width) || !E.columns(bx, c.width)) bx = e; }
    const full = e || boxes(await sparse(c)), T = E.tiles(full, c.width) || E.tiles(bx, c.width); if (T) return { items: await logoTiles(c, T, run, [boxes(d), full]), text: "", conf: d.confidence, head: d.text };
    const mid = E.grid(bx, c.width), parts = mid ? [[0, mid], [mid, c.width]] : [[0, c.width]], out = [];
    for (const [a, b] of parts) { const W = bx.filter(v => (v.x0 + v.x1) / 2 >= a && (v.x0 + v.x1) / 2 < b), col = E.columns(W, c.width);
      const p = document.createElement("canvas"); p.width = Math.round(b - a); p.height = c.height; const x = p.getContext("2d"); x.drawImage(c, -a, 0); if (col && !mid) { const m = col.h * .35; x.fillStyle = "#fff"; x.fillRect(0, 0, Math.max(0, col.left - a - m), p.height); x.fillRect(col.right - a + m, 0, p.width, p.height); } else if (!mid) { out.push(E.offerRows(W)); continue; }
      out.push(E.offerRows(boxes(await sparse(p)))); }
    return { text: out.filter(Boolean).join("\n") || d.text, conf: d.confidence, head: d.text };
  }
  g.OCR = { offers, learn, async read(file, zh, say) { const c = await canvas(file), w = await engine(zh, say); await w.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" }); const r = await w.recognize(c); return { text: r.data.text, conf: r.data.confidence }; } };
})(self);
