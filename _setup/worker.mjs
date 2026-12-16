// Cloudflare Worker for the GitHub App authorization code exchange.
// The browser creates the PKCE challenge and checks the state on return.
const origin = 'https://kh-xyz.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
};

export default {
  async fetch(request, env) {
    if (request.headers.get('Origin') !== origin) return new Response(null, {status:403});
    if (request.method === 'OPTIONS') return new Response(null, {status:204, headers});
    if (request.method !== 'POST' || request.headers.get('Content-Type') !== 'application/json') {
      return new Response(null, {status:400, headers});
    }
    const fail = () => new Response(null, {status:403, headers});
    try {
      const {code, verifier} = await request.json();
      if (typeof code !== 'string' || !code || code.length > 256 ||
          typeof verifier !== 'string' || !/^[0-9a-f]{64}$/.test(verifier)) return fail();
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {Accept:'application/json','Content-Type':'application/json'},
        body: JSON.stringify({
          client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET,
          redirect_uri: origin + '/editor.html', code, code_verifier: verifier
        })
      });
      const {access_token} = await response.json();
      if (!response.ok || !access_token) return fail();
      const user = await fetch('https://api.github.com/user', {
        headers:{Authorization: 'Bearer ' + access_token, 'User-Agent':'kh-xyz-blog'}
      });
      if (!user.ok || (await user.json()).id !== 138437225) return fail();
      return Response.json({access_token}, {headers});
    } catch {
      return fail();
    }
  }
};
