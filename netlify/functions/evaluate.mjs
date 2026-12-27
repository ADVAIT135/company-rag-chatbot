import {
  auth,
  json,
  fail
} from './_shared.mjs';

import chat from './chat.mjs';

export default async function handler(req) {
  // Allow POST requests only
  if (req.method !== 'POST') {
    return json(
      { error: 'Method not allowed' },
      405
    );
  }

  // Admin authentication
  if (!auth(req, process.env.ADMIN_UPLOAD_TOKEN)) {
    return json(
      { error: 'Unauthorized' },
      401
    );
  }

  try {
    const { cases } = await req.json();

    // Limit evaluation requests
    if (
      !Array.isArray(cases) ||
      cases.length < 1 ||
      cases.length > 3
    ) {
      return json(
        {
          error: 'Submit 1 to 3 test cases per run.'
        },
        400
      );
    }

    if (!process.env.CHAT_ACCESS_TOKEN) {
      throw new Error(
        'CHAT_ACCESS_TOKEN missing'
      );
    }

    const results = [];

    // Run each test sequentially
    for (const test of cases) {
      if (
        typeof test.question !== 'string' ||
        !test.question.trim() ||
        test.question.length > 1000 ||
        typeof test.expectedAnswer !== 'string' ||
        test.expectedAnswer.length > 500 ||
        typeof test.expectedSource !== 'string' ||
        test.expectedSource.length > 180 ||
        !Array.isArray(test.selectedDocuments) ||
        test.selectedDocuments.length > 10 ||
        test.selectedDocuments.some(
          name =>
            typeof name !== 'string' ||
            name.length > 180
        )
      ) {
        return json(
          { error: 'Invalid test case.' },
          400
        );
      }

      const started = performance.now();

      // Call existing chatbot logic
      const syntheticRequest = new Request(
        'https://local.invalid/api/chat',
        {
          method: 'POST',
          headers: {
            Authorization:
              `Bearer ${process.env.CHAT_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            question: test.question,
            history: [],
            selectedDocuments:
              test.selectedDocuments
          })
        }
      );

      const response = await chat(
        syntheticRequest
      );

      const elapsedMs = Math.round(
        performance.now() - started
      );

      const payload = await response.json();

      const answer = String(
        payload.answer || ''
      );

      const sources = Array.isArray(
        payload.sources
      )
        ? payload.sources
        : [];

      // Basic evaluation checks
      const expectedAnswerFound =
        test.expectedAnswer.trim()
          ? answer.toLowerCase().includes(
              test.expectedAnswer
                .trim()
                .toLowerCase()
            )
          : null;

      const expectedSourceFound =
        test.expectedSource.trim()
          ? sources.some(
              source =>
                source.name ===
                test.expectedSource.trim()
            )
          : null;

      results.push({
        question: test.question,
        answer,
        sources,
        latencyMs: elapsedMs,
        status: response.status,
        error: response.ok
          ? null
          : String(
              payload.error || 'Request failed'
            ),
        expectedAnswerFound,
        expectedSourceFound
      });
    }

    return json({ results });

  } catch (error) {
    return fail(error);
  }
}
