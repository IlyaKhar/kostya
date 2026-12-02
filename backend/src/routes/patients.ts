import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import * as clinic from '../controllers/clinic.controller';
import { authRequired } from '../middleware/auth';
import { roleRequired } from '../middleware/roles';
import { validate } from '../middleware/validate';
import { passwordChangeSchema, profileSchema } from '../validators/common';

const router = Router();

router.get('/dashboard', authRequired, roleRequired('patient'), clinic.dashboard);
router.get('/profile', authRequired, auth.me);
router.patch('/profile', authRequired, validate(profileSchema), auth.updateProfile);
router.post('/profile/password', authRequired, validate(passwordChangeSchema), auth.changePassword);

export default router;
