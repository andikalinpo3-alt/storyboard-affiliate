// Vercel Serverless Function: GET /api/scrape?url=<link produk Tokopedia>
const ALLOWED = /(^|\.)tokopedia\.com$/;
const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";

const decode = (s = "") =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
   .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\\n/g, "\n").trim();

function meta(html, prop) {
  const a = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=(["'])((?:(?!\\1)[\\s\\S])*)\\1`, "i").exec(html);
  if (a) return decode(a[2]);
  const b = new RegExp(`<meta[^>]+content=(["'])((?:(?!\\1)[\\s\\S])*)\\1[^>]*(?:property|name)=["']${prop}["']`, "i").exec(html);
  return b ? decode(b[2]) : "";
}

function fromJsonLd(html) {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      const data = JSON.parse(m[1]);
      const list = Array.isArray(data) ? data : data["@graph"] || [data];
      const p = list.find((x) => x && x["@type"] === "Product");
      if (p) return { name: p.name || "", description: p.description || "", price: p.offers && (p.offers.price || p.offers.lowPrice || (p.offers[0] && p.offers[0].price)) || "" };
    } catch (_) {}
  }
  return null;
}

async function getHtml(start) {
  let url = start;
  for (let i = 0; i < 3; i++) {
    if (!ALLOWED.test(url.hostname)) throw new Error("Hanya link tokopedia.com yang didukung.");
    const r = await fetch(url, { redirect: "manual", headers: { "user-agent": UA, "accept-language": "id-ID,id;q=0.9" } });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { url = new URL(r.headers.get("location"), url); continue; }
    if (!r.ok) throw new Error("Tokopedia menolak akses (status " + r.status + ").");
    return r.text();
  }
  throw new Error("Terlalu banyak pengalihan.");
}

module.exports = async (req, res) => {
  let url;
  try { url = new URL(String(req.query.url || "")); } catch (_) { return res.status(400).json({ error: "Link tidak valid." }); }
  url.search = "";
  try {
    const html = await getHtml(url);
    const ld = fromJsonLd(html) || {};
    const name = ld.name || meta(html, "og:title");
    const description = ld.description || meta(html, "og:description") || meta(html, "description");
    const price = ld.price || meta(html, "product:price:amount");
    if (!description) return res.status(200).json({ error: "Deskripsi tidak ditemukan di halaman. Tempel manual.", name });
    res.setHeader("Cache-Control", "s-maxage=600");
    res.status(200).json({ name, description, price });
  } catch (e) {
    res.status(502).json({ error: e.message || "Gagal mengambil halaman." });
  }
};
