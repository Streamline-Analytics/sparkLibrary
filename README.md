# Spark Library

Browse AI model files by the company that developed the model. Keep a separate record of who published a particular checkpoint or quantisation. Open a company to see the models, assistants and recipes that belong together.

Spark Library builds one self-contained HTML file from a JSON snapshot. It works offline or behind a private HTTPS endpoint. The page includes search, grid and list views, file sizes, checksums and copyable paths. It has no backend, credentials, telemetry, external scripts or write controls.

## Try the fictional demo

Use Python 3.10 or later. The builder uses the standard library.

```sh
python3 build.py example.json dist/index.html
python3 -B -m unittest -v
```

Open `dist/index.html` in a browser. Press `/` to search, select a result for file details and press Escape to close the details panel.

## Make your own catalogue

Copy [example.json](example.json) outside the checkout. Keep the input and rendered page private. **The rendered HTML contains every path, note and checksum supplied to the viewer.** It is a static snapshot. Rebuild it after each inventory change.

```sh
mkdir -p "$HOME/.local/share/model-catalogue"
cp -n example.json "$HOME/.local/share/model-catalogue/catalogue.json"
# Edit the copy, then build the page.
python3 build.py "$HOME/.local/share/model-catalogue/catalogue.json" "$HOME/.local/share/model-catalogue/site/index.html"
```

For hosted use, serve only the generated HTML file through an access-controlled private service. Keep raw inventories and model storage outside its document root. The viewer has no built-in login or NAS access. Links to GitHub and Hugging Face open only when selected.

## Inventory fields

| Field | Meaning |
| --- | --- |
| `date`, `storage` | Human-readable capture date and storage label |
| `folders` | NAS folders, counted once each in storage totals |
| `local` | Model folders that only exist on a compute node, excluded from NAS totals |
| `recipes` | Recipe records referring to NAS folder IDs. An empty list of folder IDs marks a missing recipe bundle |

A folder needs a unique `id`, `title`, `owner`, `path`, `cat` and a nonempty `files` array. Each file is a triple of relative name, byte count and SHA-256 digest or `null` when unknown. Supported categories are `Models`, `Assistants`, `Runtime`, `Adapters`, `Studio` and `Metadata`.

Use `company` on models and assistants to group them by the developer of the base model. Use `family` for the shorter display name. For a draft model supplied by another publisher, retain that publisher in `owner` and group it with its target model. If a NAS folder also exists on a Spark, use `replica` for the Spark location to avoid counting it twice. An optional `pin` records the verified source catalogue SHA-256. Only supply a verified `pin` after checking the original inventory.

For a Hugging Face link, use the Hub owner, repository name as `title` and a full 40-character revision in `rev`. Recipes use a GitHub `owner/repo` slug in `git`. Optional fields include `rev`, `checkout`, `note` and `archive` with `path` and `hash`. See [build.py](build.py) for validation.

The builder validates the supplied data and embeds an allowlist of fields. It does not inspect weights, verify files on disk, infer parent organisations or query running services.
