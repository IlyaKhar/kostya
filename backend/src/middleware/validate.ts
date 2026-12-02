import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';

export const validate =
  (schema: ZodTypeAny) =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse({
      body: req.body ?? {},
      query: req.query ?? {},
      params: req.params ?? {},
    });
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const parts = issue.path.filter((part) => part !== 'body' && part !== 'query' && part !== 'params');
        const key = parts.join('.') || 'form';
        if (!errors[key]) errors[key] = issue.message;
      }
      return res.status(400).json({
        error: 'Проверьте правильность заполнения полей',
        details: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
        errors,
      });
    }
    res.locals.input = result.data;
    return next();
  };
