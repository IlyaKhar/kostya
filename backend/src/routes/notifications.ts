import { Router } from 'express';
import * as notifications from '../controllers/notification.controller';
import { authRequired } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParamSchema, notificationsQuerySchema } from '../validators/common';

const router = Router();

router.use(authRequired);
router.get('/unread-count', notifications.count);
router.get('/', validate(notificationsQuerySchema), notifications.list);
router.post('/read-all', notifications.readAll);
router.post('/:id/read', validate(idParamSchema), notifications.readOne);

export default router;
