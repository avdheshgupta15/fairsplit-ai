# FairSplit: who had what, settled fairly

A student concept, not made by Splitwise. An AI helper for flatmates: say what you had from a shared bill, in any language, and it explains your side to the others. Nothing changes until people agree.

| File | Job |
|---|---|
| `index.html`, `style.css`, `app.js` | The screens |
| `money.js` | All the sums. The AI does none |
| `checks.js` | Checks the AI's answer: real names, real quotes, no made-up prices. Hides phone, card and UPI numbers |
| `api/ai.js` | The only file that talks to OpenAI, with the AI's rules |

**Setting on Vercel:** `OPENAI_API_KEY`. Optional: `OPENAI_MODEL`, `OPENAI_VOICE_MODEL`.

**Tests:** `node --test test/*.js`

What it never does: move money, remind anyone to pay, contact anyone, or change an amount by itself. Entries stay in the visitor's browser. Words, voice and bill photos are sent to OpenAI to be read.
