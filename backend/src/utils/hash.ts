import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { env } from '../config/env';

export const hashPassword = (password: string) => bcrypt.hash(password, env.bcryptRounds);

export const verifyPassword = (password: string, passwordHash: string) => bcrypt.compare(password, passwordHash);

export const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

export const randomId = () => crypto.randomUUID();
