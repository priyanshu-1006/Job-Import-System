import { Router } from 'express';
import { jobController } from '../controllers';
import { validateQuery, validateBody, importLimiter } from '../middlewares';
import { jobFilterSchema, jobSearchSchema, importTriggerSchema } from '../validators';

const router = Router();

/**
 * Job Routes
 * Base path: /api/v1/jobs
 */

/**
 * @swagger
 * /jobs:
 *   get:
 *     summary: Get paginated list of jobs
 *     tags: [Jobs]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: jobType
 *         schema:
 *           type: string
 *           enum: [full-time, part-time, contract, freelance, internship]
 *     responses:
 *       200:
 *         description: List of jobs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     jobs:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Job'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get(
    '/',
    validateQuery(jobFilterSchema),
    jobController.getJobs.bind(jobController)
);

/**
 * @swagger
 * /jobs/search:
 *   get:
 *     summary: Search jobs
 *     tags: [Jobs]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Search results
 */
router.get(
    '/search',
    validateQuery(jobSearchSchema),
    jobController.searchJobs.bind(jobController)
);

/**
 * @swagger
 * /jobs/stats:
 *   get:
 *     summary: Get job statistics
 *     tags: [Jobs]
 *     responses:
 *       200:
 *         description: Job statistics
 */
router.get('/stats', jobController.getStats.bind(jobController));

/**
 * @swagger
 * /jobs/sources:
 *   get:
 *     summary: Get available feed sources
 *     tags: [Jobs]
 *     responses:
 *       200:
 *         description: List of feed sources
 */
router.get('/sources', jobController.getSources.bind(jobController));

/**
 * @swagger
 * /jobs/import/trigger:
 *   post:
 *     summary: Manually trigger job import
 *     tags: [Jobs]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sources:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Optional array of source IDs to import
 *     responses:
 *       200:
 *         description: Import triggered
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     batchId:
 *                       type: string
 *                     message:
 *                       type: string
 */
router.post(
    '/import/trigger',
    importLimiter,
    validateBody(importTriggerSchema),
    jobController.triggerImport.bind(jobController)
);

/**
 * @swagger
 * /jobs/{id}:
 *   get:
 *     summary: Get job by ID
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job details
 *       404:
 *         description: Job not found
 */
router.get('/:id', jobController.getJobById.bind(jobController));

/**
 * @swagger
 * /jobs/{id}:
 *   delete:
 *     summary: Deactivate a job
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job deactivated
 *       404:
 *         description: Job not found
 */
router.delete('/:id', jobController.deleteJob.bind(jobController));

export default router;
