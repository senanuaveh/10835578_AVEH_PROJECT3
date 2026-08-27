# Joyabo French Online Classes — online admission form

The paper admission form (`FRENCH_ONLINE_CLASSES_FORM.docx`) rebuilt as a web page.
Applicants open one link, fill everything on their phone or laptop, and press submit.
Each application lands as a new row in your Google Sheet.

```
index.html            the form itself — the page applicants see
assets/config.js      the only file you edit: your Sheet endpoint, WhatsApp, email, fees
assets/joyabo-logo.png
apps-script/Code.gs   the script that writes submissions into your Google Sheet
```

Nothing to install, no server to run, no monthly cost.

---

## What the applicant fills in

Every question from the paper form, in the same six sections:

| | Section | Questions |
|---|---|---|
| **A** | Personal details | Full name, phone / WhatsApp, email, date of birth, gender |
| **B** | Student category | University (level) · SHS (form) · Working professional (field) · Other / travel |
| **C** | French level | A0 · A1 · A2 · B1 · B2+ · "I don't know" |
| **D** | Class time | Option 1 (5:30–7:30 PM) · Option 2 (7:35–9:35 PM) · request another time |
| **E** | Other information | How they heard about you, their goal with French, internet and device |
| **F** | Programme & fees | Fees shown, plus what to tailor their content to |
| **✓** | Declaration | Tick to confirm, typed signature, and an optional drawn signature |

It also does a few things paper cannot: it checks answers before submitting, reveals the
follow-up question only when it applies ("Level 300" only for university students), saves a
draft on the applicant's device if they close the page halfway, gives each applicant a
reference number like `JFC-260803-D7P5`, and works in dark mode.

---

## Setup — about 15 minutes, once

### Step 1: Create the Google Sheet

1. Go to [sheets.new](https://sheets.new) and name it something like
   **Joyabo French — Admissions**.
2. Leave it empty. The script builds the header row itself on the first submission.

### Step 2: Connect the Google Sheet

1. In that Sheet, open **Extensions → Apps Script**.
2. Delete whatever is in `Code.gs` and paste in the whole of
   [`apps-script/Code.gs`](apps-script/Code.gs) from this repository.
3. At the top of the script, in `SETTINGS`, set:
   - `notifyEmail` — where you want to be alerted about new applications (or `''` for none).
   - `emailApplicant` — leave `true` to email each applicant their reference number.
4. Click **Deploy → New deployment**. Choose type **Web app**, then set:
   - **Execute as:** *Me*
   - **Who has access:** **Anyone** — this must be "Anyone", not "Anyone with a Google
     account. Applicants are not signing in, so anything stricter blocks them.
5. Click **Deploy**, approve the permissions Google asks for (it needs to write to your
   Sheet, save signatures to your Drive, and send the notification emails), then **copy
   the Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfycb…long…/exec`.
6. Open `assets/config.js` in this repository and paste that URL as the `endpoint` value.
   While you are there, fill in your WhatsApp number and email so applicants can reach you
   from the confirmation screen.

> **Whenever you edit the Apps Script later**, use **Deploy → Manage deployments → Edit →
> Version: New version → Deploy**. If you create a brand new deployment instead, the URL
> changes and you have to paste the new one into `config.js`.

### Step 3: Put the form online

Any static host works, because the page is just HTML. The simplest, free option:

**GitHub Pages**

1. Commit and push `index.html` and the `assets/` folder to this repository.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Pick the branch that has these files and folder `/ (root)`, then **Save**.
5. Wait a minute or two. Your link appears at the top of that page:
   `https://senanuaveh.github.io/10835578_aveh_project3/`

That is the link you share on WhatsApp, Facebook and Instagram.

**Alternatives, if you would rather not use GitHub Pages:** drag the project folder onto
[app.netlify.com/drop](https://app.netlify.com/drop) for an instant link, or upload the
files to any web host you already own. A custom domain like `joyabofrench.com` can be
pointed at either.

### Step 4: Test it once, end to end

1. Open your link and submit an application with your own name and email.
2. Check that a row appeared in the Sheet, and that the reference number in the Sheet
   matches the one the page showed you.
3. Delete that test row.

---

## Reading the applications

Each submission adds one row:

```
Received · Reference · Full name · Phone / WhatsApp · Email · Date of birth · Gender ·
Category · Category detail · French level · Class time · Time requested ·
Heard about us via · Goal with French · Internet & device · Content focus ·
Declaration agreed · Signature (typed) · Signed on · Signature image · Status · Device
```

Notes on a few of them:

- **Reference** — the code the applicant sees on screen and in their confirmation email.
  Quote it when you contact them.
- **Category detail** — whichever follow-up they filled: their level, form, or field of work.
- **Time requested** — only filled when they picked "Neither works — I'd like to request
  another time", so the sheet can be filtered for people waiting on a slot.
- **Signature image** — a link to the drawn signature, saved as a PNG in a Drive folder
  called *Joyabo French Admissions — Signatures*. Empty when they only typed their name.
- **Status** — starts as `New`. It is yours to edit as you work through applicants
  (`Contacted`, `Paid`, `Enrolled`), and nothing overwrites it.

Useful things to do in the Sheet: **Data → Create a filter view** to sort by class time,
or **Format → Conditional formatting** to colour rows once `Status` is `Paid`.

---

## Answers to expect

**Can two people submit at the same time?** Yes. Apps Script queues writes, so rows do not
collide.

**How many applications can it take?** Far more than a class needs. The free Apps Script
quota is around 20,000 calls a day; the limit you would hit first is the 100 emails a day
for confirmations.

**What if Google is slow?** The page keeps its own draft, tells the applicant plainly if
the send failed, and keeps their answers on screen so they can retry rather than start over.

**Does anyone need a Google account?** No. That is why the deployment has to be set to
"Anyone".

---

## Troubleshooting

| What you see | What it means |
|---|---|
| A red bar reading **"This form is not connected yet"** | `endpoint` in `assets/config.js` is still the placeholder text. Paste your `/exec` URL. |
| **"Your form was not sent"** on submit | Usually the deployment is not set to *Anyone*, or the URL is a `/dev` URL instead of `/exec`. Open the URL directly in a browser: it should print `{"ok":true,…}`. |
| Rows arrive, but with no signature image | Normal when the applicant only typed their name. If it is always empty, re-approve the script's Drive permission from the Apps Script editor. |
| No notification emails | Check `notifyEmail` is set, and that you have not hit Google's 100-emails-a-day limit. Applications are still recorded either way. |
| An **Errors** tab appeared in the Sheet | Something failed mid-submission, and the raw answers were parked there so nothing is lost. The message in that row says what went wrong. |

Before going live, test in the Apps Script editor by running `testWithSampleRow` once — it
writes one sample row, which confirms the Sheet, headers and permissions are all in place.

---

## Changing things later

- **Fees, class days, platform** — `assets/config.js`. They appear in the fee summary and
  the section D hint.
- **Question wording, or a new question** — `index.html`. If you add a field, give it a
  `name`, then add a matching line to `COLUMNS` in `apps-script/Code.gs` so it gets its own
  sheet column.
- **The confirmation email** — the `notify` function in `apps-script/Code.gs`.

---

## Design notes

The palette comes from the Joyabo logo — brand blue `#1B50A8` on cool paper, with the
tricolore hairline at the top of the page as the one nod to the subject. Headings are set
in an old-style serif to read as a school document rather than a marketing page, while every
control is in the reader's own system sans for legibility on cheap Android screens. The
sections keep their paper letters A–F, so anyone holding the printed form recognises where
they are. Light and dark are both first-class, and the print stylesheet renders a filled
copy an applicant can keep.
