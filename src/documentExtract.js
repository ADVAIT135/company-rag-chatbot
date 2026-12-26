import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

/** Extract text; OCR only PDF pages without usable selectable text. */
export async function extractDocument(file, onProgress = () => {}) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return [{ page: 1, text: await file.text() }];
  if (ext === 'docx') {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return [{ page: 1, text: result.value }];
  }
  if (ext !== 'pdf') throw Error('Unsupported file format');

  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  if (pdf.numPages > 100) throw Error('PDF exceeds the 100-page ingestion limit');
  const pages = [];
  let worker = null;
  let ocrPages = 0;
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      onProgress(`Extracting page ${i}/${pdf.numPages}`);
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let text = content.items.map(item => item.str || '').join(' ').trim();
      // Keep selectable text whenever possible. OCR is slower and less reliable.
      if (text.replace(/\s/g, '').length < 30) {
        if (++ocrPages > 15) throw Error('More than 15 pages require OCR. Split the scanned PDF into smaller files.');
        if (!worker) worker = await createWorker('eng');
        onProgress(`Running OCR on scanned page ${i}/${pdf.numPages}`);
        const viewport = page.getViewport({ scale: 1.6 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw Error('Canvas is unavailable for OCR');
        try {
          await page.render({ canvasContext: ctx, viewport }).promise;
          const result = await worker.recognize(canvas);
          text = result.data.text.trim();
        } finally { canvas.width = 0; canvas.height = 0; }
      }
      pages.push({ page: i, text });
    }
  } finally {
    if (worker) await worker.terminate();
    await pdf.destroy();
  }
  return pages;
}
