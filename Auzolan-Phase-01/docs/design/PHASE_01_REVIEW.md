# Phase 01 review instructions

## Open the lab (Windows PowerShell)
No build step. From the project folder:

```powershell
Start-Process .\preview\index.html
```

Opening by double-click also works. If you prefer a local server (needs Python):

```powershell
cd .\preview
python -m http.server 8080
# then open http://localhost:8080/
```

Or, with Node: `npx serve .\preview` (downloads `serve` on first use).

## Candidate fonts
Only Inter is bundled. To see the other candidates, install them locally or place files per `preview/fonts/README.md`, after confirming licences. The lab's type section reports which fonts actually loaded.

## What to review
Work through sections 00 to 11. Use the Pause motion button to see reduced-motion equivalents. In section 11, mark Keep/Push/Kill and press "Copy review as Markdown".

## Decisions
Listed in lab section 11 and in the Phase 01 report. Nothing is finalized; Phase 02 waits for your approval.
