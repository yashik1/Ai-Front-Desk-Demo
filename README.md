# AI Front Desk demo

A one-page demo that shows a small business what an AI front desk does. A customer chats or "calls" the AI. The AI answers from the business's own details, takes bookings, orders and messages, and hands urgent calls to a person. Each result lands in the owner's inbox, and the AI can write the owner a summary of the conversation.

## Files

- `index.html` is the whole page (setup panel, chat or phone call, owner's inbox).
- `api/chat.js` is the server function. It talks to the AI, so the API key never reaches the browser.
- `vercel.json` gives the function up to 60 seconds.

## Settings (Vercel, Project Settings, Environment Variables)

Set one AI key. Redeploy after you change a setting.

| Name | What it does |
| --- | --- |
| `GROQ_API_KEY` | Free tier from console.groq.com. Used first when set. |
| `ANTHROPIC_API_KEY` | Claude, paid credits from console.anthropic.com. Used when there is no Groq key. |
| `GROQ_MODEL` | Optional. Another Groq model (default `openai/gpt-oss-120b`). |
| `DEMO_PASSCODE` | Optional. When set, the link needs `?code=...` to use the AI. |

## Links for prospects

Add `?biz=` to open the page on one business type:

- `?biz=pizzeria` (the default, with an example conversation)
- `?biz=salon`
- `?biz=dental`
- `?biz=plumbing`
- `?biz=auto`
- `?biz=blank` (empty, to fill in a prospect's own details)

Phone mode reads replies aloud and takes speech input in browsers that support it (Chrome and Edge).

## Deploys

Vercel deploys each push to `main`. The site has no build step: Vercel serves `index.html` as a static file and runs `api/chat.js` as a Node function.
