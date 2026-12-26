import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';

import './style.css';

import DocumentManager from './DocumentManager.jsx';
import DocumentSelector from './DocumentSelector.jsx';
import { extractDocument } from './documentExtract.js';

// PDF.js worker configuration
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

// Extract text from PDF, DOCX, and TXT files
async function extract(file) {
  const ext = file.name.split('.').pop().toLowerCase();

  if (ext === 'txt') {
    return [
      {
        page: 1,
        text: await file.text()
      }
    ];
  }

  if (ext === 'docx') {
    const result = await mammoth.extractRawText({
      arrayBuffer: await file.arrayBuffer()
    });

    return [
      {
        page: 1,
        text: result.value
      }
    ];
  }

  if (ext === 'pdf') {
    const pdf = await pdfjs.getDocument({
      data: await file.arrayBuffer()
    }).promise;

    const pages = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();

      pages.push({
        page: i,
        text: content.items.map(item => item.str).join(' ')
      });
    }

    return pages;
  }

  throw new Error('Unsupported file format');
}

// API request helper
async function call(endpoint, payload, token) {
  const response = await fetch('/api/' + endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json().catch(() => ({
    error: 'Invalid server response'
  }));

  if (!response.ok) {
    throw new Error(result.error || 'Request failed');
  }

  return result;
}

function App() {
  // Authentication tokens
  const [token, setToken] = useState('');
  const [admin, setAdmin] = useState('');

  // Document upload state
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [results, setResults] = useState([]);

  // Chat state
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);

  // Phase 2.3: Document-specific retrieval
  const [selectedDocuments, setSelectedDocuments] = useState([]);

  // Upload and index multiple documents
  async function upload() {
    if (!files.length || busy) return;

    setBusy(true);
    setResults([]);

    const outcomes = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      setStatus(
        `Indexing ${i + 1}/${files.length}: ${file.name}`
      );

      try {
        const pages = await extractDocument(
            file,
            message => setStatus(message)
          );

        if (!pages.some(page => page.text.trim())) {
          throw new Error(
            'No extractable text; scanned PDFs require OCR'
          );
        }

        const result = await call(
          'ingest',
          {
            name: file.name,
            pages
          },
          admin
        );

        outcomes.push({
          name: file.name,
          ok: true,
          message: `${result.chunks} chunks indexed`
        });

      } catch (error) {
        outcomes.push({
          name: file.name,
          ok: false,
          message: error.message
        });
      }

      setResults([...outcomes]);
    }

    const successful = outcomes.filter(
      item => item.ok
    ).length;

    setStatus(
      `Finished: ${successful}/${files.length} files indexed`
    );

    setBusy(false);
  }

  // Send question with conversation history and document selection
  async function ask(event) {
    event.preventDefault();

    if (!question.trim() || busy) return;

    const text = question.trim();

    // Phase 2.1: Recent conversation memory
    const history = messages
      .filter(
        message =>
          message.role === 'you' ||
          message.role === 'assistant'
      )
      .slice(-6)
      .map(message => ({
        role:
          message.role === 'you'
            ? 'user'
            : 'assistant',
        content: message.text.slice(0, 1200)
      }));

    setQuestion('');

    setMessages(previous => [
      ...previous,
      {
        role: 'you',
        text
      }
    ]);

    setBusy(true);

    try {
      // Phase 2.3: Pass selected documents to backend
      const result = await call(
        'chat',
        {
          question: text,
          history,
          selectedDocuments
        },
        token
      );

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          text: result.answer,
          sources: result.sources
        }
      ]);

    } catch (error) {
      setMessages(previous => [
        ...previous,
        {
          role: 'error',
          text: error.message
        }
      ]);

    } finally {
      setBusy(false);
    }
  }

  // Clear current conversation
  function clearChat() {
    setMessages([]);
  }

  return (
    <main>

      {/* Application Header */}
      <header>
        <h1>📚 Company Knowledge AI</h1>

        <p>
          Multi-document RAG assistant with contextual
          follow-up questions and document-specific retrieval
        </p>
      </header>

      <div className="layout">

        {/* Knowledge Base Sidebar */}
        <aside>

          <h2>Knowledge Base</h2>

          {/* Admin Authentication */}
          <label>
            Admin upload token

            <input
              type="password"
              value={admin}
              onChange={event =>
                setAdmin(event.target.value)
              }
              placeholder="Admin token"
            />
          </label>

          {/* Multiple Document Upload */}
          <label>
            Choose documents (.pdf, .docx, .txt)

            <input
              type="file"
              multiple
              accept=".pdf,.docx,.txt"
              onChange={event => {
                setFiles(
                  Array.from(event.target.files || [])
                );

                setResults([]);
                setStatus('');
              }}
            />
          </label>

          <p>
            {files.length
              ? `${files.length} file(s) selected`
              : 'Select one or more documents'}
          </p>

          {/* Selected Files */}
          {files.length > 0 && (
            <ul>
              {files.map((file, index) => (
                <li key={index}>
                  {file.name}
                </li>
              ))}
            </ul>
          )}

          {/* Index Documents */}
          <button
            type="button"
            disabled={
              !files.length ||
              !admin ||
              busy
            }
            onClick={upload}
          >
            Index {files.length || ''} document
            {files.length === 1 ? '' : 's'}
          </button>

          {/* Upload Status */}
          <p role="status">
            {status}
          </p>

          {/* Individual Upload Results */}
          {results.length > 0 && (
            <ul>
              {results.map((result, index) => (
                <li key={index}>
                  {result.ok ? '✅' : '❌'}{' '}
                  {result.name}: {result.message}
                </li>
              ))}
            </ul>
          )}

          <small>
            Documents are stored in a shared knowledge base.
            Do not upload confidential information.
          </small>

          {/* Phase 2.2: Document Management */}
          <DocumentManager
            adminToken={admin}
          />

        </aside>

        {/* Chat Interface */}
        <section>

          {/* Chat Authentication */}
          <label>
            Chat access token

            <input
              type="password"
              value={token}
              onChange={event =>
                setToken(event.target.value)
              }
              placeholder="Chat token"
            />
          </label>

          {/* Phase 2.3: Document-Specific Retrieval */}
          <DocumentSelector
            token={token}
            selected={selectedDocuments}
            onChange={setSelectedDocuments}
          />

          {/* Conversation Controls */}
          <div className="chat-toolbar">

            <strong>
              Conversation
            </strong>

            <button
              type="button"
              onClick={clearChat}
              disabled={
                busy ||
                !messages.length
              }
            >
              New Chat / Clear History
            </button>

          </div>

          {/* Conversation History */}
          <div
            className="chat"
            aria-live="polite"
          >

            {messages.length === 0 ? (

              <p>
                Ask a question about your indexed documents.
                Follow-up questions will use recent
                conversation context.
              </p>

            ) : (

              messages.map((message, index) => (

                <article
                  key={index}
                  className={message.role}
                >

                  <strong>
                    {message.role}
                  </strong>

                  <p>
                    {message.text}
                  </p>

                  {/* Retrieved Sources */}
                  {message.sources?.length > 0 && (

                    <details>

                      <summary>
                        Retrieved sources
                      </summary>

                      <ul>
                        {message.sources.map(
                          (source, sourceIndex) => (

                            <li key={sourceIndex}>
                              [{sourceIndex + 1}]{' '}
                              {source.name},
                              page {source.page}
                            </li>

                          )
                        )}
                      </ul>

                    </details>

                  )}

                </article>

              ))

            )}

          </div>

          {/* Chat Input */}
          <form onSubmit={ask}>

            <input
              aria-label="Question"
              value={question}
              onChange={event =>
                setQuestion(event.target.value)
              }
              placeholder="Ask a question or follow-up..."
            />

            <button
              type="submit"
              disabled={
                !token ||
                busy ||
                !question.trim()
              }
            >
              Ask
            </button>

          </form>

          {/* Conversation Memory Information */}
          <small>
            Conversation memory is kept only in this browser
            tab and resets on refresh or New Chat.
            The latest six conversation messages are sent
            to the backend to resolve follow-up questions.
          </small>

        </section>

      </div>

    </main>
  );
}

// Render Application
createRoot(
  document.getElementById('root')
).render(<App />);
