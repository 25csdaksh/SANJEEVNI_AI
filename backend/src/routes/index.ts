import { Router } from 'express';
import healthRoutes from './health.routes';
import { createPlaceholderRouter } from './placeholder.routes';

const router = Router();

// Health check endpoint
router.use('/', healthRoutes);

// Versioned API module placeholders
router.use('/auth', createPlaceholderRouter('Auth'));
router.use('/users', createPlaceholderRouter('Users'));
router.use('/patients', createPlaceholderRouter('Patients'));
router.use('/doctors', createPlaceholderRouter('Doctors'));
router.use('/appointments', createPlaceholderRouter('Appointments'));

export default router;
