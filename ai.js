// Vercel Serverless Function: GET /api/ai (status), POST /api/ai {prompt}
// Environment variables (Vercel > Settings > Environment Variables):
//   ANTHROPIC_API_KEY  (wajib)  kunci API Anthropic
//   APP_PASSWORD       (opsional) kata sandi agar orang lain tidak memakai kuota kamu
//   ANTHROPIC_MODEL    (opsional) default: claude-sonnet-5-5
module.exports = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  const pw = process.env.APP_PASSWORD || "";
  if (req.method === "GET") return res.status(200).json({ ready: !!key, protected: !!pw });
  if (req.method !== "POST") return res.status(405).json({ error: "Metode tidak didukung." });
  if (!key) return res.status(500).json({ error: "ANTHROPIC_API_KEY belum diatur di Vercel." });
  if (pw && req.headers["x-app-password"] !== pw) return res.status(401).json({ error: "Kata sandi salah." });
  const prompt = String((req.body && req.body.prompt) || "").slice(0, 6000);
  if (!prompt) return res.status(400).json({ error: "Prompt kosong." });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      signal: AbortSignal.timeout(55000),
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 1200,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: (d.error && d.error.message) || "Gagal memanggil Claude." });
    const text = (d.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
    res.status(200).json({ text });
  } catch (e) {
    res.status(502).json({ error: "Gagal terhubung ke Claude." });
  }
};
