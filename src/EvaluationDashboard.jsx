import React, { useState } from 'react';

const blankTest = () => ({
  question: '',
  expectedAnswer: '',
  expectedSource: '',
  selectedDocuments: ''
});

export default function EvaluationDashboard({ adminToken }) {
  const [tests, setTests] = useState([blankTest()]);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function updateTest(index, field, value) {
    setTests(previous =>
      previous.map((test, i) =>
        i === index
          ? { ...test, [field]: value }
          : test
      )
    );
  }

  function addTest() {
    if (tests.length >= 3) return;

    setTests(previous => [
      ...previous,
      blankTest()
    ]);
  }

  function removeTest(index) {
    setTests(previous =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function runEvaluation() {
    if (busy) return;

    setBusy(true);
    setError('');
    setResults([]);

    try {
      const cases = tests.map(test => ({
        question: test.question.trim(),
        expectedAnswer: test.expectedAnswer.trim(),
        expectedSource: test.expectedSource.trim(),
        selectedDocuments: test.selectedDocuments
          .split(',')
          .map(name => name.trim())
          .filter(Boolean)
      }));

      if (cases.some(test => !test.question)) {
        throw new Error(
          'Please enter a question for every test.'
        );
      }

      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ cases })
      });

      const data = await response.json().catch(() => ({
        error: 'Invalid server response'
      }));

      if (!response.ok) {
        throw new Error(
          data.error || 'Evaluation failed'
        );
      }

      setResults(data.results || []);

    } catch (err) {
      setError(err.message);

    } finally {
      setBusy(false);
    }
  }

  const successfulRequests = results.filter(
    result => result.status === 200
  ).length;

  const averageLatency = results.length
    ? Math.round(
        results.reduce(
          (total, result) => total + result.latencyMs,
          0
        ) / results.length
      )
    : null;

  return (
    <div
      className="evaluation-dashboard"
      style={{
        borderTop: '1px solid #64748b',
        marginTop: 24,
        paddingTop: 16
      }}
    >
      <h2>📊 RAG Evaluation Dashboard</h2>

      <p>
        <small>
          Run document-grounded test questions and inspect
          answer matching, source retrieval, and latency.
        </small>
      </p>

      {/* Test Cases */}
      {tests.map((test, index) => (
        <fieldset
          key={index}
          style={{
            marginBottom: 12,
            borderRadius: 10,
            border: '1px solid #64748b',
            padding: 12
          }}
        >
          <legend>
            Test {index + 1}
          </legend>

          <label>
            Question

            <input
              value={test.question}
              onChange={event =>
                updateTest(
                  index,
                  'question',
                  event.target.value
                )
              }
              placeholder="What does the document say?"
            />
          </label>

          <label>
            Expected Answer Phrase (Optional)

            <input
              value={test.expectedAnswer}
              onChange={event =>
                updateTest(
                  index,
                  'expectedAnswer',
                  event.target.value
                )
              }
              placeholder="Expected answer phrase"
            />
          </label>

          <label>
            Expected Source Filename (Optional)

            <input
              value={test.expectedSource}
              onChange={event =>
                updateTest(
                  index,
                  'expectedSource',
                  event.target.value
                )
              }
              placeholder="sample-policy.pdf"
            />
          </label>

          <label>
            Restrict Search to Filenames (Optional)

            <input
              value={test.selectedDocuments}
              onChange={event =>
                updateTest(
                  index,
                  'selectedDocuments',
                  event.target.value
                )
              }
              placeholder="sample-policy.pdf"
            />
          </label>

          {tests.length > 1 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => removeTest(index)}
            >
              Remove Test
            </button>
          )}
        </fieldset>
      ))}

      {/* Evaluation Controls */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap'
        }}
      >
        <button
          type="button"
          disabled={busy || tests.length >= 3}
          onClick={addTest}
        >
          Add Test
        </button>

        <button
          type="button"
          disabled={busy || !adminToken}
          onClick={runEvaluation}
        >
          {busy
            ? 'Evaluating...'
            : 'Run Evaluation'}
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <p role="alert">
          {error}
        </p>
      )}

      {/* Evaluation Results */}
      {results.length > 0 && (
        <div aria-live="polite">

          <h3>📈 Evaluation Results</h3>

          <p>
            <strong>Successful Requests:</strong>{' '}
            {successfulRequests}/{results.length}
          </p>

          <p>
            <strong>Average Latency:</strong>{' '}
            {averageLatency} ms
          </p>

          {results.map((result, index) => (
            <article
              key={index}
              style={{
                border: '1px solid #64748b',
                borderRadius: 10,
                padding: 12,
                marginBottom: 10
              }}
            >
              <h4>
                Test {index + 1}
              </h4>

              <p>
                <strong>Question:</strong>{' '}
                {result.question}
              </p>

              <p>
                <strong>Response Time:</strong>{' '}
                {result.latencyMs} ms
              </p>

              <p>
                <strong>HTTP Status:</strong>{' '}
                {result.status}
              </p>

              {result.error ? (
                <p role="alert">
                  {result.error}
                </p>
              ) : (
                <p
                  style={{
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere'
                  }}
                >
                  {result.answer}
                </p>
              )}

              <p>
                <strong>Expected Answer Phrase:</strong>{' '}
                {result.expectedAnswerFound === null
                  ? 'Not supplied'
                  : result.expectedAnswerFound
                    ? '✅ Found'
                    : '❌ Not found'}
              </p>

              <p>
                <strong>Expected Source:</strong>{' '}
                {result.expectedSourceFound === null
                  ? 'Not supplied'
                  : result.expectedSourceFound
                    ? '✅ Retrieved'
                    : '❌ Not retrieved'}
              </p>

              {/* Retrieved Sources */}
              <details>
                <summary>
                  Retrieved Sources
                </summary>

                <ul>
                  {result.sources.map(
                    (source, sourceIndex) => (
                      <li key={sourceIndex}>
                        {source.name},
                        page {source.page}
                      </li>
                    )
                  )}
                </ul>
              </details>

              <small>
                Expected phrase matching is not a semantic
                accuracy score. Verify factual claims and
                citations against the original document.
              </small>

            </article>
          ))}
        </div>
      )}
    </div>
  );
}
