import { Router } from 'express';
import { requireAdmin } from '../../auth.js';
import { router as guesthouses } from './guesthouses.js';
import { router as registrations } from './registrations.js';
import { router as reports } from './reports.js';
import { router as users } from './users.js';
import { router as settings } from './settings.js';

export const manage = Router();
manage.use(requireAdmin, guesthouses, registrations, reports, users, settings);
