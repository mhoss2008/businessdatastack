# Lead capture (Google Sheet + email)

Website forms post to a Google Apps Script web app, which adds a row to a **Leads** sheet and emails info@businessdatastack.com. Each row includes the form, product of interest, contact fields, and first-touch and last-touch attribution (UTM tags, ad click IDs, referrer, landing page).

## One-time setup (about 5 minutes)

1. Create a Google Sheet named **Business Data Stack leads** (signed in as the account that should own the leads).
2. In the sheet: **Extensions → Apps Script**. Replace the default code with `Code.gs` from this folder. Save.
3. **Deploy → New deployment → Select type: Web app.**
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**, approve the permissions (Sheets and Gmail), and copy the **Web app URL**.
5. Paste that URL into `leadEndpoint` in `site/src/config.ts`, then rebuild and push (the GitHub Action does the rebuild).

Until `leadEndpoint` is set, forms open a pre-filled email to info@ instead.

## Spam protection

Hidden honeypot field, a 3-second minimum fill time, email format check, and one submission per email address per minute.
