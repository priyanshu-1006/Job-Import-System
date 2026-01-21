import { Router } from 'express';
import { exportController } from '../controllers';

const router = Router();

/**
 * Export Routes
 * Base path: /api/v1/export
 */

/**
 * @swagger
 * /export/jobs/csv:
 *   get:
 *     summary: Export jobs to CSV
 *     tags: [Jobs]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 1000
 *         description: Maximum number of jobs to export
 *     responses:
 *       200:
 *         description: CSV file download
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */
router.get('/jobs/csv', exportController.exportJobsCSV.bind(exportController));

/**
 * @swagger
 * /export/jobs/json:
 *   get:
 *     summary: Export jobs to JSON
 *     tags: [Jobs]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 1000
 *         description: Maximum number of jobs to export
 *     responses:
 *       200:
 *         description: JSON file download
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 exportedAt:
 *                   type: string
 *                   format: date-time
 *                 count:
 *                   type: integer
 *                 jobs:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Job'
 */
router.get('/jobs/json', exportController.exportJobsJSON.bind(exportController));

export default router;
