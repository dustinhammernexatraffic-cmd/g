import "server-only";
import { marked } from "marked";

// Content is written by admins, but raw HTML is still turned into plain text so nothing unsafe can be pasted in.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const safeUrl = (u: string) => (/^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(u) ? u : "#");

marked.use({
  gfm: true,
  renderer: { html: ({ text }) => esc(text) },
  walkTokens: (t) => {
    if (t.type === "link" || t.type === "image") t.href = safeUrl(t.href);
  },
});

export const toHtml = (md: string) => marked.parse(md, { async: false });
