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
  async function canvas(file) {
    const url = URL.createObjectURL(file), im = new Image();
    try { await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error("无法打开这张图片，请换成 JPG 或 PNG")); im.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const w = im.naturalWidth, h = im.naturalHeight; let k = w < 1100 ? Math.min(2.5, 1600 / w) : w > 2200 ? 2200 / w : 1; if (w * h * k * k > 14e6) k = Math.sqrt(14e6 / w / h);
    const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data; let t = 0; const H = new Uint32Array(256);
    for (let i = 0; i < a.length; i += 4) { const v = (a[i] * 77 + a[i + 1] * 150 + a[i + 2] * 29) >> 8; a[i] = v; H[v]++; t += v; }
    const N = a.length / 4, inv = t / N < 110; let lo = 0, hi = 255, s = 0; while (s < N * .01) s += H[lo++]; s = 0; while (s < N * .01) s += H[hi--]; const r = 255 / Math.max(40, hi - lo);
    for (let i = 0; i < a.length; i += 4) { let v = Math.max(0, Math.min(255, (a[i] - lo) * r)); if (inv) v = 255 - v; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  }
  const boxes = d => (d.words || []).map(w => ({ text: w.text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 }));
  // 优惠列表：第一遍找出店名那一列，盖掉 logo 和箭头后再读一遍
  async function offers(file, say) {
    const c = await canvas(file), w = await engine(false, say), run = async (cv, m) => { await w.setParameters({ tessedit_pageseg_mode: m, preserve_interword_spaces: "1" }); return (await w.recognize(cv)).data; };
    const d = await run(c, "6"), E = g.Engine; let bx = boxes(d), e = null; const sparse = async cv => run(cv, "11");
    if (!E.columns(bx, c.width) || !E.grid(bx, c.width)) { e = boxes(await sparse(c)); if (E.grid(e, c.width) || !E.columns(bx, c.width)) bx = e; }
    const mid = E.grid(bx, c.width), parts = mid ? [[0, mid], [mid, c.width]] : [[0, c.width]], out = [];
    for (const [a, b] of parts) { const W = bx.filter(v => (v.x0 + v.x1) / 2 >= a && (v.x0 + v.x1) / 2 < b), col = E.columns(W, c.width);
      const p = document.createElement("canvas"); p.width = Math.round(b - a); p.height = c.height; const x = p.getContext("2d"); x.drawImage(c, -a, 0); if (col && !mid) { const m = col.h * .35; x.fillStyle = "#fff"; x.fillRect(0, 0, Math.max(0, col.left - a - m), p.height); x.fillRect(col.right - a + m, 0, p.width, p.height); } else if (!mid) { out.push(E.offerRows(W)); continue; }
      out.push(E.offerRows(boxes(await sparse(p)))); }
    return { text: out.filter(Boolean).join("\n") || d.text, conf: d.confidence, head: d.text };
  }
  g.OCR = { offers, async read(file, zh, say) { const c = await canvas(file), w = await engine(zh, say); await w.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" }); const r = await w.recognize(c); return { text: r.data.text, conf: r.data.confidence }; } };
})(self);
