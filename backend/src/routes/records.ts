import { Router } from 'express';
import * as clinic from '../controllers/clinic.controller';
import { authRequired } from '../middleware/auth';
import { roleRequired } from '../middleware/roles';
import { validate } from '../middleware/validate';
import { recordsQuerySchema } from '../validators/common';

const router = Router();

router.use(authRequired, roleRequired('patient'));
router.get('/', validate(recordsQuerySchema), clinic.listRecords);

export default router;
