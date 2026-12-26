import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { Project } from '../models/Project';
import { FormSubmission } from '../models/FormSubmission';

const router = Router();

// Allow public form submissions from published/exported static pages across origins
router.options('/:projectId', (_req: Request, res: Response) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.status(204).end();
});

// POST /api/forms/:projectId — public endpoint accepting contact form submissions
router.post(
  '/:projectId',
  [
    body('fields').isArray({ min: 1 }).withMessage('Form fields cannot be empty'),
    validateRequest,
  ],
  async (req: Request, res: Response): Promise<void> => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const { projectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      res.status(400).json({ success: false, error: 'Invalid project ID' });
      return;
    }

    const project = await Project.findById(projectId).select('_id userId name');
    if (!project) {
      res.status(404).json({ success: false, error: 'Project not found' });
      return;
    }

    const rawFields = Array.isArray(req.body?.fields) ? req.body.fields : [];
    const fields = rawFields.slice(0, 30).map((f: any) => ({
      label: String(f?.label || f?.name || 'Field').slice(0, 120),
      name: String(f?.name || f?.label || 'field').slice(0, 120),
      type: String(f?.type || 'text').slice(0, 40),
      value: String(f?.value ?? '').slice(0, 5000),
    }));

    if (fields.length === 0) {
      res.status(400).json({ success: false, error: 'Form fields cannot be empty' });
      return;
    }

    const submission = await FormSubmission.create({
      projectId: project._id,
      ownerId: project.userId,
      projectName: project.name,
      formName: String(req.body?.formName || 'Contact Form').slice(0, 120),
      fields,
      pageUrl: String(req.body?.pageUrl || '').slice(0, 500),
    });

    res.status(201).json({
      success: true,
      message: 'Submission received',
      data: { id: submission._id, createdAt: submission.createdAt },
    });
  } catch (err) {
    console.error('Form submit error:', err);
    res.status(500).json({ success: false, error: 'Failed to submit form' });
  }
});

// GET /api/forms — list form submissions for authenticated project owner
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const submissions = await FormSubmission.find({ ownerId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ success: true, data: submissions });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to load form submissions' });
  }
});

// DELETE /api/forms/:id — delete a submission owned by the user
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, error: 'Invalid submission ID' });
      return;
    }
    const deleted = await FormSubmission.findOneAndDelete({
      _id: req.params.id,
      ownerId: req.user!._id,
    });
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Submission not found' });
      return;
    }
    res.json({ success: true, message: 'Submission deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete submission' });
  }
});

export default router;
