import { describe, it, expect } from 'vitest';
import supertest from 'supertest';
import { app } from '../src/app.js';

const request = supertest(app);

// ============================================================
// Health endpoint — example provided, do not modify
// ============================================================
describe('GET /health', () => {
  it('should return 200 OK', async () => {
    const res = await request.get('/health');
    expect(res.statusCode).toEqual(200);
  });
});

// ============================================================
// Arithmetic endpoints integration tests
// ============================================================
interface ArithmeticRouteSpec {
  path: string;
  happyTitle: string;
  happyCases: Array<{ query: { a: string; b: string }; expected: number }>;
  negativeCases: Array<{ query: { a: string; b: string }; expected: number }>;
  checkDivisionByZero?: boolean;
}

const arithmeticRoutes: ArithmeticRouteSpec[] = [
  {
    path: '/api/v1/add',
    happyTitle: 'should return the sum of two numbers',
    happyCases: [
      { query: { a: '10', b: '5' }, expected: 15 },
      { query: { a: '1.5', b: '2.5' }, expected: 4 },
    ],
    negativeCases: [
      { query: { a: '-3', b: '7' }, expected: 4 },
      { query: { a: '-3', b: '-7' }, expected: -10 },
    ],
  },
  {
    path: '/api/v1/subtract',
    happyTitle: 'should return the difference of two numbers',
    happyCases: [
      { query: { a: '10', b: '5' }, expected: 5 },
      { query: { a: '5.5', b: '2.5' }, expected: 3 },
    ],
    negativeCases: [
      { query: { a: '-3', b: '7' }, expected: -10 },
      { query: { a: '-3', b: '-7' }, expected: 4 },
    ],
  },
  {
    path: '/api/v1/multiply',
    happyTitle: 'should return the product of two numbers',
    happyCases: [
      { query: { a: '10', b: '5' }, expected: 50 },
      { query: { a: '2.5', b: '4' }, expected: 10 },
    ],
    negativeCases: [
      { query: { a: '-3', b: '4' }, expected: -12 },
      { query: { a: '-3', b: '-4' }, expected: 12 },
    ],
  },
  {
    path: '/api/v1/divide',
    happyTitle: 'should return the quotient of two numbers',
    happyCases: [
      { query: { a: '10', b: '5' }, expected: 2 },
      { query: { a: '7.5', b: '2.5' }, expected: 3 },
    ],
    negativeCases: [
      { query: { a: '-10', b: '2' }, expected: -5 },
      { query: { a: '-10', b: '-2' }, expected: 5 },
    ],
    checkDivisionByZero: true,
  },
];

async function expectSuccessResponses(
  path: string,
  cases: Array<{ query: { a: string; b: string }; expected: number }>,
) {
  for (const { query, expected } of cases) {
    const res = await request.get(path).query(query);
    expect(res.statusCode).toEqual(200);
    expect(res.body).toEqual({ result: expected });
  }
}

async function expectErrorResponse(
  path: string,
  query: Record<string, string>,
  expectedError: string,
) {
  const res = await request.get(path).query(query);
  expect(res.statusCode).toEqual(400);
  expect(res.body).toEqual({ error: expectedError });
}

for (const route of arithmeticRoutes) {
  describe(`GET ${route.path}`, () => {
    it(route.happyTitle, async () => {
      await expectSuccessResponses(route.path, route.happyCases);
    });

    it('should handle negative numbers', async () => {
      await expectSuccessResponses(route.path, route.negativeCases);
    });

    it('should return 400 if operands are missing', async () => {
      await expectErrorResponse(route.path, { a: '10' }, 'Invalid operands');
      await expectErrorResponse(route.path, { b: '5' }, 'Invalid operands');
      await expectErrorResponse(route.path, {}, 'Invalid operands');
      await expectErrorResponse(route.path, { a: '', b: '5' }, 'Invalid operands');
    });

    it('should return 400 if operands are not numbers', async () => {
      await expectErrorResponse(route.path, { a: 'foo', b: '2' }, 'Invalid operands');
      await expectErrorResponse(route.path, { a: '2', b: 'bar' }, 'Invalid operands');
      await expectErrorResponse(route.path, { a: '   ', b: '2' }, 'Invalid operands');
      await expectErrorResponse(route.path, { a: 'Infinity', b: '2' }, 'Invalid operands');
    });

    if (route.checkDivisionByZero) {
      it('should return 400 when b is 0 (division by zero)', async () => {
        await expectErrorResponse(route.path, { a: '10', b: '0' }, 'Division by zero');
        await expectErrorResponse(route.path, { a: '10', b: '-0' }, 'Division by zero');
      });
    }
  });
}
