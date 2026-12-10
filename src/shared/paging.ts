import { HttpException, HttpStatus } from '@nestjs/common';

const DEFAULT_LIMIT = 20;
const DEFAULT_OFFSET = 0;
const MAX_LIMIT = 100;

type PagingQuery = { limit?: unknown; offset?: unknown };

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

// Reads a number, or text made only of digits, as a whole number. Anything else gives undefined.
function readWholeNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : undefined;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    return Number(value);
  }
  return undefined;
}

function badRequest(key: 'limit' | 'offset', message: string): HttpException {
  return new HttpException({ message: 'Input data validation failed', errors: { [key]: message } }, HttpStatus.BAD_REQUEST);
}

export function parsePaging(query: PagingQuery): { limit: number; offset: number } {
  let limit = DEFAULT_LIMIT;
  if (!isEmpty(query.limit)) {
    const value = readWholeNumber(query.limit);
    if (value === undefined || value < 1) {
      throw badRequest('limit', 'limit must be a whole number from 1 to 100');
    }
    limit = Math.min(value, MAX_LIMIT);
  }

  let offset = DEFAULT_OFFSET;
  if (!isEmpty(query.offset)) {
    const value = readWholeNumber(query.offset);
    if (value === undefined || !Number.isSafeInteger(value) || value < 0) {
      throw badRequest('offset', 'offset must be a whole number of 0 or more');
    }
    offset = value;
  }

  return { limit, offset };
}
