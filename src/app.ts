import express, { type RequestHandler } from 'express';

export const app = express();

app.use(express.json());

// (Do not modify) Health check endpoint
app.get('/health', function (_, res) {
  res.sendStatus(200);
});

/**
 * Parses a query parameter into a finite number, returning null when missing,
 * empty, repeated, or non-numeric.
 */
function parseOperand(value: unknown): number | null {
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Creates a GET route handler for binary arithmetic endpoints under `/api/v1/`.
 */
function createOperationHandler(
  compute: (a: number, b: number) => number,
  validate?: (a: number, b: number) => string | null,
): RequestHandler {
  return (req, res) => {
    const a = parseOperand(req.query.a);
    const b = parseOperand(req.query.b);

    if (a === null || b === null) {
      res.status(400).json({ error: 'Invalid operands' });
      return;
    }

    const validationError = validate?.(a, b);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    res.status(200).json({ result: compute(a, b) });
  };
}

app.get('/api/v1/add', createOperationHandler((a, b) => a + b));

app.get('/api/v1/subtract', createOperationHandler((a, b) => a - b));

app.get('/api/v1/multiply', createOperationHandler((a, b) => a * b));

app.get(
  '/api/v1/divide',
  createOperationHandler(
    (a, b) => a / b,
    (_a, b) => (b === 0 ? 'Division by zero' : null),
  ),
);
