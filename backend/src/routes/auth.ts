import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import { authRequired } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { loginSchema, refreshSchema, registerSchema } from '../validators/common';

const router = Router();

router.use(authRateLimiter);
router.post('/register', validate(registerSchema), auth.register);
router.post('/login', validate(loginSchema), auth.login);
router.post('/refresh', validate(refreshSchema), auth.refresh);
router.post('/logout', auth.logout);
router.get('/me', authRequired, auth.me);

export default router;
