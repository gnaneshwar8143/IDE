import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuid } from 'uuid';

const router = Router();
router.use(authMiddleware);

function getUserUploadDir(userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  const dir = path.join(process.cwd(), 'uploads', safeId);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// Set up multer for local per-user file storage
const storage = multer.diskStorage({
  destination: (req: AuthRequest, _file, cb) => {
    cb(null, getUserUploadDir(req.user!._id));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuid()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// GET /api/assets — list user's uploaded assets
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dir = getUserUploadDir(req.user!._id);
    const safeUserId = req.user!._id.replace(/[^a-zA-Z0-9_-]/g, '');
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    const files = await Promise.all(
      entries
        .filter(e => e.isFile())
        .map(async (e) => {
          const stat = await fs.promises.stat(path.join(dir, e.name));
          return {
            id: e.name,
            name: e.name,
            url: `${req.protocol}://${req.get('host')}/uploads/${safeUserId}/${e.name}`,
            size: stat.size,
            mtimeMs: stat.mtimeMs,
          };
        })
    );
    files.sort((a, b) => b.mtimeMs - a.mtimeMs);
    res.json({
      success: true,
      data: files.map(({ mtimeMs: _m, ...rest }) => rest),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to list assets' });
  }
});

function sanitizeSvgContent(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, 'blocked:');
}

// POST /api/assets/upload
router.post('/upload', upload.single('file'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: 'No file uploaded' });
      return;
    }

    if (req.file.mimetype === 'image/svg+xml' || req.file.filename.toLowerCase().endsWith('.svg')) {
      const rawSvg = await fs.promises.readFile(req.file.path, 'utf8');
      await fs.promises.writeFile(req.file.path, sanitizeSvgContent(rawSvg), 'utf8');
    }
    const safeUserId = req.user!._id.replace(/[^a-zA-Z0-9_-]/g, '');
    const url = `${req.protocol}://${req.get('host')}/uploads/${safeUserId}/${req.file.filename}`;
    res.json({
      success: true,
      data: {
        id: req.file.filename,
        name: req.file.originalname,
        url,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Upload failed' });
  }
});

// DELETE /api/assets/:id — delete an uploaded asset belonging to the user
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dir = getUserUploadDir(req.user!._id);
    const filename = path.basename(req.params.id);
    const target = path.join(dir, filename);
    if (!target.startsWith(dir + path.sep) || !fs.existsSync(target)) {
      res.status(404).json({ success: false, error: 'Asset not found' });
      return;
    }
    await fs.promises.unlink(target);
    res.json({ success: true, message: 'Asset deleted' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to delete asset' });
  }
});

export default router;
