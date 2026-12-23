# 📚 Company Knowledge AI

### Ask questions about your documents, not the entire internet.

**Company Knowledge AI** is a lightweight, serverless Retrieval-Augmented Generation (RAG) chatbot that turns uploaded documents into a searchable knowledge base. It retrieves relevant passages from **Upstash Vector** and uses **Google Gemini** to answer questions with source references.

Built with **React + Vite**, **Netlify Functions**, **Upstash Vector**, and the **Gemini API**. No dedicated Python backend required.

> **Status:** Working prototype / portfolio project. Not yet suitable for confidential company documents or production multi-user access.

## ✨ Features

- **Chat with documents:** Ask natural-language questions about indexed content.
- **Multiple file formats:** Upload text-based **PDF**, **DOCX**, and **TXT** files.
- **Semantic search:** Find related passages even when the wording differs from the question.
- **Grounded AI responses:** Gemini is prompted to answer from retrieved excerpts rather than general knowledge.
- **Source references:** View the filenames and page labels of retrieved passages.
- **Persistent vector index:** Upstash stores searchable text chunks between deployments.
- **Serverless deployment:** Netlify hosts the React UI and API functions.
- **Basic access controls:** Separate shared tokens for uploading documents and using chat.
- **Responsive interface:** Designed for desktop and mobile browsers.

## 🧰 Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React, Vite, CSS | Chat UI and file upload |
| Hosting | Netlify | Static site and serverless functions |
| API | Netlify Functions (JavaScript) | Ingestion, retrieval, and generation |
| Document extraction | PDF.js, Mammoth | Extract PDF and DOCX text in the browser |
| Vector search | Upstash Vector | Store chunks, create embeddings, semantic retrieval |
| LLM | Google Gemini API | Generate answers from retrieved context |

## 🔄 How RAG Works

**Indexing:** Upload document → extract text → split into overlapping chunks → Upstash creates embeddings → store chunks with source metadata.

**Question answering:** User question → Upstash semantic search → top matching passages → Gemini generates a grounded answer → show answer and retrieved sources.

The current implementation uses Upstash's **built-in embedding model**. Choose an index with built-in embeddings, not one that requires you to supply vectors.

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- A Netlify account
- An Upstash Vector index with a built-in embedding model
- A Google AI Studio API key with access to a supported Gemini model

### Local setup

1. Clone the repository:

   ```bash
   git clone https://github.com/ADVAIT135/company-rag-chatbot.git
   cd company-rag-chatbot
   npm install
   ```

2. Create a local `.env` file (never commit it):

   ```dotenv
   GEMINI_API_KEY=your_gemini_key
   GEMINI_MODEL=your_supported_gemini_model
   UPSTASH_VECTOR_REST_URL=your_upstash_rest_url
   UPSTASH_VECTOR_REST_TOKEN=your_upstash_rest_token
   ADMIN_UPLOAD_TOKEN=your_long_random_admin_token
   CHAT_ACCESS_TOKEN=your_different_long_random_chat_token
   ```

3. Start with Netlify's local function runtime:

   ```bash
   npx netlify dev
   ```

   **Note:** `npm run dev` starts only Vite; it does not provide the `/api/chat` and `/api/ingest` Netlify Functions routes.

### Deploy to Netlify

1. Import this GitHub repository into Netlify.
2. Use build command **`npm run build`** and publish directory **`dist`**. The `netlify.toml` file configures the functions directory and API redirects.
3. Add the six environment variables above in **Netlify → Project configuration → Environment variables**. Make sure secrets are available to **Functions**.
4. Trigger a fresh deploy.
5. Open the deployed site, enter the admin upload token, and index a sample document.
6. Enter the chat access token and ask a question grounded in that document.

**Never put secrets in `VITE_` variables or commit them to GitHub.**

## 🧪 Example Workflow

1. Upload a sample employee handbook or FAQ document.
2. Click **Index document** and wait for the chunk count.
3. Ask: **“What does the document say about leave approvals?”**
4. Review the answer and expand **Retrieved sources** to inspect filename and page references.

> Answers depend on the uploaded documents. The model should say when the retrieved excerpts do not support an answer. Always verify important claims against the original source.

## 🗂️ Project Structure

```text
company-rag-chatbot/
├── src/
│   ├── main.jsx                 # React UI, upload extraction, chat
│   └── style.css                # Responsive styles
├── netlify/
│   └── functions/
│       ├── _shared.mjs          # Auth, JSON helpers, Upstash requests
│       ├── ingest.mjs           # Chunk and index document text
│       └── chat.mjs             # Retrieve passages and call Gemini
├── index.html
├── package.json
└── netlify.toml
```

## 🔐 Security and Limitations

This is a **demonstration MVP**, not a production-ready enterprise knowledge system:

- Shared tokens are **not user authentication** or per-document authorization. Anyone with the chat token can query the shared index.
- Extracted document chunks are stored in Upstash; retrieved context and questions are sent to Gemini. Review the providers' data policies before using sensitive information.
- Scanned/image-only PDFs need OCR. DOCX page references are currently approximate.
- Ingestion is limited to **100 pages, 120 chunks, and approximately 100,000 extracted characters** per document.
- Retrieved-source references are not independently verified citations.
- No per-document deletion, user isolation, rate limiting, or audit logging is implemented.
- Free tiers and model availability vary; zero cost and unlimited requests are not guaranteed.

**Before production:** Add SSO, permission-aware retrieval, rate limiting, observability, document lifecycle controls, and security testing.

## 🛣️ Roadmap

- [ ] User sign-in and role-based document permissions
- [ ] Source previews with highlighted passages
- [ ] Document list, update, and deletion
- [ ] OCR for scanned PDFs
- [ ] Better chunking and retrieval evaluation
- [ ] Chat history and conversation management
- [ ] Usage monitoring and rate limiting

## 🙌 About

A hands-on project exploring **RAG, semantic search, serverless architecture, and grounded generative AI**.

If you find it useful, consider starring the repository! ⭐
