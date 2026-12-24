# Pregnancy Guide

A plain-language pregnancy guide with cited answers, from trying to conceive to six weeks after birth. A React website that works offline after the first visit. No accounts, ads or tracking. Answers written by an AI are an optional extra.

**Not medically reviewed. No doctor or midwife has checked the content.**

## Run it
You need [Node.js](https://nodejs.org) 22.12 or newer (on a Mac: `brew install node`).

| With make | Without make | What it does |
|---|---|---|
| `make dev` | `npm install`, then `npm run dev` | Opens the site and updates it as you change the code |
| `make` | `npm run build` | Builds the finished site into `dist/` |
| `make preview` | `npm run preview` | Opens the finished site |
| `make test` | `npm test` | Tests the search, the urgent-sign rules and the date sums |
| `make content` | `npm run content` | Takes over changes to the text (see below) |

`npm run test:browser` tests every page in Chrome, offline use included. Build first. `npm run lint` checks the code style, and `npm run format` fixes it.

## Where things are
```
content/            The text of the guide. Edit this, then run "make content"
src/
  pages/            One file per screen
  components/       Parts shared by the screens. toons/ has the cartoons
  lib/              Saved data, addresses, dates, reading cards, timeline, logs
  search/           Search by meaning, search by words, spelling, urgent signs
  data/guide.json   The text as the site uses it. Made by "make content", don't edit
public/             Icons and home-screen details
worker/             The optional AI server (see worker/README.md)
.github/workflows/  Publishes the site on GitHub Pages
scripts/            Offline use (sw.js), and the tools that prepare the text
tests/unit/         Run with "make test"
tests/browser/      Run with "npm run test:browser"
```

## Change the text
- `content/weeks/*.md` has the weekly articles, `topics.md` the in-depth topics, `more.md` the pages on care, loss and after birth, `safe.md` the "Is this safe?" list. `answers.html` and `extra.json` hold the short answers, myths, symptoms and search words.
- `{key}` marks a source, defined in `scripts/content/articles.py`. `[[id|text]]` links to another page. `@topics` lists the topics shown in full on that week's page.
- Then run `make content`. It stops on a dead link or an unknown source, and remakes the search index if needed. That takes Python 3.10 or newer and downloads the search model (83 MB) the first time. A build refuses to run while the text and the site don't match.
- **"As of" dates** show when a source was last read. Change one only after rereading that source. `recheck_months` in `extra.json` sets when a page starts warning that it is old.

## Search
Search runs on the reader's device and sends nothing anywhere. A small language model (all-MiniLM-L6-v2, Apache 2.0) turns the question into 384 numbers and finds the sentences of the guide with the closest meaning. The answer shown is always the guide's own passage. There are no hand-written answers.
- The model (23 MB) is fetched when someone first goes to search, then kept. Until then, and if it can't load, search goes by words. Urgent signs are checked at once, by rules in `src/search/urgentSigns.js`, and also by meaning with `content/urgent_examples.txt`.
- If a question misses, first check whether the guide says the answer at all, and add the fact there. `tests/unit/questions.txt` is for tuning. Never tune on `questions-heldout.txt`.

## AI answers (optional)
The site can also offer answers written by an AI, on Cloudflare's free plan. It uses the guide's own passages, or its general knowledge where the guide has nothing. They are off unless you set them up: see [worker/README.md](worker/README.md). Without them nothing about AI shows on the site.

## Put it online
GitHub Pages publishes the site at `https://rishabh912.github.io/pregnancy-guide/`:
1. Once, in the repository on GitHub: **Settings**, then **Pages**, and under "Build and deployment" set **Source** to **GitHub Actions**.
2. After that, every push to `main` tests, builds and publishes the site (`.github/workflows/pages.yml`). The **Actions** tab shows how it went.

For AI answers, the address of the AI server is a setting of the repository, not part of the code: **Settings**, **Secrets and variables**, **Actions**, tab **Variables**, name `AI_SERVER`. It isn't a secret, because every visitor's browser has to know it.

Until a clinician has reviewed the content, every page says so at the top (`NotReviewed` in `src/components/notes.jsx`).

`dist/` is a plain static site with relative links, so it works on any host and in any folder, such as `name.github.io/pregnancy-guide/`. The page's security policy only lets it load its own files, and talk to the AI server if you set one up.

## Privacy
What readers enter is kept in their own browser (`localStorage`, key `pg1`). Clearing the browser's data removes it. If AI answers are set up and a reader turns them on, their search questions are sent to Cloudflare.
