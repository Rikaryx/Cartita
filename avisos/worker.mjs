const message = "Se abrió la Cartita.";

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname !== "/visita") return new Response(null, {status: 404});

        const origin = request.headers.get("Origin");
        if (origin !== env.CARTITA_ORIGIN) return new Response(null, {status: 403});

        const headers = {"Access-Control-Allow-Origin": origin, "Vary": "Origin", "Cache-Control": "no-store"};
        if (request.method === "OPTIONS") {
            return new Response(null, {
                status: 204, headers: {...headers, "Access-Control-Allow-Methods": "POST"}
            });
        }
        if (request.method !== "POST") return new Response(null, {status: 405, headers});

        const webhook = env.DISCORD_WEBHOOK_URL;
        if (!webhook || !/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(webhook)) {
            return new Response(null, {status: 503, headers});
        }

        try {
            const result = await fetch(webhook, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({content: message, allowed_mentions: {parse: []}})
            });
            return new Response(null, {status: result.ok ? 204 : 502, headers});
        } catch {
            return new Response(null, {status: 502, headers});
        }
    }
};
