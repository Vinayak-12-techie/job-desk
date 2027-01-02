# Job application desk

A private job desk for up to 4 people. Each morning and evening a scheduled Claude run finds roles posted in the last 25 days, saves them for the right person with a tailored resume, and each person gets their own Telegram message.

| Part | Where |
|---|---|
| Web app (`site/`) | GitHub Pages |
| Sign-in, database, Telegram messages | Supabase |
| Search, matching and resumes | A scheduled task in Claude |
| Company job feeds (`scripts/boards.py`) | Run by that task |

This repo holds no personal data and no secret keys. The values in `site/config.js` are meant to be public.

The server functions and database rules live in the Supabase project. `server/digest/` is a copy of the Telegram message function.

Publish: Settings > Pages > Source: **GitHub Actions**, then run **Publish site** under Actions.

Try it without an account by adding `?demo` to the site address.

Resume type: Latin Modern (GUST Font License). Site type: Inter and Space Grotesk (SIL Open Font License).
