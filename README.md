# AI Front Desk

An AI receptionist for small businesses, in two parts:

1. **The demo page** (`/`) shows a prospect what an AI front desk does. Pick a kind of business, chat or "call" the AI, and watch bookings and urgent messages land in the owner's inbox.
2. **The chat bubble** goes on a real business's website. Visitors chat with the AI, which answers from that business's details. When it takes a booking, order or message, or something needs a person, it emails the owner.

## Files

| Path | What it is |
| --- | --- |
| `public/index.html` | The demo page |
| `public/widget.js` | The chat bubble script a business adds to its website |
| `public/preview.html` | Preview of the bubble on a sample page, plus the code to send the business |
| `clients/<id>.json` | One file per business: its details, colors and allowed websites |
| `clients/_template.json` | Copy this to add a business |
| `api/chat.js` | Talks to the AI (the API key never reaches the browser) |
| `api/frame.js` | The chat window that opens inside the bubble, at `/chat/<id>` |
| `lib/` | Shared code: business settings, owner emails, the chat window's HTML |

## Add a business

1. Copy `clients/_template.json` to `clients/<id>.json`. The `<id>` is short, lowercase, with dashes, e.g. `studio-nine`.
2. Fill in the details. Hours, services and policies can be lists of lines. The AI answers only from what's in this file, and offers to take a message for anything else.
3. Put the business's domain in `allowedDomains`, e.g. `["studionine.com"]`. A plain domain also allows `www.`. Use `"*.studionine.com"` for every subdomain. The bubble only appears on these websites (and on your preview page).
4. Push to GitHub. Vercel deploys in about a minute.
5. Open `/preview?b=<id>`. Try the chat, then copy the code and send it to the business. It goes on their website just before `</body>`, or in their site builder's custom code box:

   ```html
   <script src="https://ai-front-desk-demo-sigma.vercel.app/widget.js" data-business="studio-nine" async></script>
   ```

   Add `data-position="left"` to put the bubble in the bottom-left corner.

`/chat/<id>` is the same chat as a full page, for a business that just wants a "Chat with us" link.

To pause a business (for example, an unpaid account), set `"enabled": false` and push. The bubble disappears from their website.

**This repository is public.** Anything in `clients/` can be read by anyone, so only put in what's already public on the business's website. Owner email addresses go in Vercel settings, never in these files.

## Settings (Vercel, Project Settings, Environment Variables)

Redeploy after you change a setting.

| Name | What it does |
| --- | --- |
| `GROQ_API_KEY` | Free AI from console.groq.com. Used first when set. |
| `ANTHROPIC_API_KEY` | Claude, paid, from console.anthropic.com. Used when there's no Groq key. |
| `GROQ_MODEL` | Optional. Another Groq model (default `openai/gpt-oss-120b`). |
| `DEMO_PASSCODE` | Optional. When set, the demo page needs `?code=...`. The chat bubbles never do. |
| `RESEND_API_KEY` | Sends the owner emails, from resend.com. Without it, chats still work but nobody is emailed. |
| `ALERT_EMAIL_<ID>` | One business's owner email(s), comma separated. `<ID>` is the file name in capitals with underscores: `bella-forno` becomes `ALERT_EMAIL_BELLA_FORNO`. |
| `ALERT_EMAIL` | Email for businesses that don't have their own `ALERT_EMAIL_<ID>`. |
| `ALERT_FROM` | Who the emails come from, e.g. `Front Desk <alerts@yourdomain.com>`. Needs a domain you've verified in Resend. Until then, Resend only delivers to the email you signed up with. |

The preview page shows whether email alerts are on for each business.

## Limits

- Groq's free tier is shared by every business on this site and limits requests per minute and per day. It's fine for demos and a first client. Move to a paid key before several businesses go live.
- Long website text in `site` makes every message bigger and uses up the free tier faster.
- Vercel's free Hobby plan is for non-commercial use. Once businesses pay you for this, move the project to a paid plan.

## Demo page links

Add `?biz=` to open the demo on one kind of business: `pizzeria` (default, with an example conversation), `salon`, `dental`, `plumbing`, `auto`, or `blank` to fill in a prospect's own details. Phone mode reads replies aloud and takes speech in browsers that support it (Chrome and Edge).

## Deploys

Vercel deploys each push to `main`. There's no build step: Vercel serves `public/` as static files and runs `api/` as Node functions.
