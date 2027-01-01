# FairSplit: who had what, settled fairly

**Say what you had from a shared bill, in your own words. FairSplit works out a fair split and helps everyone agree on it.**

**[Open the live app](https://fairsplit-ai.vercel.app)** (no sign-in needed)

> Student concept for a product management project. Not made by Splitwise. All people, groups and bills are made up, and no real money is involved.

| 1. The bill | 2. Both sides, in one chat | 3. Any way to split |
|---|---|---|
| ![Bill details with the button "Not all mine?"](docs/bill.png) | ![Chat where the AI explains one side and shows a new split](docs/chat.png) | ![Split options with the AI tab](docs/split.png) |

## The problem

Three flatmates share groceries. One person pays and splits the bill equally. But one item was only for one person, so someone is charged for a thing they never had. They feel awkward saying it, so they wait, and the bill stays unpaid.

In our small survey of 30 people, **16 had doubted a shared amount**. The most common reason was being charged for something that wasn't theirs.

**The goal:** more shared bills fully settled within 7 days, because people agree on the amount sooner.

## An example

Aman pays ₹900 for movie snacks and splits it equally, so Ravi owes ₹300.

1. Ravi taps **Not all mine?** and types *"maine sirf cold drink piya tha"* (I only had a cold drink).
2. The AI understands it and shows a new split, with the reason for each share.
3. Ravi taps **Ask to recheck**. The AI explains Ravi's side to Aman and Sana, politely. If they don't agree, everyone sees each split with its amounts and taps the one they support. Nobody pays more without saying yes, and the person who added the bill decides last. If the AI asks "Did you have popcorn?", there is a third answer, **Only a bite**: it costs half of an equal share.
4. Aman and Sana tap **Agree**, or tell their own side.
5. Only then does the amount change.
6. After tapping **Agree**, each person is asked **Did this split feel fair?** Only they see their answer. If someone says no, they can tell their side again.

## What it can do

- **Understand messy words**, typed or spoken, in English, Hindi, Hinglish and other languages.
- **Read a photo of a bill** and list the items.
- **Ask when it isn't sure.** "I had less" gets a question, not a guess.
- **Explain both sides** without choosing a winner.
- **Suggest a middle option** when someone only tasted an item: they pay half of an equal share.
- **Answer questions** like "Why do I owe this?"
- **Keep a separate chat for each bill**, so the talk doesn't get lost in other apps.

The rest of the app (groups, friends, activity, currencies) is there so the idea can be tried in a familiar place.

## How it works

```mermaid
flowchart LR
  A[Messy words, voice or bill photo] --> B[AI reads who had what]
  B --> C[Checks: real names, real quotes, known prices]
  C -->|Something is missing| D[Ask one short question]
  D --> A
  C -->|All clear| E[Plain code works out each share]
  E --> F[People read it and tap Agree]
  F --> G[The bill changes]
```

**The AI reads. The code counts. People decide.**

| Job | Who does it | Why |
|---|---|---|
| Understand the words | AI | People write in many languages, with slang and typos |
| Check the AI's answer | Code | Drops made-up names, quotes and prices |
| Work out the shares | Code | The shares always add up to the bill exactly |
| Change an amount | People | The payer, the person who added the bill, the person who raised it, and anyone who would pay more must all agree |

### Why not build it without AI?

A form with tick boxes can split items too. But everyone must fill it in, item by item. It can't read "main to 20 din ghar pe tha hi nahi" (I wasn't home for 20 days), and it can't explain one person's side to another.

## What it never does

- Move money or connect to a payment app
- Remind anyone to pay, or contact anyone
- Change an amount by itself
- Say who is right or wrong
- Ask for a login, phone number or bank details

## Privacy

- Bills and chats stay in the visitor's own browser.
- Words, voice and bill photos are sent to OpenAI only to be read. While you speak, the voice is sent every few seconds so the English can appear live.
- Phone, card and UPI numbers in typed text are hidden before they are sent. Photos and voice are sent as they are, so cover any numbers first and don’t say them aloud.

## Try it

1. Use **View as** at the top to switch between Aman, Ravi and Sana. Each one has their own screen.
2. As Ravi, open **Flat 302 → Movie snacks → Not all mine?** and say what you had.
3. Tap Ask to recheck, then switch to Aman and Sana to agree.
4. Tap **Reset** to start again.

## For developers

No build step and no packages to install.

| File | What is inside |
|---|---|
| `index.html`, `style.css`, `app.js` | The screens |
| `money.js` | All the sums, in whole paise or cents |
| `categories.js` | Bill categories and their icons |
| `checks.js` | Checks on the AI's answer, and hiding of private numbers |
| `lib/prompt.js` | The AI's rules and the exact shape of its answers |
| `api/ai.js` | The only file that talks to OpenAI |
| `test/money.test.js` | Tests for the sums and the safety checks |

**Run the tests:** `node --test test/*.js`

**Put it on Vercel:** import this project and add the setting `OPENAI_API_KEY`. The key stays on the server and is never sent to visitors. `OPENAI_MODEL` and `OPENAI_VOICE_MODEL` are optional.

## Limits

- It is a prototype: one browser plays all the flatmates, and up to 8 people fit.
- The AI can misread words, so every new split is shown for people to check first.
- Currencies are never converted.
- Email, invite links and payments are not real. Tapping them shows a "Simulated environment" message.
