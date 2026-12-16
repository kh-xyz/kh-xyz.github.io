# Blog publishing

Choose **Image…** or paste a PNG, JPEG or WebP screenshot into the Markdown field. Change the alt text inside the brackets. Drag the preview corner to change width without stretching. The arrow keys adjust the focused handle. Readers can tap to enlarge. At phone widths, images set to 60% or more fill the column.

Images stay in browser storage until publication. Published files live in `media/` and share one commit with the post. Deleting a post leaves the images in the repository. Input limit 20 MiB, output up to 2560 pixels on the long side, 3 MB per converted image and up to 12 new images totalling 8 MB per publication.

Open [Blog](https://kh-xyz.github.io/Blog.html) and choose **Sign in with GitHub**. Author controls appear after sign-in. Choose **New post** or **Edit post**. Preview works while typing. The editor saves one draft per post and one new draft in this browser profile. Clearing site data removes drafts. Keep a separate copy of important work.

- Markdown headings and paragraphs, inline `\(x\)`, displayed `\[x\]`, dollar delimiters, aligned equations and AMS commutative diagrams are supported. Keep each display together without blank lines. Shortcuts include `\RR`, `\CC`, `\ZZ` and `\NN`.
- **Publish** and **Delete post** commit to the public repository. Signed-in views read GitHub directly. Visitors see changes when Pages finishes deploying. Keep the archive under 1 MB. Earlier versions remain in Git.
- The Worker checks the GitHub account ID, restricts operations to posts.json and binds the encrypted session to the requesting origin. The session survives reloads and navigation in this tab for up to eight hours. Sign out removes the tab's ticket. To invalidate all outstanding sessions, revoke the App authorization on GitHub. No third-party cookies are required.
- The GitHub App needs Contents read and write on this repository only. Keep CLIENT_ID and CLIENT_SECRET configured in Cloudflare, with CLIENT_SECRET encrypted. Never put secrets into this repository.
- Deploy [worker.mjs](worker.mjs) to the existing kalle-blog-auth Worker. Keep exact GitHub App redirects for /editor.html at both site origins. Production uses main. [Staging](https://kalle-blog-auth.kalle-aleksis-heinonen.workers.dev/Blog.html) serves the frontend commit pinned in the Worker and writes to cms-test. Update the pin when testing new frontend commits. Test posts are public. Keep cms-test out of production.
- [Original website](https://github.com/kh-xyz/kh-xyz.github.io/tree/771ab8647bb70f691a99b7e37e77400295287e95) before migration. Restore just Blog.html from that commit to revert the reader. Revert individual post commits to undo publication.
