# Phase 2.4: OCR for scanned PDFs

## Install dependency

In your existing repository, run `npm install tesseract.js` and commit the updated `package.json` and `package-lock.json`. The OCR worker downloads language data at runtime; the browser needs network access for its first use.

## Add helper

Add `src/documentExtract.js` from this ZIP.

## Update `src/main.jsx`

1. Add: `import { extractDocument } from './documentExtract.js';`
2. Remove the old `extract(file)` function and its `mammoth`, `pdfjs-dist`, and PDF worker setup imports/assignment. Keep your React imports and all other components.
3. In the existing `upload()` function replace:

   `const pages = await extract(file);`

   with:

   `const pages = await extractDocument(file, message => setStatus(message));`

## Update `src/DocumentManager.jsx`

1. Add: `import { extractDocument } from './documentExtract.js';`
2. Remove the old `extract(file)` function and its `mammoth`, `pdfjs-dist`, and PDF worker setup imports/assignment.
3. In the existing `replace(name)` function replace:

   `const pages = await extract(file);`

   with:

   `const pages = await extractDocument(file, message => setStatus(message));`

## Deploy and test

- Commit the new helper, two updated React files, and dependency files.
- Test a normal text PDF (should use PDF.js text extraction).
- Test a 1-3 page scanned English PDF (should show OCR progress).
- Test replacement with a scanned PDF.
- Verify the retrieved sources still report PDF page numbers.

## Limitations

- English OCR only. Other languages require configuring Tesseract language packs.
- Maximum 15 OCR pages per PDF to control browser CPU/memory; backend still caps 100 pages, 120 chunks, and 100k characters.
- OCR is client-side and may be slow on mobile or low-memory devices. First use downloads OCR runtime and language assets.
- OCR quality depends on scan resolution, rotation, handwriting, and layout. Tables may be inaccurate.
- This does not change authentication or document permissions. Use non-confidential sample files.
