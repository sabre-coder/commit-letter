# Client updates for Payload CMS

Turn selected page titles into an editable client report from the collection list. Rewrite the titles as verifiable changes, tick the ones to share, then save a Markdown update. A branded PDF is available through the optional offline editor.

![A simulated collection panel for a fictional ferry company, showing two checked entries in a client report and one omitted](preview.png)

**Experimental integration for Payload 3.** The [3.97.0 list source](https://github.com/payloadcms/payload/blob/v3.97.0/packages/ui/src/views/List/index.tsx) was checked for the slot and providers. Chrome tests ran the panel with substitute hooks and fictional rows. A native Payload build and installation remain untested. Try a development project with sample data first.

## Add it to one collection

1. Check [the config plugin](index.mjs), [client component](ClientUpdate.mjs), [selection logic](selection.mjs), [panel](picker.mjs) and [licences](../LICENSE.md). Use your own project's existing React, Payload and matching `@payloadcms/ui` packages. The root package manifest here is for the separate bb integration.
2. In this example the config lives in `src/payload.config.ts` and [the import map base](https://payloadcms.com/docs/custom-components/overview#component-paths) is `src`. Copy these files from the same revision, keeping the layout. Keep the editor out of any public static folder.

```text
src/
  payload.config.ts
  commit-letter/
    LICENSE-MIT
    LICENSE.md
    bb/
      model.mjs
      offline.mjs
      panel.mjs
      review.mjs
      styles.mjs
    payload/
      ClientUpdate.mjs
      index.d.mts
      index.mjs
      picker.mjs
      selection.mjs
```

3. Append the plugin after the existing plugins in your config. Use the slug of a regular editorial collection and a visible, single-value, top-level text field. The component path starts at the import map base directory. If it is the project root, use `/src/commit-letter/payload/ClientUpdate.mjs` here instead.

```ts
import { clientUpdate } from './commit-letter/payload/index.mjs'

const reportPlugin = clientUpdate({
  collection: 'pages',
  titleField: 'title',
  component: '/commit-letter/payload/ClientUpdate.mjs',
})

// In buildConfig, append reportPlugin to your plugins array.
// For a config with no other plugins, use plugins: [reportPlugin].
```

4. Restart your development server or regenerate the [import map](https://payloadcms.com/docs/custom-components/overview) with `payload generate:importmap`. Check the rendered page with a restricted test account. The plugin adds a single `beforeListTable` component. It adds no fields, database migrations, server hooks or API endpoints.
5. For a quick check, tick two published sample pages. Select **Review selected titles**. Confirm both are present and unchecked. Rewrite one, include it, give the project a name and save Markdown. Check the second title is missing from the file. Try a draft and confirm the selection is refused. Removing the plugin entry and regenerating the import map removes the panel.

## Before sharing

- Choose up to 40 rows on one ungrouped page. Make the configured title field visible. If drafts are enabled, also include Status and choose published documents. A missing title, unknown publication status on a drafts collection, deleted record or incomplete selection blocks the whole import.
- Skip collections with authentication, uploads, folders or trash enabled. Use a plain text value in the current language, up to 220 characters. The full list across all pages is unsupported.
- The panel checks selected IDs against the list already loaded in the browser. It copies only those titles. It makes no additional requests and writes nothing to the CMS. Existing admin scripts and extensions share the page. Use non-sensitive content and keep the usual access controls. A published title may still be confidential.
- The draft is a snapshot. Selecting other rows leaves it alone. Closing the panel, changing pages, refreshing or navigating can discard work. Save before leaving. A title by itself cannot prove what changed or when. Check each change and its section before including it.

## Output and licence

Markdown is free. The optional private HTML draft includes only the report fields and reviewed changes. Keep it private. You can reopen it offline and add branding. [One Commit Letter print licence](../README.md#licence-payment-requests) covers unlimited designed reports for one author. Existing licences apply. The panel makes no payments and sends no messages.

To test the selection rules with Node 22, run `node --test payload/client-update.test.mjs` from the repository root. The [list hooks](https://payloadcms.com/docs/admin/react-hooks#useselection) and [Payload plugin guide](https://payloadcms.com/docs/plugins/build-your-own) explain the host interfaces.
