import { Router, Response } from 'express';
import { body } from 'express-validator';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { Project } from '../models/Project';
import mongoose from 'mongoose';

const router = Router();
router.use(authMiddleware);

// GET /api/projects — list user's projects with lightweight page & section counts
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user!._id);
    const projects = await Project.aggregate([
      { $match: { userId: userObjectId } },
      { $sort: { updatedAt: -1 } },
      {
        $addFields: {
          pageCount: { $size: { $ifNull: ['$pages', []] } },
          sectionCount: {
            $sum: {
              $map: {
                input: { $ifNull: ['$pages', []] },
                as: 'pg',
                in: { $size: { $ifNull: ['$$pg.sections', []] } },
              },
            },
          },
        },
      },
      { $project: { pages: 0 } },
    ]);
    res.json({ success: true, data: projects });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to load projects' });
  }
});

// POST /api/projects — create project
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Project name is required').isLength({ max: 200 }).withMessage('Project name too long'),
    validateRequest,
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, pages, settings, theme, description } = req.body;
    if (!name?.trim()) {
      res.status(400).json({ success: false, error: 'Project name is required' });
      return;
    }
    const project = await Project.create({
      name: name.trim(),
      description: description ? String(description).slice(0, 500) : '',
      userId: req.user!._id,
      pages: (pages && pages.length > 0) ? pages : [{
        id: new mongoose.Types.ObjectId().toString(),
        name: 'Home',
        slug: 'home',
        sections: [],
        meta: { title: name.trim(), description: '', keywords: '' },
      }],
      settings: settings ?? { fonts: ['Inter'], globalStyles: '', primaryColor: '#6370f1' },
      ...(theme ? { theme } : {}),
      version: 1,
    });
    res.status(201).json({ success: true, data: project });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to create project' });
  }
});

// GET /api/projects/:id — get single project with pages
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, error: 'Invalid project ID' });
      return;
    }
    const project = await Project.findOne({ _id: req.params.id, userId: req.user!._id });
    if (!project) {
      res.status(404).json({ success: false, error: 'Project not found' });
      return;
    }
    res.json({ success: true, data: project });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to load project' });
  }
});

// PUT /api/projects/:id — update project
router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, error: 'Invalid project ID' });
      return;
    }
    const { name, pages, settings, description, theme } = req.body;
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (name !== undefined) update.name = String(name).trim().slice(0, 200);
    if (pages !== undefined) update.pages = pages;
    if (settings !== undefined) update.settings = settings;
    if (description !== undefined) update.description = String(description).slice(0, 500);
    if (theme !== undefined) update.theme = theme;

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      { $set: update, $inc: { version: 1 } },
      { new: true }
    );
    if (!project) {
      res.status(404).json({ success: false, error: 'Project not found' });
      return;
    }
    res.json({ success: true, data: project });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to update project' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, error: 'Invalid project ID' });
      return;
    }
    const deleted = await Project.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Project not found' });
      return;
    }
    res.json({ success: true, message: 'Project deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete project' });
  }
});

// POST /api/projects/:id/duplicate — clone an existing project
router.post('/:id/duplicate', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, error: 'Invalid project ID' });
      return;
    }
    const source = await Project.findOne({ _id: req.params.id, userId: req.user!._id });
    if (!source) {
      res.status(404).json({ success: false, error: 'Project not found' });
      return;
    }
    const copy = await Project.create({
      name: `${source.name} (Copy)`,
      description: source.description,
      userId: req.user!._id,
      pages: JSON.parse(JSON.stringify(source.pages ?? [])),
      settings: JSON.parse(JSON.stringify(source.settings ?? { fonts: ['Inter'], globalStyles: '', primaryColor: '#4f46e5' })),
      theme: source.theme ? JSON.parse(JSON.stringify(source.theme)) : undefined,
      isPublished: false,
      version: 1,
    });
    res.status(201).json({ success: true, data: copy });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to duplicate project' });
  }
});

// POST /api/projects/:id/publish — publish website live
router.post(
  '/:id/publish',
  [
    body('html').isString().notEmpty().withMessage('Compiled HTML content is required to publish'),
    validateRequest,
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ success: false, error: 'Invalid project ID' });
      return;
    }
    const { html, slug } = req.body;
    if (!html || typeof html !== 'string') {
      res.status(400).json({ success: false, error: 'Compiled HTML content is required to publish' });
      return;
    }

    const cleanSlug = (slug || req.params.id)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/--+/g, '-')
      .replace(/^-+|-+$/g, '') || req.params.id;

    // Guard against slug collisions with other users' or projects' published sites
    const existingOwner = await Project.findOne({
      publishedSlug: cleanSlug,
      _id: { $ne: req.params.id },
    }).select('_id');
    if (existingOwner) {
      res.status(409).json({
        success: false,
        error: `The live URL slug "${cleanSlug}" is already in use by another project.`,
      });
      return;
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      {
        $set: {
          isPublished: true,
          publishedHtml: html,
          publishedAt: new Date(),
          publishedSlug: cleanSlug,
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!project) {
      res.status(404).json({ success: false, error: 'Project not found' });
      return;
    }

    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol || 'http';
    const liveUrl = `${protocol}://${host}/live/${cleanSlug}`;

    res.json({
      success: true,
      data: {
        liveUrl,
        slug: cleanSlug,
        publishedAt: project.publishedAt,
      },
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      res.status(409).json({ success: false, error: 'This live URL slug is already in use by another project.' });
      return;
    }
    console.error('Publish error:', err);
    res.status(500).json({ success: false, error: 'Failed to publish project' });
  }
});

export default router;
