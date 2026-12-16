"use strict";

const worker = 'https://kalle-blog-auth.kalle-aleksis-heinonen.workers.dev';
const production = 'https://kh-xyz.github.io';
const testing = location.origin === worker;
const clientId = 'Iv23liHLh7HVgY7hZDuy';
const sessionKey = 'kh.blog.session.2';
const snapshotKey = 'kh.blog.recent.2';
const loginLabel = 'Sign in with GitHub';
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),
  b => b.toString(16).padStart(2,'0')).join('');

function stored(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
let session = stored(sessionKey);
let notice = '';
if (testing) {
  const banner = document.createElement('div');
  banner.textContent = 'TEST · Public commits to cms-test only';
  banner.style.cssText = 'background:#5b3212;color:white;text-align:center;padding:8px';
  document.body.prepend(banner);
}
function displayAuth() {
  byId('login').textContent = session ? 'Sign out · kh-xyz' : loginLabel;
  if (byId('new')) {
    byId('new').hidden = !session;
    if (!session) byId('tools').hidden = true;
  }
}
function clearSession() {
  session = null;
  try { sessionStorage.removeItem(sessionKey); } catch {}
  displayAuth();
}
function expire() {
  clearSession();
  notice = 'Session expired. Sign in again before publishing.';
  byId('message').textContent = notice;
}
function scheduleExpiry() {
  if (!session) return;
  const left = session.expires - Date.now();
  if (left <= 0) expire();
  else setTimeout(scheduleExpiry, left);
}
scheduleExpiry();
displayAuth();
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

async function request(action, payload = {}) {
  const response = await fetch(worker + '/' + action, {
    method:'POST', cache:'no-store', credentials:'omit', redirect:'error',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ ...payload, session:session?.ticket })
  });
  const result = await response.json();
  if (response.status === 401 && action !== 'exchange') expire();
  if (!response.ok) throw Error(result.error || 'Could not reach GitHub. Try again.');
  return result;
}
async function signIn(id, reader) {
  if (location.origin !== production && !testing) throw Error('Sign in on the deployed website.');
  const state = random(), verifier = random();
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
  sessionStorage.setItem('blog-login', JSON.stringify({state, verifier, id, reader}));
  location.assign('https://github.com/login/oauth/authorize?' + new URLSearchParams({
    client_id: clientId, redirect_uri: location.origin + '/editor.html', state,
    code_challenge: challenge, code_challenge_method: 'S256'
  }));
}
async function finishLogin(query, pending) {
  sessionStorage.removeItem('blog-login');
  history.replaceState(null, '', location.pathname);
  if (!pending || query.get('state') !== pending.state || !query.has('code')) {
    throw Error('GitHub login cancelled or invalid. Please try again.');
  }
  const credentials = await request('exchange', {code:query.get('code'), verifier:pending.verifier});
  if (!credentials.ticket) throw Error('Login failed. Please try again.');
  sessionStorage.setItem(sessionKey, JSON.stringify(credentials));
  session = credentials;
  scheduleExpiry();
  displayAuth();
  notice = 'Signed in. Review your draft and press Publish to commit to ' + (testing ? 'cms-test.' : 'main.');
}
function recent() {
  const copy = stored(snapshotKey);
  return copy && Date.now() - copy.time < 30 * 60 * 1000 ? copy : null;
}
async function readPosts() {
  const copy = recent();
  if (session) {
    try {
      const file = await request('read');
      if (copy && copy.prior.includes(file.sha) && file.sha !== copy.sha) return copy.posts;
      return file.posts.sort(latestFirst);
    } catch (error) {
      notice = error.message + ' Showing a saved copy.';
    }
  }
  try {
    const response = await fetch('posts.json?t=' + Date.now(), {cache:'no-store'});
    if (response.ok) {
      const feed = (await response.json()).sort(latestFirst);
      if (!copy || JSON.stringify(feed) === JSON.stringify(copy.posts)) return feed;
    }
  } catch {}
  if (copy) return copy.posts;
  throw Error('Could not load posts. Reload the page to retry.');
}
async function commit(original, post) {
  if (!session) throw Error('Sign in to GitHub first. No changes were published.');
  if (typeof blogImages === 'undefined') throw Error('Reload the editor to finish updating. Nothing was published.');
  const images = await blogImages.attachments(post, original);
  const result = await request(images.length ? 'write-images' : 'write', {original, post, images});
  const copy = recent();
  const prior = [...(copy?.prior || []), result.previous].slice(-30);
  result.posts.sort(latestFirst);
  try {
    sessionStorage.setItem(snapshotKey, JSON.stringify({...result, prior, time:Date.now()}));
  } catch {}
  return result;
}
