# Writing on kh-xyz.github.io

The existing homepage still links to `Blog.html`. The archive opens the latest article by default. Each entry also has a permanent link based on its initial title. Editing a title keeps that link.

## Review

From a checkout of this branch, run `python -m http.server 8000 --bind 127.0.0.1` and open [the blog](http://127.0.0.1:8000/Blog.html). Use **Write** for a blank post or **Edit post** for an existing one. Drafts and previews work without login. The reader needs JavaScript. Markdown and math rendering use jsDelivr.

## Publish after merging

The editor writes only to `posts.json` on `main`. Posts contain Markdown with TeX, stored in a single JSON file so a publication takes one commit. If the file approaches 1 MB, split the archive before adding more. An update checks the original article against GitHub and supplies the latest file SHA. Conflicting edits are rejected. Keep a copy of your draft before discarding it.

1. Open [the editor](https://kh-xyz.github.io/editor.html) on the deployed site. Use **Sign in with GitHub**.
2. With the default configuration, create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) on GitHub. Set an expiration, select only `kh-xyz/kh-xyz.github.io` and grant **Contents → Read and write**. Leave the other permissions at their defaults.
3. Enter it only in the live editor and click **Connect**. The editor checks your numeric GitHub account ID. The token can modify repository contents, so keep it private. Sign out to clear it from the editor. Revoke it on GitHub if needed.
4. Choose **Publish**. GitHub Pages may take a little time to update. **Delete post** also creates a commit. All committed versions are public.

## Enable the GitHub login redirect

This optional setup replaces the token prompt with the standard GitHub authorization screen.

1. [Register a GitHub App](https://github.com/settings/apps/new) for your account only. Use `https://kh-xyz.github.io/` as homepage and `https://kh-xyz.github.io/editor.html` as callback. Leave user token expiration enabled, disable webhooks and grant repository **Contents → Read and write**. Install it on just this repository.
2. Generate a client secret. In the Cloudflare dashboard create a Worker and paste the contents of [worker.mjs](worker.mjs). Set the Worker variable `CLIENT_ID` to the App client ID and add `CLIENT_SECRET` as an encrypted secret. Deploy the Worker. Never commit the secret.
3. At the top of [editor.js](../editor.js) set `clientId` to the public client ID and `exchangeURL` to the HTTPS Worker URL. Commit these two public values. The redirect and allowed origin are fixed to this site.
4. On the deployed editor choose **Sign in with GitHub** and authorize. The draft is restored on return. Press **Publish** to commit. Reconnect after reloading or when the short-lived token expires. The Worker discards refresh tokens.

## Writing

Use Markdown headings and paragraphs. Use the toolbar to wrap selected expressions. MathJax supports inline `\(x\)`, displayed `\[x\]`, dollar delimiters, aligned equations and AMS commutative diagrams. Shortcuts include `\RR`, `\CC`, `\ZZ` and `\NN`. Keep each display together without blank lines. Raw HTML is disabled.

One local draft per existing article plus one new post draft is saved per browser profile and origin. Anyone using that profile can read drafts. Clearing site data removes them. Keep a separate copy of important work.

## Restore

The original page is preserved at [771ab86](https://github.com/kh-xyz/kh-xyz.github.io/blob/771ab8647bb70f691a99b7e37e77400295287e95/Blog.html). To bring it back, restore just `Blog.html` from that commit on a branch and commit the change. To undo a publication, revert its commit on GitHub or with Git. Keep a copy of any newer work.
