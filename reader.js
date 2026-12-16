"use strict";

readPosts().then(posts => {
  const status = byId('status');
  if (!posts.length) {
    status.textContent = 'No posts yet.';
    return;
  }
  for (const post of posts) {
    const row = document.createElement('li');
    const date = document.createElement('time');
    date.dateTime = post.date;
    date.textContent = formatDate(post.date);
    const link = document.createElement('a');
    link.href = '?post=' + encodeURIComponent(post.id);
    link.textContent = post.title;
    row.append(date, link);
    byId('archive').append(row);
  }
  const id = new URLSearchParams(location.search).get('post');
  const post = id ? posts.find(p => p.id === id) : posts[0];
  if (!post) {
    status.textContent = 'Post not found. Choose an entry above.';
    return;
  }
  byId('archive').children[posts.indexOf(post)].lastChild.setAttribute('aria-current', 'page');
  document.title = post.title + ' · Kalle Heinonen';
  byId('edit').href = 'editor.html?post=' + encodeURIComponent(post.id);
  byId('edit').hidden = false;
  status.hidden = true;
  render(post);
}).catch(error => { byId('status').textContent = error.message; });
