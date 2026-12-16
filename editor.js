"use strict";

// Optional GitHub App. See _setup/README.md. Never put secrets here.
const clientId = '';
const exchangeURL = '';
const repo = 'kh-xyz/kh-xyz.github.io';
const path = '/repos/' + repo + '/contents/posts.json';
const fields = ['title', 'date', 'body'];
const choose = byId('choose');
const body = byId('body');
let posts = [], original = null, token = '', timer, dirty = false, busy = false;
const message = text => { byId('message').textContent = text; };
const report = error => {
  message(error.message);
  byId('message').scrollIntoView({block:'nearest'});
};
const draftKey = () => 'kh.blog.v1:' + (original?.id || 'new');
function current() {
  return Object.fromEntries(fields.map(key => [key, byId(key).value]));
}
function preview() {
  const post = current();
  byId('count').textContent = (post.body.match(/\S+/g) || []).length + ' words';
  render(post);
}
function save() {
  if (!dirty) return true;
  try {
    localStorage.setItem(draftKey(), JSON.stringify({original, post: current()}));
    byId('saved').textContent = 'Draft saved in this browser';
    return true;
  } catch {
    byId('saved').textContent = 'Storage unavailable. Copy your work before leaving.';
    return false;
  }
}
function changed() {
  dirty = true;
  save();
  clearTimeout(timer);
  timer = setTimeout(preview, 280);
}
function select(id) {
  const found = posts.find(p => p.id === id);
  original = found || null;
  let draft;
  try { draft = JSON.parse(localStorage.getItem(draftKey())); } catch {}
  const now = new Date();
  const today = new Date(+now - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const post = draft?.post || found || {title:'', date:today, body:''};
  dirty = !!draft;
  if (draft) original = draft.original;
  for (const key of fields) byId(key).value = post[key];
  choose.value = found?.id || '';
  history.replaceState(null, '', location.pathname + (found ? '?post='+encodeURIComponent(id) : ''));
  byId('saved').textContent = draft ? 'Local draft restored' : found ? 'Published version' : 'Drafts save in this browser';
  byId('remove').hidden = !found;
  byId('publish').textContent = found ? 'Publish changes' : 'Publish';
  preview();
  body.scrollTop = byId('post').scrollTop = 0;
}
function options() {
  choose.replaceChildren(new Option('New post', ''));
  for (const post of posts.sort(latestFirst)) choose.add(new Option(post.title, post.id));
}
choose.onchange = () => {
  if (save()) select(choose.value);
  else choose.value = original?.id || '';
};
for (const key of fields) byId(key).oninput = changed;
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    save();
  }
});
window.onbeforeunload = e => {
  if (busy || (dirty && !save())) {
    e.preventDefault();
    e.returnValue = true;
  }
};
byId('discard').onclick = () => {
  if (dirty && !confirm('Discard this local draft?')) return;
  localStorage.removeItem(draftKey());
  select(choose.value);
};
const snippets = {
  heading: ['## ', 'Section', '\n'],
  inline: ['\\(', 'x', '\\)'],
  display: ['\\[\n', 'x', '\n\\]'],
  theorem: ['**Theorem.** *', 'Statement', '*\n'],
  proof: ['**Proof.** ', 'Argument', ' \\(\\square\\)\n'],
  link: ['[', 'text', '](https://)']
};
for (const button of document.querySelectorAll('[data-tool]')) button.onclick = () => {
  const tool = button.dataset.tool;
  const [before, fallback, after] = snippets[tool];
  const start = body.selectionStart;
  const end = body.selectionEnd;
  const selection = body.value.slice(start, end) || fallback;
  const block = !['link','inline'].includes(tool);
  const prefix = block && start && !body.value.slice(0,start).endsWith('\n\n') ? '\n\n' : '';
  const offset = start + prefix.length + before.length;
  body.focus();
  body.setRangeText(prefix + before + selection + after, start, end);
  body.setSelectionRange(offset, offset + selection.length);
  changed();
};

async function github(endpoint, credential, data) {
  const response = await fetch('https://api.github.com' + endpoint, {
    method: data ? 'PUT' : 'GET', cache: 'no-store', redirect: 'error',
    headers: { Authorization: 'Bearer ' + credential, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined
  });
  if (response.status === 401) throw Error('GitHub sign-in expired or invalid. Sign out and reconnect.');
  if (response.status === 409) throw Error('A newer commit exists. Review the latest version before retrying.');
  if (!response.ok) throw Error('GitHub returned ' + response.status + '. Check repository access and Contents permissions.');
  return response.json();
}
async function authenticate(credential) {
  const user = await github('/user', credential);
  if (user.id !== 138437225) throw Error('Only kh-xyz can publish on this site.');
  token = credential;
  byId('access').hidden = true;
  byId('login').textContent = 'Sign out · kh-xyz';
  message('Connected to GitHub. Publish commits to main.');
}
byId('connect').onsubmit = e => {
  e.preventDefault();
  const credential = byId('token').value.trim();
  byId('token').value = '';
  authenticate(credential).catch(report);
};

const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),
  b => b.toString(16).padStart(2,'0')).join('');
const callback = location.origin + location.pathname;
async function login() {
  if (callback !== 'https://kh-xyz.github.io/editor.html') {
    throw Error('Review mode. Sign-in and publishing are available only on the deployed website.');
  }
  if (token) {
    token = '';
    byId('login').textContent = 'Sign in with GitHub';
    message('Signed out.');
  } else if (clientId && exchangeURL) {
    if (!save()) return;
    const state = random(), verifier = random();
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const challenge = btoa(String.fromCharCode(...new Uint8Array(hash)))
      .replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
    sessionStorage.setItem('blog-login', JSON.stringify({state, verifier, id:choose.value}));
    location.assign('https://github.com/login/oauth/authorize?' + new URLSearchParams({
      client_id: clientId, redirect_uri: callback, state,
      code_challenge: challenge, code_challenge_method: 'S256'
    }));
  } else {
    byId('access').hidden = !byId('access').hidden;
    if (!byId('access').hidden) byId('token').focus();
  }
}
byId('login').onclick = () => login().catch(report);
window.addEventListener('pagehide', () => {
  token = '';
  byId('token').value = '';
  byId('login').textContent = 'Sign in with GitHub';
  byId('access').hidden = true;
  message('');
});

function encode(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n');
  if (bytes.length > 1000000) throw Error('The blog is near the GitHub API file limit. Split the archive before publishing.');
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
async function publish(remove) {
  if (busy) return;
  if (!token) {
    byId('access').hidden = true;
    await login();
    if (!clientId) message('Connect GitHub first, then press Publish or Delete again.');
    return;
  }
  if (!remove && !fields.every(k => byId(k).reportValidity() && byId(k).value.trim())) {
    throw Error('Enter a title, date and body.');
  }
  if (remove && (!original || !confirm('Delete “' + original.title + '” from the public blog and discard its local draft?'))) return;
  const post = current();
  post.title = post.title.trim();
  const action = remove ? 'Delete' : original ? 'Update' : 'Publish';
  const controls = document.querySelectorAll('input, textarea, select, button');
  busy = true;
  controls.forEach(el => el.disabled = true);
  try {
    message('Checking the latest GitHub version…');
    const file = await github(path + '?ref=main', token);
    if (!file.content) throw Error('Cannot read the latest posts. Nothing was changed.');
    const remote = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content), c => c.charCodeAt(0))));
    const id = original?.id || post.title.toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90) || random().slice(0,10);
    const latest = remote.find(p => p.id === id);
    if (!original && latest) throw Error('This title already has a post link. Choose a different title.');
    if (original && (!latest || fields.some(k => original[k] !== latest[k]))) {
      throw Error('This post changed on GitHub. Copy your draft, then reload and discard the old draft to review the latest post.');
    }
    const next = remote.filter(p => p.id !== id);
    if (!remove) next.unshift({ id, ...post });
    await github(path, token, {
      message: action + ' blog post: ' + (remove ? original.title : post.title),
      content: encode(next.sort(latestFirst)), sha:file.sha, branch:'main'
    });
    dirty = false;
    try { localStorage.removeItem(draftKey()); } catch {}
    posts = next;
    options();
    select(remove ? '' : id);
    message('Committed to GitHub. The public blog will update after GitHub Pages finishes building.');
    byId('message').scrollIntoView({block:'nearest'});
  } finally {
    busy = false;
    controls.forEach(el => el.disabled = false);
  }
}
byId('publish').onclick = () => publish(false).catch(report);
byId('remove').onclick = () => publish(true).catch(report);

async function start() {
  const query = new URLSearchParams(location.search);
  const returning = query.has('code') || query.has('error');
  const pending = returning && JSON.parse(sessionStorage.getItem('blog-login'));
  if (returning) {
    sessionStorage.removeItem('blog-login');
    history.replaceState(null, '', location.pathname);
  }
  const formControls = document.querySelectorAll('input, textarea, select, button');
  formControls.forEach(el => el.disabled = true);
  posts = await readPosts();
  options();
  select(pending?.id || query.get('post') || '');
  formControls.forEach(el => el.disabled = false);
  if (!returning) return;
  if (!exchangeURL || !pending || query.get('state') !== pending.state || !query.has('code')) {
    throw Error('GitHub login cancelled or invalid. Please try again.');
  }
  const response = await fetch(exchangeURL, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ code:query.get('code'), verifier:pending.verifier })
  });
  if (!response.ok) throw Error('GitHub login failed. Please try again.');
  await authenticate((await response.json()).access_token);
}
start().catch(report);
