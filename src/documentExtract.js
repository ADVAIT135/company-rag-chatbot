import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export async function extractDocument(file, onProgress = () => {}) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return [{ page: 1, text: await file.text() }];
  if (ext === 'docx') {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return [{ page: 1, text: result.value }];
  }
  if (ext !== 'pdf') throw Error('Unsupported file format');
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  let worker = null;
  let ocrPages = 0;
  try {
    if (pdf.numPages > 100) throw Error('PDF exceeds 100-page limit');
    for (let i = 1; i <= pdf.numPages; i++) {
      onProgress(`Extracting page ${i}/${pdf.numPages}`);
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let text = content.items.map(x => x.str || '').join(' ').trim();
      if (text.replace(/\s/g, '').length < 30) {
        if (++ocrPages > 15) throw Error('More than 15 pages require OCR. Split this PDF into smaller files.');
        if (!worker) worker = await createWorker('eng');
        onProgress(`Running OCR on page ${i}/${pdf.numPages}`);
        const viewport = page.getViewport({ scale: 1.6 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw Error('Canvas unavailable');
        try {
          await page.render({ canvasContext: ctx, viewport }).promise;
          text = (await worker.recognize(canvas)).data.text.trim();
        } finally { canvas.width = 0; canvas.height = 0; }
      }
      pages.push({ page: i, text });
    }
  } finally {
    try { if (worker) await worker.terminate(); } finally { await pdf.destroy(); }
  }
  return pages;
}
