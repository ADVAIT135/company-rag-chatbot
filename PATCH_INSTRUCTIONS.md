# Phase 2.3: Document-specific retrieval

Add `netlify/functions/document-options.mjs` and `src/DocumentSelector.jsx` to your repository.
Replace `netlify/functions/chat.mjs` with the included file (retains Phase 2.1 memory and greetings).

In your existing `src/main.jsx`:

1. Add near the other imports:

   `import DocumentSelector from './DocumentSelector.jsx';`

2. In `App()`, after your `messages` state declaration, add:

   `const [selectedDocuments, setSelectedDocuments] = useState([]);`

3. In the chat section, after the **Chat access token** label and before the conversation toolbar, insert:

   `<DocumentSelector token={token} selected={selectedDocuments} onChange={setSelectedDocuments} />`

4. In `ask()`, change the API payload from:

   `call('chat', { question: text, history }, token)`

   to:

   `call('chat', { question: text, history, selectedDocuments }, token)`

5. Commit and deploy. No environment variables change.

## Test

- Load document names using the chat token.
- Leave all unchecked: queries search the entire shared index.
- Check one resume file: questions should retrieve only that file.
- Check two files: retrieval may use either or both.
- Click Search all: unrestricted search resumes.
- Verify follow-up questions still work.

## Security note

**This is a user-selected search filter, NOT document authorization.** A chat-token holder can clear the filter or send their own API request. Do not use this for confidential or multi-tenant data. Phase 2.6 must add server-side identity and permission enforcement.
