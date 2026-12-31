const DEFAULT_ENTRIES = [
  { name: '桜夜の剣客', weapon: '桜名刀', score: 112400, kills: 164, max1s: 45, rank: '極', comment: '満月桜斬と紫二段打ちが爽快！' },
  { name: '鬼斬り源太', weapon: '鬼金棒', score: 94600, kills: 142, max1s: 52, rank: '秀', comment: '着地余波で密集編隊を一掃するのが最高' },
  { name: '月影の巫女', weapon: '破魔弓', score: 82400, kills: 126, max1s: 38, rank: '秀', comment: '破魔矢からの連射滅却が強い' },
  { name: '鳴神の陣八', weapon: '雷籠手', score: 74800, kills: 115, max1s: 41, rank: '秀', comment: '霊気満タンの鳴神掌が気持ちいい' },
  { name: '見習い陰陽師', weapon: '鬼金棒', score: 45200, kills: 79, max1s: 24, rank: '優', comment: 'まずは白狐の社と稽古から！' },
];

const KV_KEY = 'sakura_duel_top_v1';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/leaderboard') {
      const headers = {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      };

      if (request.method === 'GET') {
        let entries = DEFAULT_ENTRIES;
        try {
          const raw = env.LEADERBOARD_KV ? await env.LEADERBOARD_KV.get(KV_KEY) : null;
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) entries = parsed;
          }
        } catch {
          // fall back to default entries
        }
        return new Response(JSON.stringify({ entries }), { status: 200, headers });
      }

      if (request.method === 'POST') {
        try {
          const body = await request.json();
          const name = String(body.name || '名もなき剣士').trim().slice(0, 16) || '名もなき剣士';
          const weapon = String(body.weapon || '鬼金棒').trim().slice(0, 12);
          const comment = String(body.comment || '').trim().slice(0, 32);
          const rank = String(body.rank || '優').trim().slice(0, 4);
          const score = Math.max(0, Math.min(99999999, Math.floor(Number(body.score) || 0)));
          const kills = Math.max(0, Math.min(99999, Math.floor(Number(body.kills) || 0)));
          const max1s = Math.max(0, Math.min(999, Math.floor(Number(body.max1s) || 0)));

          let entries = [...DEFAULT_ENTRIES];
          if (env.LEADERBOARD_KV) {
            const raw = await env.LEADERBOARD_KV.get(KV_KEY);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) entries = parsed;
            }
          }

          entries.push({
            name,
            weapon,
            score,
            kills,
            max1s,
            rank,
            comment,
            createdAt: new Date().toISOString(),
          });
          entries.sort((a, b) => (b.score || 0) - (a.score || 0));
          entries = entries.slice(0, 50);

          if (env.LEADERBOARD_KV) {
            await env.LEADERBOARD_KV.put(KV_KEY, JSON.stringify(entries));
          }

          return new Response(JSON.stringify({ ok: true, entries: entries.slice(0, 20) }), {
            status: 200,
            headers,
          });
        } catch {
          return new Response(JSON.stringify({ ok: false, error: 'Invalid payload' }), {
            status: 400,
            headers,
          });
        }
      }

      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
    }

    // Serve Vite static assets via Cloudflare Assets binding
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not found', { status: 404 });
  },
};
