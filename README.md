# Company Knowledge AI

**A document-grounded AI assistant with multi-document retrieval, OCR, conversation memory, document management, and a RAG evaluation dashboard.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Netlify-00C7B7?logo=netlify&logoColor=white)](https://ragbasedchatbot.netlify.app/) [![React](https://img.shields.io/badge/Frontend-React-149ECA?logo=react&logoColor=white)](https://react.dev/) [![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

**Live application:** https://ragbasedchatbot.netlify.app/  
**Repository:** https://github.com/ADVAIT135/company-rag-chatbot

## Overview

Company Knowledge AI is a retrieval-augmented generation (RAG) application designed to answer questions using uploaded documents rather than relying solely on a language model's general knowledge. It combines document ingestion, vector-based retrieval, Google Gemini answer generation, and source references in a browser-based interface.

The project demonstrates a practical knowledge-assistant workflow for internal documentation, including banking operations and policy-style materials. **It is a portfolio prototype, not a production-approved system for confidential bank or customer data.**

## Features

- **Multi-document ingestion:** Upload and index PDF, DOCX, and TXT files.
- **Scanned-PDF OCR:** Extract selectable text with PDF.js and apply Tesseract.js OCR to pages with insufficient text.
- **Document library:** List indexed documents and replace or delete their indexed chunks using an admin token.
- **Document-specific retrieval:** Restrict questions to selected indexed documents, or search across the knowledge base.
- **Conversational Q&A:** Ask follow-up questions with a limited recent-message history.
- **Grounded answers:** Generate answers with Google Gemini using retrieved document context and display source filenames/page numbers.
- **RAG evaluation dashboard:** Run test questions, check expected answer phrases and source filenames, and measure response latency.
- **Serverless deployment:** React/Vite frontend with Netlify Functions and Upstash Vector.

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React, Vite, JavaScript | User interface and production build |
| Hosting/API | Netlify, Netlify Functions | Static hosting and serverless endpoints |
| Document parsing | PDF.js (`pdfjs-dist`), Mammoth | PDF and DOCX text extraction |
| OCR | Tesseract.js | Text recognition for scanned PDF pages |
| Vector search | Upstash Vector | Store and retrieve indexed document chunks |
| Embeddings | Upstash Vector embedding configuration | Vectorize text for semantic retrieval |
| Answer generation | Google Gemini | Produce document-grounded responses |

## How It Works

1. **Upload:** An admin selects one or more supported documents.
2. **Extract:** The browser extracts text; PDF pages with too little selectable text are sent through OCR.
3. **Index:** The backend splits extracted text into chunks and stores them in Upstash Vector with document metadata.
4. **Retrieve:** A user asks a question, optionally limiting the search to selected documents.
5. **Generate:** The backend retrieves relevant chunks and supplies them as context to Gemini.
6. **Reference:** The UI displays the answer and returned source references.
7. **Evaluate:** An admin runs labeled test questions to inspect answer-phrase matches, source matches, and latency.

## Project Structure

```text
company-rag-chatbot/
├── src/
│   ├── main.jsx
│   ├── style.css
│   ├── DocumentManager.jsx
│   ├── DocumentSelector.jsx
│   ├── documentExtract.js
│   └── EvaluationDashboard.jsx
├── netlify/
│   └── functions/
│       ├── _shared.mjs
│       ├── chat.mjs
│       ├── ingest.mjs
│       ├── documents.mjs
│       ├── document-options.mjs
│       └── evaluate.mjs
├── index.html
├── package.json
├── netlify.toml
└── README.md
```

## Local Setup

### Prerequisites

- Node.js and npm compatible with the versions specified by the project
- A Google Gemini API key
- An Upstash Vector index configured for the application's embedding and query workflow
- Netlify environment configuration for the serverless functions

### Install and build

```bash
 git clone https://github.com/ADVAIT135/company-rag-chatbot.git
 cd company-rag-chatbot
 npm install
 npm run build
```

To run the frontend during development:

```bash
npm run dev
```

For local testing that also invokes Netlify Functions, use the Netlify CLI with the required environment variables configured. Running Vite alone does not automatically provide the `/api/*` serverless endpoints.

### Environment variables

Configure these in your Netlify site's environment settings (and in a **gitignored** local environment file when developing locally):

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API credential |
| `GEMINI_MODEL` | Gemini model selection |
| `UPSTASH_VECTOR_REST_URL` | Upstash Vector endpoint |
| `UPSTASH_VECTOR_REST_TOKEN` | Upstash Vector access token |
| `ADMIN_UPLOAD_TOKEN` | Admin operations and evaluation access |
| `CHAT_ACCESS_TOKEN` | Chat endpoint access |

**Never commit real tokens or API keys to GitHub.**

### Netlify deployment

The project uses `npm run build` to generate the Vite production output in `dist`. Configure Netlify to publish `dist` and use `netlify/functions` for functions. The `/api/*` redirect should map requests to the matching Netlify Function. Deploy by committing changes to the connected repository.

## Using the Application

1. Open the [live demo](https://ragbasedchatbot.netlify.app/).
2. Enter the admin token to upload or manage documents.
3. Upload PDF, DOCX, or TXT files and wait for indexing results.
4. Enter the chat access token.
5. Optionally choose specific documents to search.
6. Ask a question, review the answer, and inspect the returned sources.
7. Use the **RAG Evaluation Dashboard** to run test cases and review results.

**Do not upload confidential business records, customer information, credentials, or regulated data to the public demo.**

## Development Milestones

| Phase | Capability | Status |
| --- | --- | --- |
| 1 | Core document-grounded RAG chatbot | Completed |
| 2.1 | Recent conversation memory | Completed |
| 2.2 | Document listing, replacement, deletion | Completed |
| 2.3 | Document-specific retrieval | Completed |
| 2.4 | OCR for scanned PDFs | Completed and manually tested |
| 2.5 | Initial RAG evaluation dashboard | Implemented and manually tested |
| 2.6 | Enhanced authentication and security | Planned |

## Phase 2.5: Evaluation

The evaluation dashboard currently supports:

- HTTP response status and response time per question
- Case-insensitive **exact phrase** matching against an expected answer phrase
- Exact filename matching against returned sources
- Optional document-scope restrictions
- Display of answers and returned source references

### Observed manual tests

The following results were observed in a small, fictional banking-policy test scenario. They are **individual test observations**, not benchmark guarantees.

| Scenario | Observed result | Latency |
| --- | --- | ---: |
| Unregistered mobile number | Correctly identified additional identity verification; expected phrase and source matched | 1,486 ms |
| Verification procedures | Answer identified bank-approved security procedures; expected source returned | 3,067 ms |
| Unsupported transaction limit | Did not invent a maximum transaction limit; expected source returned | 3,901 ms |
| Mobile-number update channel | Answer identified an approved banking channel; expected source returned | 1,264 ms |

**Limitations:** The phrase check is not semantic accuracy, and a matching source filename does not prove that a specific cited passage supports every claim. Citation accuracy and factual faithfulness still require manual source inspection or additional automated evaluation. The small sample does not establish a general accuracy or latency service-level objective.

## Current Constraints and Security Notes

- Access currently relies on shared chat/admin bearer tokens, not individual user accounts or role-based access control.
- Uploaded document chunks are held in a shared knowledge base; document selection is a retrieval filter, **not a per-user authorization boundary**.
- OCR currently uses English recognition. The implementation limits PDFs to 100 pages and OCR processing to 15 pages per file.
- OCR may introduce recognition errors, especially with low-quality scans.
- Recent conversation context is maintained in browser state and resets when the page is refreshed or the chat is cleared.
- The evaluation dashboard uses lightweight deterministic checks rather than a comprehensive RAG benchmark.
- A production deployment would require stronger identity controls, tenant/document authorization, rate limits, audit logging, data retention controls, and security review.

## Roadmap

- [ ] Individual user authentication and role-based authorization
- [ ] Document-level access controls and safer tenant isolation
- [ ] API rate limiting and audit logging
- [ ] Passage-level citation validation
- [ ] Larger, versioned evaluation datasets and semantic/faithfulness metrics
- [ ] Improved OCR quality checks and multilingual support
- [ ] Operational monitoring and error reporting

## Author

**Advait Gurunath Chavan**  
Banking operations and applied AI project portfolio  
[GitHub](https://github.com/ADVAIT135)

---

*Built as a hands-on RAG engineering project, connecting document workflows, retrieval, generative AI, and practical evaluation.*
