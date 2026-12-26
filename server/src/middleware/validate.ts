import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

/** Reject invalid requests with a clean 400 error message from express-validator */
export function validateRequest(req: Request, res: Response, next: NextFunction): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array()[0];
    res.status(400).json({
      success: false,
      error: first?.msg ? String(first.msg) : 'Invalid request payload',
      errors: errors.array().map(e => ({ msg: e.msg })),
    });
    return;
  }
  next();
}
