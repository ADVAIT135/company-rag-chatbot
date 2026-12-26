# 📚 Company Knowledge AI | Multi-Document RAG Chatbot

**Chat with multiple documents using semantic search and Google Gemini.**

A serverless Retrieval-Augmented Generation (RAG) application that indexes PDF, DOCX, and TXT files into a shared knowledge base, retrieves relevant passages, and generates document-grounded answers with source references. The chatbot also handles common conversational messages such as greetings and thanks without unnecessarily searching documents.

[🚀 Live Demo](https://ragbasedchatbot.netlify.app/) · [💻 GitHub Repository](https://github.com/ADVAIT135/company-rag-chatbot)

> **Project status:** Working portfolio prototype. The live application requires access tokens; it is not an unrestricted public demo or a production-ready enterprise document system.

## ✨ Features

- **📁 Multi-document upload:** Select several PDF, DOCX, or TXT files together, including mixed formats.
- **📊 Per-file indexing progress:** Files are processed sequentially, with individual success/failure results.
- **🔎 Semantic search:** Upstash Vector searches relevant chunks across all indexed documents.
- **🤖 Gemini-powered answers:** Generates responses using retrieved document passages.
- **📌 Source references:** Displays retrieved filenames and PDF page numbers when available.
- **💬 Natural conversation:** Responds to common greetings, thanks, and acknowledgments without a vector search or LLM call.
- **☁️ Serverless architecture:** React frontend and Netlify Functions backend.
- **🔐 Basic token protection:** Separate shared tokens for uploads and chat requests.
- **📱 Responsive UI:** Works across desktop and mobile layouts.

**Note:** Natural replies are rule-based for a defined set of short phrases. Full multi-turn conversation memory is not yet implemented.

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, CSS |
| Hosting & API | Netlify, Netlify Functions |
| Answer generation | Google Gemini API |
| Embeddings & vector storage | Upstash Vector (built-in embedding model) |
| PDF extraction | PDF.js |
| DOCX extraction | Mammoth |
| Language | JavaScript |

## 🧠 How It Works

### Document indexing

1. Select one or more documents in the browser.
2. Extract text from each file using PDF.js, Mammoth, or native text reading.
3. Send each document separately to the `ingest` Netlify Function.
4. Validate and split extracted text into overlapping chunks.
5. Store text chunks and source metadata in Upstash Vector, which generates embeddings.
6. Display indexing results for each file.

### Chat flow

1. A user submits a message.
2. For a recognized greeting or short acknowledgment, the backend returns a natural response immediately.
3. Otherwise, the `chat` Function queries Upstash Vector for the five most relevant chunks across the shared index.
4. It sends those excerpts and the question to Google Gemini.
5. The UI displays the answer and retrieved source references.

**Important:** The chatbot searches a shared knowledge base, not only the files selected in the current upload session. It may retrieve chunks from multiple documents, but it does not guarantee coverage of every document in a single answer.

## 📂 Project Structure

```text
company-rag-chatbot/
├── src/
│   ├── main.jsx                 # React UI, multi-file upload, chat
│   └── style.css                # Responsive styling
├── netlify/
│   └── functions/
│       ├── _shared.mjs          # Shared auth and Upstash helpers
│       ├── ingest.mjs           # Document chunking and indexing
│       └── chat.mjs             # Social replies, retrieval, Gemini
├── index.html
├── package.json
└── netlify.toml
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- Netlify account
- Upstash Vector index **with a built-in embedding model**
- Google AI Studio API key and access to a supported Gemini model

### Local development

1. Clone the project and install dependencies:

   ```bash
   git clone https://github.com/ADVAIT135/company-rag-chatbot.git
   cd company-rag-chatbot
   npm install
   ```

2. Create a local `.env` file (never commit it):

   ```dotenv
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=your_supported_gemini_model
   UPSTASH_VECTOR_REST_URL=your_upstash_vector_rest_url
   UPSTASH_VECTOR_REST_TOKEN=your_upstash_vector_rest_token
   ADMIN_UPLOAD_TOKEN=your_long_random_admin_token
   CHAT_ACCESS_TOKEN=your_different_long_random_chat_token
   ```

3. Run the app with Netlify's local function runtime:

   ```bash
   npx netlify dev
   ```

   `npm run dev` starts Vite alone and does not serve the Netlify Functions API routes.

### Deploy to Netlify

1. Import the GitHub repository into Netlify.
2. Use build command `npm run build` and publish directory `dist`.
3. Ensure the functions directory is `netlify/functions` (configured in `netlify.toml`).
4. Configure all six environment variables above in Netlify, available to **Functions**.
5. Deploy and test with non-confidential documents.

Never expose API credentials in client-side `VITE_` variables or commit `.env` to GitHub.

## 🧪 Try It

1. Open the [live application](https://ragbasedchatbot.netlify.app/).
2. Enter your admin upload token.
3. Select multiple sample files, for example an employee handbook and a sample FAQ.
4. Click **Index 2 documents** and review the per-file status.
5. Enter your chat access token.
6. Ask: **“What do these documents say about leave approvals?”**
7. Expand **Retrieved sources** to inspect the filenames and page labels.
8. Say **“That's nice”** or **“Thank you”** to test the conversational-response handling.

Use fictional or public test documents only. Actual answers depend on what is indexed.

## 🔒 Security and Current Limitations

This is a **portfolio MVP**, not a secure multi-user enterprise system.

- The Upstash index is shared. Anyone with the chat token can query its contents.
- Shared tokens are not user accounts, role-based access control, or document permissions.
- Extracted chunks are stored in Upstash; retrieved context and questions are sent to Gemini.
- No individual document deletion, per-user isolation, or comprehensive audit logging.
- Scanned PDFs require OCR. DOCX page labels are approximate.
- The existing ingestion backend limits each document to **100 pages, 120 chunks, and about 100,000 extracted characters**.
- Source references show retrieved passages; citation accuracy is not independently verified.
- Natural conversational replies recognize common phrases, not arbitrary dialogue.
- Free-tier quotas, model availability, and costs can change.

Before using sensitive company information, add SSO, permission-aware retrieval, rate limiting, secure document lifecycle management, and appropriate privacy controls.

## 🛣️ Roadmap

- [x] PDF, DOCX, TXT ingestion
- [x] Multi-file selection and sequential indexing
- [x] Semantic search across the shared knowledge base
- [x] Gemini-generated document answers
- [x] Retrieved source references
- [x] Basic natural responses to greetings and acknowledgments
- [ ] Multi-turn conversation memory and follow-up question rewriting
- [ ] Document list, replacement, and deletion
- [ ] Restrict retrieval to selected documents or users
- [ ] OCR for scanned PDFs
- [ ] Retrieval and citation evaluation
- [ ] Authentication, authorization, audit logging, and rate limiting

## 👨‍💻 Author

**Advait Gurunath Chavan**  
Exploring applied AI, RAG, machine learning, analytics, and practical cloud deployment.

[GitHub](https://github.com/ADVAIT135) · [Project Source](https://github.com/ADVAIT135/company-rag-chatbot)

---

⭐ If this project is useful, consider starring the repository. Feedback and suggestions are welcome!
