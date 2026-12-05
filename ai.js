// Vercel Serverless Function: GET /api/ai (status), POST /api/ai {prompt}
// Kunci Gemini milik pengguna dikirim lewat header x-gemini-key. Tidak disimpan di server.
// Environment variable opsional: GEMINI_MODEL (default gemini-3.8-flash)
module.exports = async (req, res) => {
  if (req.method === "GET") return res.status(200).json({ ready: true });
  if (req.method !== "POST") return res.status(405).json({ error: "Metode tidak didukung." });
  const key = String(req.headers["x-gemini-key"] || "").trim();
  if (!key) return res.status(401).json({ error: "Isi kunci API Gemini dulu." });
  const prompt = String((req.body && req.body.prompt) || "").slice(0, 6000);
  if (!prompt) return res.status(400).json({ error: "Prompt kosong." });
  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(55000),
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 4096, temperature: 0.4 },
      }),
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : r.status === 400 || r.status === 403 ? 401 : 502).json({ error: (d.error && d.error.message) || "Gagal memanggil Gemini." });
    const parts = (d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts) || [];
    const text = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
    if (!text) return res.status(502).json({ error: "Gemini tidak memberi jawaban (mungkin diblokir filter)." });
    res.status(200).json({ text });
  } catch (e) {
    res.status(502).json({ error: "Gagal terhubung ke Gemini." });
  }
};
