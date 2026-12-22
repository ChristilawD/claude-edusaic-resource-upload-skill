# Filling in the Edusaic form

Observed in December 2026. The site changes, so look at the page before relying on a detail here.

## Contents
- Pages and buttons
- Choosing how to drive the browser
- Setting up browser automation
- Field by field
- Attaching files
- Known problems

## Pages and buttons

- Resource list: `https://authors.edusaic.com/seller/products`
- New resource: the **Create a resource** button, or `/seller/products/create-resource`
- Edit a resource: `/seller/products/edit/<ID>`
- "Create a bundle" was disabled when last checked.

The form is one page with five sections: Details (title, description), Files (resource, preview), Cover (cover and three thumbnail slots), Price (paid or free, price, tax category), and Grades, subject, format (which also holds tags). An optional "More details" section has teaching duration, number of pages or slides, and answer key.

The buttons are **Save as draft** (shown as "Save draft" when editing) and **Publish**. They stay disabled until enough of the form is filled in. A draft can be saved without files, and then shows "Missing info to publish". Leaving a new form without saving creates nothing.

## Choosing how to drive the browser

| Approach | Good for | Limit |
|---|---|---|
| A browser extension or built-in browser | Reading the form, text fields, small edits | May not be able to attach files from the computer |
| Browser automation on the seller's computer (Playwright) | Full uploads and batches | Needs Node.js, a one-time setup, and the seller's permission |
| Seller attaches files by hand | One or two products | About a minute per product |

For more than a few products, use automation on the computer that holds the files. If Claude is running in the cloud, that takes a session on the seller's own computer.

## Setting up browser automation

Ask before installing anything. Then:

1. Make a working folder outside any synced folder, for example `edusaic-uploader` in the user's home folder. Run `npm init -y` and `npm install playwright` in it. An installed Edge or Chrome works, so there is no need to download other browsers.
2. Open the browser with its own profile, so the seller's normal browser isn't disturbed and the sign-in is kept:

   ```js
   const { chromium } = require('playwright');
   const context = await chromium.launchPersistentContext('<working folder>/profile', {
     channel: 'msedge', // or 'chrome'
     headless: false,
   });
   ```

3. The seller signs in to Edusaic in that window. Wait until they say they are done. The profile folder now holds a live sign-in, so it must never be shared or synced.
4. Write small scripts for reading a page, filling in the fields, attaching files, and saving a draft. In the save script, match the draft button by its exact text, and have no code that clicks Publish.
5. Prove it on one product, then let the seller check that draft.

Tell the seller that during a run they can use other windows and lock the screen, but shouldn't let the computer sleep, close or minimize the automation window, or click or type in it.

## Field by field

| Field | How it behaves |
|---|---|
| Title | A normal text box |
| Description | A rich text editor (ProseMirror, `[contenteditable=true]`). Focus it and dispatch a `paste` ClipboardEvent carrying the HTML as `text/html`. Then check that lists and bold came through |
| Paid / Free download | A toggle. Free needs no price |
| Tax category, teaching duration, answer key | Custom dropdowns: click to open, then click the option |
| Grades | Checkboxes |
| Subject, Format, Tags | Type to search, then click the option. Confirm it appears as a chip. Subject names can repeat across groups (Fluency is in two), so check the group |
| Pages or slides | Accepts digits only |

An open Subject, Format, or Tags list may not close with Escape or a click elsewhere. Press Escape and then Tab to move on, and check that no extra item was picked along the way.

## Attaching files

On the edit page there are three `input[type=file]` elements, in this order: resource, preview, and cover with thumbnails (accepts several). With Playwright, use `setInputFiles`.

1. Attach the resource, then the preview.
2. Attach the cover alone and check that it is in the cover slot.
3. Attach the thumbnails together, in order.
4. Wait for the previews to appear, then save the draft. The files are only uploaded on save, so a large file makes the save slow.
5. Saving returns to the resource list. Reopen the edit page to confirm.

## Known problems

- **The subject picker silently selected nothing after the first product in a run.** Ten drafts were saved without a subject before anyone noticed. Load a fresh form for every product and check the chips before saving.
- **Slow pages.** Allow 60 to 90 seconds before treating a page as failed. After a timeout, look in the resource list before trying again, because the draft may have been saved.
- **A tag that isn't offered.** Skip it, log it, and tell the seller. Don't take the nearest match without saying so.
- **Stray picks.** A test click once added an unrelated subject. Compare the full set of chips with the batch file, not just the ones you added.
- **Interrupted runs.** Resume from the progress log, and check the resource list for the product that was in progress.
