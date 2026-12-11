import { validationError } from '../errors';

/** Parses a positive-integer route parameter or throws a 400. */
export function parseId(raw: string | undefined): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw validationError('id must be a positive whole number');
  return id;
}
