// Lets the existing Vercel-style handlers (req, res) run unchanged on Netlify.
export function adapt(handler) {
  return async (request) => {
    let body = {}
    if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
      const text = await request.text()
      try { body = text ? JSON.parse(text) : {} } catch { body = {} }
    }
    const headers = {}
    request.headers.forEach((v, k) => { headers[k] = v })
    const req = {
      method: request.method,
      headers,
      body,
      query: Object.fromEntries(new URL(request.url).searchParams),
    }
    return new Promise((resolve) => {
      let status = 200
      const extra = {}
      const res = {
        status(code) { status = code; return res },
        setHeader(k, v) { extra[k] = v; return res },
        json(obj) {
          resolve(new Response(JSON.stringify(obj), {
            status, headers: { 'content-type': 'application/json', ...extra },
          }))
        },
        send(t) { resolve(new Response(typeof t === 'string' ? t : JSON.stringify(t), { status, headers: extra })) },
        end() { resolve(new Response(null, { status, headers: extra })) },
      }
      Promise.resolve(handler(req, res)).catch((e) => {
        resolve(new Response(JSON.stringify({ error: e.message || 'Server error' }), {
          status: 500, headers: { 'content-type': 'application/json' },
        }))
      })
    })
  }
}
