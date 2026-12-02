import { Router } from 'express';
import * as clinic from '../controllers/clinic.controller';
import { authRequired } from '../middleware/auth';
import { loadDoctorProfile, roleRequired } from '../middleware/roles';
import { validate } from '../middleware/validate';
import { slotsSchema } from '../validators/common';
import { doctorRecordSchema, doctorResultSchema, doctorStatusSchema } from '../validators/admin';

const router = Router();

router.use(authRequired);
router.get('/', clinic.listDoctors);
router.get('/:id/slots', validate(slotsSchema), clinic.slots);

export default router;

export const doctorWorkspace = Router();
doctorWorkspace.use(authRequired, roleRequired('doctor'), loadDoctorProfile);
doctorWorkspace.get('/appointments', clinic.doctorAppointments);
doctorWorkspace.patch('/appointments/:id/status', validate(doctorStatusSchema), clinic.doctorStatus);
doctorWorkspace.post('/records', validate(doctorRecordSchema), clinic.doctorRecord);
doctorWorkspace.post('/results', validate(doctorResultSchema), clinic.doctorResult);
