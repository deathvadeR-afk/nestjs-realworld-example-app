import { HttpException, HttpStatus } from '@nestjs/common';
import { parsePaging } from './paging';

const limitBody = {
  message: 'Input data validation failed',
  errors: { limit: 'limit must be a whole number from 1 to 100' },
};

const offsetBody = {
  message: 'Input data validation failed',
  errors: { offset: 'offset must be a whole number of 0 or more' },
};

function errorOf(fn: () => unknown): HttpException {
  try {
    fn();
  } catch (error) {
    return error as HttpException;
  }
  throw new Error('expected parsePaging to throw');
}

describe('parsePaging', () => {
  it('[QP-QPNEST-2-1] returns limit 20 and offset 0 when the query is empty', () => {
    expect(parsePaging({})).toEqual({ limit: 20, offset: 0 });
  });

  it('[QP-QPNEST-2-2] treats empty-string limit and offset as missing', () => {
    expect(parsePaging({ limit: '', offset: '' })).toEqual({ limit: 20, offset: 0 });
  });

  it('[QP-QPNEST-2-3] reads text values as numbers', () => {
    expect(parsePaging({ limit: '5', offset: '10' })).toEqual({ limit: 5, offset: 10 });
  });

  it('[QP-QPNEST-2-4] accepts numeric values as they are', () => {
    expect(parsePaging({ limit: 5, offset: 10 })).toEqual({ limit: 5, offset: 10 });
  });

  it('[QP-QPNEST-2-5] lowers a limit above 100 to 100', () => {
    expect(parsePaging({ limit: '500' })).toEqual({ limit: 100, offset: 0 });
  });

  it('[QP-QPNEST-2-6] throws 400 with the limit message for an invalid limit', () => {
    for (const limit of [0, -5, 'abc', 2.5]) {
      const error = errorOf(() => parsePaging({ limit }));
      expect(error).toBeInstanceOf(HttpException);
      expect(error.getStatus()).toBe(HttpStatus.BAD_REQUEST);
      expect(error.getResponse()).toEqual(limitBody);
    }
  });

  it('[QP-QPNEST-2-7] throws 400 with the offset message for an invalid offset', () => {
    for (const offset of [-1, 'x']) {
      const error = errorOf(() => parsePaging({ offset }));
      expect(error).toBeInstanceOf(HttpException);
      expect(error.getStatus()).toBe(HttpStatus.BAD_REQUEST);
      expect(error.getResponse()).toEqual(offsetBody);
    }
  });
});
