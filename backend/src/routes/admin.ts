import { Router } from 'express';
import * as admin from '../controllers/admin.controller';
import { authRequired } from '../middleware/auth';
import { roleRequired } from '../middleware/roles';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../validators/common';
import {
  adminAppointmentCreate,
  adminAppointmentUpdate,
  adminBroadcast,
  adminDoctorCreate,
  adminDoctorUpdate,
  adminListQuery,
  adminNotificationCreate,
  adminRecordCreate,
  adminRecordUpdate,
  adminResultCreate,
  adminResultUpdate,
  adminUserCreate,
  adminUserUpdate,
  adminUsersQuery,
  forceDeleteQuery,
} from '../validators/admin';

const router = Router();

router.use(authRequired, roleRequired('admin'));
router.get('/stats', admin.stats);
router.get('/lookups', admin.lookups);

router.get('/users', validate(adminUsersQuery), admin.listUsers);
router.post('/users', validate(adminUserCreate), admin.createUser);
router.patch('/users/:id', validate(adminUserUpdate), admin.updateUser);
router.delete('/users/:id', validate(forceDeleteQuery), admin.deleteUser);

router.get('/doctors', validate(adminListQuery), admin.listDoctors);
router.post('/doctors', validate(adminDoctorCreate), admin.createDoctor);
router.patch('/doctors/:id', validate(adminDoctorUpdate), admin.updateDoctor);
router.delete('/doctors/:id', validate(forceDeleteQuery), admin.deleteDoctor);

router.get('/appointments', validate(adminListQuery), admin.listAppointments);
router.post('/appointments', validate(adminAppointmentCreate), admin.createAppointment);
router.patch('/appointments/:id', validate(adminAppointmentUpdate), admin.updateAppointment);
router.delete('/appointments/:id', validate(idParamSchema), admin.deleteAppointment);

router.get('/records', validate(adminListQuery), admin.listRecords);
router.post('/records', validate(adminRecordCreate), admin.createRecord);
router.patch('/records/:id', validate(adminRecordUpdate), admin.updateRecord);
router.delete('/records/:id', validate(idParamSchema), admin.deleteRecord);

router.get('/results', validate(adminListQuery), admin.listResults);
router.post('/results', validate(adminResultCreate), admin.createResult);
router.patch('/results/:id', validate(adminResultUpdate), admin.updateResult);
router.delete('/results/:id', validate(idParamSchema), admin.deleteResult);

router.get('/notifications', validate(adminListQuery), admin.listNotifications);
router.post('/notifications', validate(adminNotificationCreate), admin.createNotification);
router.post('/notifications/broadcast', validate(adminBroadcast), admin.broadcast);
router.delete('/notifications/:id', validate(idParamSchema), admin.deleteNotification);

export default router;
