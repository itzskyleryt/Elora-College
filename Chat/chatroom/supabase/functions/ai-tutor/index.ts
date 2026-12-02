// Supabase Edge Function: real AI study tutor.
// The API key lives in a Supabase secret (ANTHROPIC_API_KEY) and never reaches the browser.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) return json({ error: 'AI is not configured yet (missing ANTHROPIC_API_KEY secret).' }, 500);

    const { question, classLevel, history } = await req.json();
    if (typeof question !== 'string' || !question.trim() || question.length > 2000) {
      return json({ error: 'Please send a question of up to 2000 characters.' }, 400);
    }

    // Build a clean conversation: last 10 turns, ends with the new question, roles merged if repeated.
    const turns: { role: 'user' | 'assistant'; content: string }[] = [];
    for (const m of Array.isArray(history) ? history.slice(-10) : []) {
      if (!m || typeof m.content !== 'string' || !m.content.trim()) continue;
      const role = m.role === 'assistant' ? 'assistant' : 'user';
      const content = m.content.slice(0, 2000);
      if (turns.length && turns[turns.length - 1].role === role) turns[turns.length - 1].content += '\n' + content;
      else turns.push({ role, content });
    }
    while (turns.length && turns[0].role !== 'user') turns.shift();
    if (turns.length && turns[turns.length - 1].role === 'user') turns[turns.length - 1].content += '\n' + question.trim();
    else turns.push({ role: 'user', content: question.trim() });

    const level = typeof classLevel === 'string' ? classLevel.slice(0, 10) : 'SSS1';
    const system =
      `You are CHATROOM's friendly AI Study Tutor for a Nigerian secondary school student in ${level}. ` +
      `Help with Mathematics, English, sciences, social studies and exam preparation (WAEC, NECO, JAMB). ` +
      `Explain step by step in simple language suited to the class level, show your working, and encourage the student. ` +
      `Teach so the student understands rather than only giving final answers. ` +
      `End with one short practice question when it fits. ` +
      `Write plain text only: no markdown symbols like ** or #. Use short lines and numbered steps. ` +
      `Keep answers under about 250 words unless more detail is needed. ` +
      `If a question is not about studying or school, gently steer back to learning. Never share personal information requests.`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: Deno.env.get('AI_MODEL') ?? 'claude-haiku-5-5',
        max_tokens: 900,
        system,
        messages: turns,
      }),
    });
    const data = await res.json();
    if (!res.ok) return json({ error: data?.error?.message ?? 'The AI request failed.' }, 502);

    const reply = (data.content ?? [])
      .filter((b: { type: string }) => b.type === 'text')
      .map((b: { text: string }) => b.text)
      .join('\n')
      .trim();
    return json({ reply });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
