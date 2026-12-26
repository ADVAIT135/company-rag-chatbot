# Phase 2.2 integration (keep Phase 2.1 chat memory)

1. Add `netlify/functions/documents.mjs` and `src/DocumentManager.jsx` to the indicated paths.
2. Open `src/main.jsx` and add `import DocumentManager from './DocumentManager.jsx';` near the other imports.
3. In `App()` locate the existing sidebar (`<aside>`) and insert `<DocumentManager adminToken={admin} />` immediately before its closing `</aside>`.
4. Commit the three changes and let Netlify rebuild. No new environment variables are needed.
5. Enter the admin token, click **Refresh document list**, then test replacement and deletion with disposable sample files.

## Behavior and cautions

- The list groups vectors by exact `metadata.name`. Existing documents indexed by the earlier ingestion function already use this metadata.
- **Replace** retains the original document name, but reads the selected replacement file's contents. The new chunks are indexed before old chunks are removed. It is not a fully atomic transaction; if deletion fails, both versions can temporarily coexist.
- **Delete** permanently removes the selected document's chunks from the shared Upstash index. It cannot recover original files.
- A document name is not a secure identity; this MVP treats identical filenames as one document. Use unique filenames.
- Scanning is capped at 10,000 chunks. Large indexes require a proper metadata/catalog database and background jobs.
- No per-user document permissions, tenant isolation, audit log, or production-grade authorization. Keep this admin-only and use non-confidential test documents.
- The chat function remains unchanged and continues searching the shared index.
