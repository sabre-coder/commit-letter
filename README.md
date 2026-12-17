# Commit Letter

Write a client update from selected Git commit titles, project notes or Payload CMS page titles. Pick changes, rewrite the technical parts and add the decision you need from your client. Check the final text before sharing. No GitHub sign-in, model, server or API key required.

**[Download the offline editor](https://github.com/sabre-coder/commit-letter/releases/download/v1.0.0/Commit-Letter.html)** · [See the fictional PDF](example.pdf) · [Use the Herdr pane](#herdr-plugin) · [Checksums](SHA256SUMS)

[Use the bb panel](#bb-panel) · [Try the Payload CMS plugin](payload/README.md)

![A fictional Harbour Store update with three included changes and one internal note excluded from the client preview](preview.png)

## Try it

1. Save **Commit-Letter.html** and open it in a recent desktop browser. Change the wording of a sample entry. Tick or untick **Include** to see what reaches the report.
2. Use **Start blank** for your own update. Select **Paste titles** and enter one change per line. New titles start unchecked. Git prefixes such as `fix:` and `feat:` suggest sections.
3. Select only verified changes. Add a short summary and next step if useful. Confirm the wording and save **Markdown** for free. The Markdown includes the project and period. Branding and client name are print-only.
4. For a branded report, add your studio and client names, choose the ink colour and use **Print / PDF**. Turn off browser headers and footers to avoid printing the private file path. Print the unchanged example to test the layout for free.

**Keep the HTML draft private.** It can still contain original titles you removed from the preview. The editor keeps edits in memory and makes no network requests. Only share a reviewed Markdown file or finished PDF. Commit messages can contain private data. Warning labels cannot catch everything.

## Payload CMS plugin

Choose up to 40 titles on one content list and rewrite them into a client update. Only the changes you check go into the report. The [setup guide](payload/README.md) covers the data limits and a quick test. This integration has been tested with a simulated list. A native Payload installation is unverified.

## bb panel

The [Commit Letter listing on the bb marketplace](https://getbb.app/marketplace/commit-letter) links to this separate front end. This community plugin is unreviewed. It gives you a panel for editing reviewed notes, including Markdown bullets and Git titles. No automated reading of your workspace. Markdown output remains free.

![Commit Letter client preview with three changes selected, a next step requested, and an internal note excluded](bb/panel.png)

Check the [manifest](package.json), [entry point](bb/app.mjs) and [empty server](bb/server.mjs) before installing a trusted plugin. bb installs plugins with full access. Requires bb 0.52.0 or later with a compatible SDK and Git. The marketplace command is `bb plugin install commit-letter`. To pin this panel version, use the [Git install form](https://github.com/get-bb/bb/blob/desktop-v0.52.0/plugins/bb-guide/skills/bb-plugin-authoring/references/distribution.md).

```sh
bb plugin install git:https://github.com/sabre-coder/commit-letter.git@v1.1.0
```

1. Open **Commit Letter** in bb. Try the fictional example or enter a project and paste your own notes. Paste one change per line. Keep confidential details out. The parser skips Markdown headings, fenced code and unchecked to-do items. Check the list for anything it missed.
2. Only tick the changes you intend to include. Choose sections and edit descriptions. Check your summary, next step and selected text before saving the Markdown. Save before switching away. The panel keeps no history.
3. For the optional designed report, open **Branded PDF or print** and save a private HTML draft. It contains the approved changes and the four project fields. Open it in a browser and review the downloaded draft before printing. The original 1.0 author licence covers this print layout too.

The panel registers no automatic actions or tools. It does not request chat data, read repositories, make network calls or send messages. The host and your browser may independently keep logs, history, clipboard data and downloads. Host restrictions can affect downloads. Manual Markdown copy is available if clipboard access is blocked.

Source checks used [bb's documented plugin API](https://github.com/get-bb/bb/blob/desktop-v0.52.0/plugins/bb-guide/skills/bb-plugin-authoring/references/frontend-registration.md). Chrome ran the actual panel with a simulated host at 16 widths. The downloaded draft recreated the same Markdown. Installation inside bb has not been verified. Run `node --test test/panel.test.mjs` for the panel tests and `python3 -IB bb/build.py` to regenerate the two modules shared with the offline editor. The panel and sample use AI assistance.

## Herdr plugin

The optional [Herdr](https://herdr.dev/tui/plugins/) pane runs the same local picker as the terminal command below. Requires Herdr 0.9.5 or later, Python 3.9+ on PATH as `python3`, and Git on macOS or Linux. Check [the manifest](herdr-plugin.toml) and [the Python code](letter.py) before installing.

```sh
herdr plugin install sabre-coder/commit-letter --ref v1.0.0
herdr plugin pane open --plugin sabre.commit-letter --entrypoint draft
```

Confirm the suggested folder or type the absolute path to a **trusted Git checkout root**. The picker lists recent non-merge titles and UTC commit dates. Choose numbers such as `1,3-5`, or leave the selection empty to cancel. Open the new private HTML draft at the printed path. Herdr puts it in the plugin state directory. Remove private copies yourself after use.

The only entry point is an on-demand pane. There are no startup hooks, background services, build commands or external requests by the picker. The manifest and its exact launch command were checked with simulated Herdr context. Installation in a running Herdr host remains untested.

## Use from a terminal

From an inspected copy of this repository, run the following with your own paths. Choose an existing private output folder outside the repository.

```sh
python3 -I -B letter.py --repo /path/to/checkout --out /path/to/private/update.html --limit 30
```

The picker requests dates and one-line subjects from local `HEAD`. No source diff, author field, commit body, remote URL, agent transcript or worktree file is included in the draft. The browser suggests a reporting period from the selected UTC dates. Set the correct period for your client. A commit proves neither deployment nor time worked.

- Show 1 to 150 recent non-merge subjects, 30 by default. Pick up to 40. The picker shortens titles over 220 characters with an ellipsis and removes control characters.
- Use `--pick 1,3-5` to avoid the interactive prompt if you already know the correct positions in that history. Positions change as commits arrive.
- Interactive subjects can remain in terminal scrollback. Private drafts are created with owner-only permissions on a typical Unix filesystem. Existing files are never replaced. Browser downloads follow the browser's own settings.

## Print licence

**Editing, the Git picker and unlimited Markdown exports are free**, including for business use. A [print licence](LICENSE.md) lets one author use the designed layout for any number of clients with version 1.0. The unchanged fictional sample is free to print.

Pay once, **6,400 satoshis or 0.0021 native ETH**, plus any sending fee. There is no subscription, key or wallet connection. Keep your receipt. Tick the licence confirmation in the editor when printing. This uses the honour system. Existing licence holders do not pay again.

## Licence payment requests

Choose **one** of the two networks. Check the address, amount, network and fee in your wallet before sending. Transactions are public and may be irreversible. The editor does not verify payment.

<details>
<summary>Bitcoin mainnet · 6,400 satoshis (0.00006400 BTC)</summary>

`bc1qgrl4xqvdu03hwacv02jtky4cp6yls0fq05mywx`

<img width="204" src="payment/bitcoin.png" alt="Bitcoin mainnet request for 6,400 satoshis to the address above">

</details>

<details>
<summary>Ethereum mainnet · chain 1 · 0.0021 native ETH</summary>

`0xb67072a78A7a59B9cD2d50605595d1Da4332b65F`

<img width="204" src="payment/ethereum.png" alt="Ethereum mainnet request for 0.0021 ETH to the address above">

</details>

## Check the files

Python, Git and Node.js 22+ are sufficient for the tests. The app itself does not depend on Node. The Python tests use a temporary Git checkout with fictional history. The manifest check requires Python 3.11+ for `tomllib`.

```sh
python3 -I -B build.py
python3 -I -B test/test_letter.py
node --test test/model.test.cjs
shasum -a 256 -c SHA256SUMS
```

The Python picker, builder, tests and [text model](editor/model.js) use the [MIT licence](LICENSE-MIT). The editor and its designed report template have [separate terms](LICENSE.md). This independent, AI-assisted project has no affiliation with Herdr or GitHub. [Report a problem](https://github.com/sabre-coder/commit-letter/issues) with fictional data only.
