import { Router } from 'express';
import * as clinic from '../controllers/clinic.controller';
import { authRequired } from '../middleware/auth';
import { roleRequired } from '../middleware/roles';
import { validate } from '../middleware/validate';
import { createAppointmentSchema, idParamSchema, listQuerySchema } from '../validators/common';

const router = Router();

router.use(authRequired, roleRequired('patient'));
router.get('/', validate(listQuerySchema), clinic.listAppointments);
router.post('/', validate(createAppointmentSchema), clinic.createAppointment);
router.post('/:id/cancel', validate(idParamSchema), clinic.cancelAppointment);

export default router;
