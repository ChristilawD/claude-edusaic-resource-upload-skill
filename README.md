# Edusaic Resource Upload: a skill for Claude

This skill helps teacher-authors get their resources onto [Edusaic](https://www.edusaic.com/). Point Claude at a folder of products and it will:

- check the files (one resource file or ZIP, square cover, preview type, size limits)
- write the title, description, grades, subjects, tags, and other listing fields for you to review
- fill in the Edusaic form and attach the files
- save every new listing as a **draft**, then reopen it to confirm everything was saved

It works for any subject and grade level, and can use an export of your Teachers Pay Teachers listings if you are moving from there. It is based on lessons from uploading well over 100 real listings.

**It doesn't publish your drafts.** You review each one on Edusaic and publish it yourself.

**New to Claude or GitHub?** Follow the [step-by-step beginner guide](BEGINNER-GUIDE.md) instead. It has checklists for Windows and Mac.

This is a community project. It is not made or endorsed by Edusaic or Anthropic.

## Where the field information comes from

The skill gets Edusaic's field rules, limits, and dropdown options from this Google Doc:

**[Edusaic Back End Reference](https://docs.google.com/document/d/164AcsXyMd2lOUAedggL3yJvEUtSs-pvX3VD4K0re6sM/edit?tab=t.0#heading=h.875h16jynlq5)**

Claude reads it at the start of every run, so updates to the doc are picked up without changing the skill. Anyone with the link can view it. If Claude can't open the doc, it uses the backup copy in `references/edusaic-form.md` and tells you. If the doc and the live Edusaic form disagree, the live form wins.

## What you need

| To do this | You need |
|---|---|
| Check files and write listings | Claude with skills available, and access to your product files |
| Have Claude fill in the form | The above, plus a way for Claude to use a browser where you are signed in to Edusaic |
| Have Claude attach files in bulk | Claude running on the computer that holds your files (such as Claude Code), [Node.js](https://nodejs.org/), and Edge or Chrome. Claude asks before it installs anything |

Edusaic encourages sellers to use Claude and other AI tools to upload their resources.

## Install

### Claude on the web or desktop

1. Download `edusaic-resource-upload.zip` from this repo. Don't unzip it.
2. In Claude, open **Settings > Capabilities** and turn on **Code execution and file creation** (it may be called **Create and edit files**).
3. Click **Plugins** in the sidebar, then **Add > Upload plugin**, and choose the ZIP. If your sidebar shows **Customize** instead, go to **Customize > Skills**, click **+**, then **Create skill > Upload a skill**.
4. Make sure the skill is switched on in your skills list.

On a work or school plan, an administrator may need to allow skills first. Menu names change from time to time. Claude's [help article on skills](https://support.claude.com/en/articles/12512180-use-skills-in-claude) has the current steps.

### Claude Code

Copy the `edusaic-resource-upload` folder from this repo into your personal skills folder:

- Mac or Linux: `~/.claude/skills/edusaic-resource-upload/`
- Windows: `C:\Users\<you>\.claude\skills\edusaic-resource-upload\`

`SKILL.md` should sit directly inside that folder. If the skill doesn't appear, type `/reload-skills`.

## Use it

### 1. Get your files ready

Use one folder per product. Clear file names help:

```
My Resources/
├── Fraction Task Cards/
│   ├── Fraction Task Cards.zip     what the buyer downloads
│   ├── preview.pdf                 PDF or image, up to 30 MB
│   ├── cover.png                   square, up to 4 MB
│   ├── pic 1.png                   up to 3 thumbnails
│   └── pic 2.png
└── Weather Slideshow/
    └── ...
```

Edusaic takes one resource file per listing, so put multiple files in a ZIP. If the folder syncs with OneDrive, Google Drive, or Dropbox, set it to stay available offline.

### 2. Ask Claude

Say what you want in your own words, for example:

- "Check the products in my My Resources folder and tell me what's ready for Edusaic."
- "Prepare Edusaic listings for these five products."
- "Upload the ready ones to Edusaic as drafts."
- "I'm moving from Teachers Pay Teachers. Here's an export of my listings."

In Claude Code you can also type `/edusaic-resource-upload`.

### 3. Answer the setup questions, once

The first time, Claude asks about your files, usual grades, pricing, title style, and words to avoid. It saves your answers as `edusaic-seller-profile.md` in your product folder and reuses them. To change a preference, tell Claude or edit that file.

### 4. Review, then approve

Each product comes back marked **Ready**, **Check** (Claude made a judgment call), or **Blocked** (you need to fix a file). Nothing is uploaded until you say yes. Start with one product and look it over on Edusaic before doing the rest.

### 5. Let it run

You sign in to Edusaic yourself, and Claude never needs your password. Allow about 3 to 5 minutes per product. You can use other windows meanwhile, but don't let the computer sleep, and don't close, minimize, or click in the window Claude is using.

### 6. Publish

Check each draft on Edusaic, especially the price, and publish it when you're happy.

## Moving from Teachers Pay Teachers

If you have an export or backup of your TPT listings, Claude can use it so you don't have to retype everything.

**What works:** an HTML file, a CSV or Excel spreadsheet, a JSON file, or a set of folders with one per product. Layouts differ between export tools, so Claude looks at yours first and shows you how it plans to match the columns.

**What doesn't:** a TPT sales report. It has titles and sales, but no descriptions, grades, or tags.

**How to do it**

1. Put the export in the same folder as your product files, or attach it to your chat.
2. Tell Claude: "I'm moving from Teachers Pay Teachers. Use this export to prepare my Edusaic listings. Start with one product."
3. Answer a few questions about grades, prices, and which products to do first.
4. Check the first draft on Edusaic, then continue in batches.

**What Claude does with it**

- Matches titles, descriptions, prices, grades, subjects, tags, page counts, and answer keys to Edusaic's fields
- Shortens titles over 80 characters, and suggests narrower grade ranges
- Removes TPT names, store links, and sale text
- Matches each listing to its files, and lists anything missing or uncertain
- Leaves your export and product files unchanged

The export usually holds only the listing text. You still need the product files, covers, and previews.

**Check TPT's rules first**

- **Exclusive Sellers:** TPT says Exclusive Sellers may not list digital educational resources for sale on other marketplaces. Basic Sellers can. See [TPT's Exclusive Seller FAQ](https://help.teacherspayteachers.com/hc/en-us/articles/53904743536276-Exclusive-Seller-FAQs-for-New-Sellers-and-Basic-Sellers).
- **Reviews:** [TPT's Terms of Service](https://www.teacherspayteachers.com/Terms-of-Service) don't allow sellers to republish buyer reviews elsewhere for commercial purposes without TPT's written consent, so the skill leaves them out.

These were current in December 2026 and may change.

## Edit the skill

For your own preferences, change your seller profile and leave the skill alone. Edit the skill when you want to change how it works for everyone.

| File | What it controls |
|---|---|
| `SKILL.md` | The steps, ground rules, and advice on titles and descriptions |
| `references/edusaic-form.md` | The backup copy of the [Google Doc](https://docs.google.com/document/d/164AcsXyMd2lOUAedggL3yJvEUtSs-pvX3VD4K0re6sM/edit?tab=t.0#heading=h.875h16jynlq5). Update it now and then so the two match |
| `references/filling-the-form.md` | How the Edusaic site behaves and how files are attached |
| `references/moving-from-tpt.md` | How Teachers Pay Teachers exports are read, matched, and cleaned up |
| `scripts/check-batch.js` | The automatic check of listings before upload |

Things to know when editing:

- These are plain text files, so any text editor works.
- Keep the block between the `---` lines at the top of `SKILL.md`. The `name` must match the folder name, and the `description` tells Claude when to use the skill.
- In `edusaic-form.md`, keep the `**Group:** item; item` layout, because the checker reads its lists from there.
- You can also ask Claude to make the change for you.

After editing, make a new ZIP that contains the `edusaic-resource-upload` folder itself, not only the files inside it. Then remove the old version in Claude and upload the new one. In Claude Code, saving the files in your skills folder is enough.

### Run the checker yourself

Optional, and needs Node.js:

```
node edusaic-resource-upload/scripts/check-batch.js my-batch.json --root "path/to/My Resources" --doc edusaic-doc.md --avoid "word one,word two"
```

It only reads files. It lists errors to fix and warnings to look at. `--doc` is optional: in the Google Doc, choose **File > Download > Markdown (.md)** and give the path to that file.

## Before you share your copy

These hold your own business details or your sign-in, so keep them out of a public repo:

- `edusaic-seller-profile.md`
- `edusaic-batch-*.json` and `edusaic-progress.json`
- your Teachers Pay Teachers export
- the `edusaic-uploader` folder, whose browser profile contains your live Edusaic sign-in

The `.gitignore` in this repo leaves out all of these except your export, because its file name can be anything. Keep the export outside the repo folder.

## Troubleshooting

| Problem | Try this |
|---|---|
| Claude doesn't use the skill | Check that it's switched on, and mention "Edusaic" in your request |
| A draft says "Missing info to publish" | A required field or file is missing. Ask Claude to compare the draft with the batch file |
| A tag or subject isn't found | Edusaic may have changed its list. Check the live form and the [Google Doc](https://docs.google.com/document/d/164AcsXyMd2lOUAedggL3yJvEUtSs-pvX3VD4K0re6sM/edit?tab=t.0#heading=h.875h16jynlq5) |
| Claude can't attach files | Browser extensions often can't. Run Claude on the computer that holds the files, or attach them by hand |
| The run stopped partway | Ask Claude to resume. It keeps a log of what is finished |

## Contributing

Edusaic's form changes, so corrections are welcome. If you find a new option or a step that no longer works, open an issue or a pull request, and say when you saw it.

## License

[MIT](LICENSE). You're free to use, change, and share this skill, as long as you keep the copyright and license notice.
