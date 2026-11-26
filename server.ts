import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { and, asc, desc, eq, ne, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  adminAllowlist,
  categories,
  contactMessages,
  education,
  fileBlobs,
  portfolioSettings,
  projectFiles,
  projects,
  skills,
  timelineEntries,
  type StrengthItem,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  folderSlugify,
  isValidEmail,
  isValidSafeHttpUrlOrEmpty,
  sanitizeFileName,
  sanitizeSafeHttpUrl,
  slugifyText,
} from './src/lib/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB per file
    files: 15,
  },
});

const ALLOWED_THEMES = new Set(['light', 'dark', 'colourful']);
const ALLOWED_STATUSES = new Set(['published', 'draft', 'coming_soon']);
const ALLOWED_FILE_KINDS = new Set([
  'thumbnail',
  'screenshot',
  'zip',
  'source_code',
  'pdf',
  'video',
  'documentation',
  'profile_photo',
]);

async function generateUniqueSlug(baseName: string, excludeId?: number): Promise<string> {
  const base = slugifyText(baseName);
  let candidate = base;
  let counter = 2;
  while (true) {
    const existing = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.slug, candidate))
      .limit(1);
    if (existing.length === 0 || (excludeId !== undefined && existing[0].id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

function sanitizePublicSettings(row: typeof portfolioSettings.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    professionalTitle: row.professionalTitle,
    heroHeading: row.heroHeading,
    heroSubtitle: row.heroSubtitle,
    introText: row.introText,
    location: row.location,
    email: row.email,
    githubUrl: row.githubUrl,
    githubUsername: row.githubUsername,
    linkedinUrl: row.linkedinUrl || '',
    phoneNumber: row.showPhonePublicly ? row.phoneNumber || '' : '',
    showPhonePublicly: row.showPhonePublicly,
    profilePhotoUrl: row.profilePhotoUrl || '',
    defaultTheme: row.defaultTheme,
    strengths: row.strengths || [],
    updatedAt: row.updatedAt,
  };
}

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Auth identity check
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    res.json({
      user: {
        uid: req.user?.uid,
        email: req.user?.email || '',
        displayName: req.user?.name || '',
      },
      isAdmin: Boolean(req.isAdmin),
    });
  } catch (error) {
    console.error('Auth me error:', error);
    res.status(500).json({ error: 'Unable to load session profile.' });
  }
});

// Public portfolio payload (never returns drafts or private files)
app.get('/api/portfolio', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();

    const [settingsRows, eduRows, timelineRows, skillRows, categoryRows, projectRows, publicFileRows] =
      await Promise.all([
        db.select().from(portfolioSettings).limit(1),
        db.select().from(education).orderBy(asc(education.sortOrder), asc(education.id)),
        db.select().from(timelineEntries).orderBy(asc(timelineEntries.sortOrder), asc(timelineEntries.id)),
        db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
        db.select().from(categories).orderBy(asc(categories.name)),
        db
          .select()
          .from(projects)
          .where(ne(projects.status, 'draft'))
          .orderBy(asc(projects.displayOrder), desc(projects.createdAt)),
        db
          .select({
            id: projectFiles.id,
            projectId: projectFiles.projectId,
            folderPath: projectFiles.folderPath,
            fileKind: projectFiles.fileKind,
            originalName: projectFiles.originalName,
            mimeType: projectFiles.mimeType,
            sizeBytes: projectFiles.sizeBytes,
            isPublic: projectFiles.isPublic,
            createdAt: projectFiles.createdAt,
          })
          .from(projectFiles)
          .where(eq(projectFiles.isPublic, true))
          .orderBy(desc(projectFiles.createdAt)),
      ]);

    const filesByProject = new Map<number, typeof publicFileRows>();
    for (const file of publicFileRows) {
      if (file.projectId !== null) {
        const list = filesByProject.get(file.projectId) || [];
        list.push(file);
        filesByProject.set(file.projectId, list);
      }
    }

    const enrichedProjects = projectRows.map((proj) => ({
      ...proj,
      files: filesByProject.get(proj.id) || [],
    }));

    res.json({
      settings: settingsRows[0] ? sanitizePublicSettings(settingsRows[0]) : null,
      education: eduRows,
      timeline: timelineRows,
      skills: skillRows,
      categories: categoryRows,
      projects: enrichedProjects,
    });
  } catch (error) {
    console.error('Failed to load portfolio data:', error);
    res.status(500).json({ error: 'Unable to load portfolio data right now.' });
  }
});

// Public project detail endpoint
app.get('/api/projects/:slug', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '').trim();
    if (!slug) {
      return res.status(400).json({ error: 'Invalid project slug.' });
    }

    const found = await db
      .select()
      .from(projects)
      .where(and(eq(projects.slug, slug), ne(projects.status, 'draft')))
      .limit(1);

    if (found.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const project = found[0];

    const [publicFiles, allNonDrafts] = await Promise.all([
      db
        .select({
          id: projectFiles.id,
          projectId: projectFiles.projectId,
          folderPath: projectFiles.folderPath,
          fileKind: projectFiles.fileKind,
          originalName: projectFiles.originalName,
          mimeType: projectFiles.mimeType,
          sizeBytes: projectFiles.sizeBytes,
          isPublic: projectFiles.isPublic,
          createdAt: projectFiles.createdAt,
        })
        .from(projectFiles)
        .where(and(eq(projectFiles.projectId, project.id), eq(projectFiles.isPublic, true)))
        .orderBy(asc(projectFiles.fileKind), desc(projectFiles.createdAt)),
      db
        .select()
        .from(projects)
        .where(and(ne(projects.id, project.id), ne(projects.status, 'draft')))
        .orderBy(desc(projects.isFeatured), asc(projects.displayOrder))
        .limit(6),
    ]);

    const related = allNonDrafts
      .sort((a, b) => {
        const aMatch = a.category === project.category ? 0 : 1;
        const bMatch = b.category === project.category ? 0 : 1;
        return aMatch - bMatch;
      })
      .slice(0, 3);

    res.json({
      project: {
        ...project,
        files: publicFiles,
      },
      related,
    });
  } catch (error) {
    console.error('Failed to load project detail:', error);
    res.status(500).json({ error: 'Unable to load project details.' });
  }
});

// File serving endpoint — strictly enforces public vs private & draft isolation
app.get('/api/files/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const fileId = Number(req.params.id);
    if (!Number.isInteger(fileId) || fileId <= 0) {
      return res.status(400).json({ error: 'Invalid file ID.' });
    }

    const fileRows = await db
      .select()
      .from(projectFiles)
      .where(eq(projectFiles.id, fileId))
      .limit(1);

    if (fileRows.length === 0) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const file = fileRows[0];

    if (!req.isAdmin) {
      if (!file.isPublic) {
        return res.status(403).json({ error: 'Access denied: this file is private.' });
      }
      if (file.projectId !== null) {
        const parentProject = await db
          .select({ status: projects.status })
          .from(projects)
          .where(eq(projects.id, file.projectId))
          .limit(1);
        if (parentProject.length > 0 && parentProject[0].status === 'draft') {
          return res.status(403).json({ error: 'Access denied: project is a private draft.' });
        }
      }
    }

    const blobRows = await db
      .select()
      .from(fileBlobs)
      .where(eq(fileBlobs.fileId, fileId))
      .limit(1);

    if (blobRows.length === 0) {
      return res.status(404).json({ error: 'File binary data missing.' });
    }

    const safeName = sanitizeFileName(file.originalName);
    const forceDownload = req.query.download === '1' || req.query.download === 'true';
    const disposition = forceDownload ? 'attachment' : 'inline';

    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Length', String(blobRows[0].data.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${safeName.replace(/"/g, '')}"`
    );
    res.setHeader('Cache-Control', file.isPublic ? 'public, max-age=300' : 'private, no-store');

    res.send(blobRows[0].data);
  } catch (error) {
    console.error('Failed to stream file:', error);
    res.status(500).json({ error: 'Unable to retrieve file.' });
  }
});

// Public contact form submission (persisted in PostgreSQL + optional configured webhook)
app.post('/api/contact', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const senderName = String(req.body?.senderName || '').trim();
    const senderEmail = String(req.body?.senderEmail || '').trim();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();

    if (senderName.length < 2 || senderName.length > 120) {
      return res.status(400).json({ error: 'Please provide your name (2–120 characters).' });
    }
    if (!isValidEmail(senderEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (subject.length < 2 || subject.length > 180) {
      return res.status(400).json({ error: 'Please provide a subject (2–180 characters).' });
    }
    if (message.length < 10 || message.length > 4000) {
      return res.status(400).json({ error: 'Please enter a message (10–4000 characters).' });
    }

    const inserted = await db
      .insert(contactMessages)
      .values({
        senderName,
        senderEmail,
        subject,
        message,
        status: 'unread',
      })
      .returning();

    const webhookUrl = sanitizeSafeHttpUrl(process.env.CONTACT_WEBHOOK_URL);
    let forwarded = false;
    if (webhookUrl) {
      try {
        const parsed = new URL(webhookUrl);
        const host = parsed.hostname.toLowerCase();
        const isLocal =
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host.startsWith('10.') ||
          host.startsWith('192.168.') ||
          host === '169.254.169.254';
        if (!isLocal) {
          const hookRes = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ senderName, senderEmail, subject, message }),
          });
          forwarded = hookRes.ok;
        }
      } catch (hookErr) {
        console.warn('Contact webhook forwarding failed:', hookErr);
      }
    }

    res.status(201).json({
      ok: true,
      id: inserted[0].id,
      forwarded,
      createdAt: inserted[0].createdAt,
    });
  } catch (error) {
    console.error('Contact form submission failed:', error);
    res.status(500).json({ error: 'Failed to send message. Please try again or email directly.' });
  }
});

// ========================
// ADMIN ROUTES (requireAdmin)
// ========================

app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();

    const [allProjects, allFiles, allMessages, settingsRows] = await Promise.all([
      db.select().from(projects).orderBy(desc(projects.updatedAt)),
      db
        .select({
          id: projectFiles.id,
          projectId: projectFiles.projectId,
          folderPath: projectFiles.folderPath,
          fileKind: projectFiles.fileKind,
          originalName: projectFiles.originalName,
          mimeType: projectFiles.mimeType,
          sizeBytes: projectFiles.sizeBytes,
          isPublic: projectFiles.isPublic,
          createdAt: projectFiles.createdAt,
        })
        .from(projectFiles)
        .orderBy(desc(projectFiles.createdAt)),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)),
      db.select().from(portfolioSettings).limit(1),
    ]);

    const totalProjects = allProjects.length;
    const publishedProjects = allProjects.filter((p) => p.status === 'published').length;
    const comingSoonProjects = allProjects.filter((p) => p.status === 'coming_soon').length;
    const draftProjects = allProjects.filter((p) => p.status === 'draft').length;
    const totalFiles = allFiles.length;
    const publicFiles = allFiles.filter((f) => f.isPublic).length;
    const privateFiles = allFiles.filter((f) => !f.isPublic).length;
    const unreadMessages = allMessages.filter((m) => m.status === 'unread').length;

    res.json({
      stats: {
        totalProjects,
        publishedProjects,
        comingSoonProjects,
        draftProjects,
        totalFiles,
        publicFiles,
        privateFiles,
        unreadMessages,
      },
      recentProjects: allProjects.slice(0, 5),
      recentFiles: allFiles.slice(0, 6),
      settings: settingsRows[0] || null,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

app.get('/api/admin/projects', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const [allProjects, allFiles] = await Promise.all([
      db.select().from(projects).orderBy(desc(projects.createdAt)),
      db
        .select({
          id: projectFiles.id,
          projectId: projectFiles.projectId,
          folderPath: projectFiles.folderPath,
          fileKind: projectFiles.fileKind,
          originalName: projectFiles.originalName,
          mimeType: projectFiles.mimeType,
          sizeBytes: projectFiles.sizeBytes,
          isPublic: projectFiles.isPublic,
          createdAt: projectFiles.createdAt,
          updatedAt: projectFiles.updatedAt,
        })
        .from(projectFiles)
        .orderBy(desc(projectFiles.createdAt)),
    ]);

    const filesMap = new Map<number, typeof allFiles>();
    for (const f of allFiles) {
      if (f.projectId !== null) {
        const list = filesMap.get(f.projectId) || [];
        list.push(f);
        filesMap.set(f.projectId, list);
      }
    }

    res.json({
      projects: allProjects.map((p) => ({
        ...p,
        files: filesMap.get(p.id) || [],
      })),
    });
  } catch (error) {
    console.error('Admin projects fetch failed:', error);
    res.status(500).json({ error: 'Unable to fetch projects.' });
  }
});

app.post('/api/admin/projects', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const name = String(req.body?.name || '').trim();
    const shortDescription = String(req.body?.shortDescription || '').trim();
    const fullDescription = String(req.body?.fullDescription || shortDescription).trim();
    const purpose = String(req.body?.purpose || '').trim();
    const category = String(req.body?.category || '').trim() || 'Software Project';
    const liveDemoUrl = String(req.body?.liveDemoUrl || '').trim();
    const alternateDemoUrl = String(req.body?.alternateDemoUrl || '').trim();
    const githubUrl = String(req.body?.githubUrl || '').trim();
    const teamName = String(req.body?.teamName || '').trim();
    const organizationName = String(req.body?.organizationName || '').trim();
    const thumbnailUrl = String(req.body?.thumbnailUrl || '').trim();
    const status = String(req.body?.status || 'draft').trim();
    const isFeatured = Boolean(req.body?.isFeatured);

    if (!name || name.length > 140) {
      return res.status(400).json({ error: 'Project name is required (max 140 characters).' });
    }
    if (!shortDescription) {
      return res.status(400).json({ error: 'Short description is required.' });
    }
    if (!ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid project status.' });
    }
    if (
      !isValidSafeHttpUrlOrEmpty(liveDemoUrl) ||
      !isValidSafeHttpUrlOrEmpty(alternateDemoUrl) ||
      !isValidSafeHttpUrlOrEmpty(githubUrl)
    ) {
      return res.status(400).json({ error: 'URLs must start with http:// or https://.' });
    }

    const technologies = Array.isArray(req.body?.technologies)
      ? req.body.technologies.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    const features = Array.isArray(req.body?.features)
      ? req.body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : [];

    const slug = await generateUniqueSlug(name);
    const customFolder = String(req.body?.folderPath || '').trim();
    const folderPath = customFolder || `ProjectVerse/Projects/${folderSlugify(name)}`;

    await db
      .insert(categories)
      .values({
        name: category,
        slug: slugifyText(category),
        accentColor: 'emerald',
      })
      .onConflictDoNothing();

    // Place newly published/created projects at the top of the gallery (displayOrder 0)
    const minOrderRes = await db
      .select({ minOrder: sql<number>`coalesce(min(${projects.displayOrder}), 1)::int` })
      .from(projects);
    const nextTopOrder = (minOrderRes[0]?.minOrder ?? 1) - 1;

    const inserted = await db
      .insert(projects)
      .values({
        slug,
        name,
        shortDescription,
        fullDescription: fullDescription || shortDescription,
        purpose,
        category,
        technologies,
        features,
        liveDemoUrl: sanitizeSafeHttpUrl(liveDemoUrl),
        alternateDemoUrl: sanitizeSafeHttpUrl(alternateDemoUrl),
        githubUrl: sanitizeSafeHttpUrl(githubUrl),
        teamName,
        organizationName,
        thumbnailUrl: thumbnailUrl.startsWith('/api/files/')
          ? thumbnailUrl
          : sanitizeSafeHttpUrl(thumbnailUrl),
        folderPath,
        status,
        isFeatured,
        displayOrder: nextTopOrder,
      })
      .returning();

    res.status(201).json({ project: { ...inserted[0], files: [] } });
  } catch (error) {
    console.error('Create project failed:', error);
    res.status(500).json({ error: 'Failed to create project.' });
  }
});

app.patch('/api/admin/projects/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const existing = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const current = existing[0];
    const name = req.body?.name !== undefined ? String(req.body.name).trim() : current.name;
    const shortDescription =
      req.body?.shortDescription !== undefined
        ? String(req.body.shortDescription).trim()
        : current.shortDescription;
    const fullDescription =
      req.body?.fullDescription !== undefined
        ? String(req.body.fullDescription).trim()
        : current.fullDescription;
    const purpose = req.body?.purpose !== undefined ? String(req.body.purpose).trim() : current.purpose || '';
    const category = req.body?.category !== undefined ? String(req.body.category).trim() : current.category;
    const liveDemoUrl =
      req.body?.liveDemoUrl !== undefined ? String(req.body.liveDemoUrl).trim() : current.liveDemoUrl || '';
    const alternateDemoUrl =
      req.body?.alternateDemoUrl !== undefined
        ? String(req.body.alternateDemoUrl).trim()
        : current.alternateDemoUrl || '';
    const githubUrl =
      req.body?.githubUrl !== undefined ? String(req.body.githubUrl).trim() : current.githubUrl || '';
    const teamName = req.body?.teamName !== undefined ? String(req.body.teamName).trim() : current.teamName || '';
    const organizationName =
      req.body?.organizationName !== undefined
        ? String(req.body.organizationName).trim()
        : current.organizationName || '';
    const folderPath =
      req.body?.folderPath !== undefined ? String(req.body.folderPath).trim() : current.folderPath;
    const status = req.body?.status !== undefined ? String(req.body.status).trim() : current.status;
    const isFeatured =
      req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : current.isFeatured;

    if (!name || !shortDescription) {
      return res.status(400).json({ error: 'Project name and short description are required.' });
    }
    if (!ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid project status.' });
    }
    if (
      !isValidSafeHttpUrlOrEmpty(liveDemoUrl) ||
      !isValidSafeHttpUrlOrEmpty(alternateDemoUrl) ||
      !isValidSafeHttpUrlOrEmpty(githubUrl)
    ) {
      return res.status(400).json({ error: 'External URLs must start with http:// or https://.' });
    }

    const technologies = Array.isArray(req.body?.technologies)
      ? req.body.technologies.map((t: unknown) => String(t).trim()).filter(Boolean)
      : current.technologies;
    const features = Array.isArray(req.body?.features)
      ? req.body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : current.features;

    const slug = name !== current.name ? await generateUniqueSlug(name, id) : current.slug;

    if (category) {
      await db
        .insert(categories)
        .values({ name: category, slug: slugifyText(category), accentColor: 'emerald' })
        .onConflictDoNothing();
    }

    const updated = await db
      .update(projects)
      .set({
        slug,
        name,
        shortDescription,
        fullDescription,
        purpose,
        category,
        technologies,
        features,
        liveDemoUrl: sanitizeSafeHttpUrl(liveDemoUrl),
        alternateDemoUrl: sanitizeSafeHttpUrl(alternateDemoUrl),
        githubUrl: sanitizeSafeHttpUrl(githubUrl),
        teamName,
        organizationName,
        folderPath: folderPath || current.folderPath,
        status,
        isFeatured,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();

    res.json({ project: updated[0] });
  } catch (error) {
    console.error('Update project failed:', error);
    res.status(500).json({ error: 'Failed to update project.' });
  }
});

app.delete('/api/admin/projects/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const deleted = await db.delete(projects).where(eq(projects.id, id)).returning();
    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    res.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error('Delete project failed:', error);
    res.status(500).json({ error: 'Failed to delete project.' });
  }
});

// Folder & File Management
app.get('/api/admin/files', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const [allProjects, allFiles] = await Promise.all([
      db.select().from(projects).orderBy(asc(projects.displayOrder), desc(projects.createdAt)),
      db
        .select({
          id: projectFiles.id,
          projectId: projectFiles.projectId,
          folderPath: projectFiles.folderPath,
          fileKind: projectFiles.fileKind,
          originalName: projectFiles.originalName,
          mimeType: projectFiles.mimeType,
          sizeBytes: projectFiles.sizeBytes,
          isPublic: projectFiles.isPublic,
          createdAt: projectFiles.createdAt,
          updatedAt: projectFiles.updatedAt,
        })
        .from(projectFiles)
        .orderBy(desc(projectFiles.createdAt)),
    ]);

    res.json({ projects: allProjects, files: allFiles });
  } catch (error) {
    console.error('List admin files failed:', error);
    res.status(500).json({ error: 'Unable to load project folders and files.' });
  }
});

app.post(
  '/api/admin/files/upload',
  requireAdmin,
  upload.array('files', 15),
  async (req: AuthRequest, res: Response) => {
    try {
      const uploadedFiles = (req.files as Express.Multer.File[]) || [];
      if (uploadedFiles.length === 0) {
        return res.status(400).json({ error: 'No files were attached to the upload.' });
      }

      const rawProjectId = req.body?.projectId ? Number(req.body.projectId) : null;
      const fileKind = String(req.body?.fileKind || 'documentation').trim();
      const rawFolderPath = String(req.body?.folderPath || '').trim();
      const requestedPublic = req.body?.isPublic === 'true' || req.body?.isPublic === true;

      if (!ALLOWED_FILE_KINDS.has(fileKind)) {
        return res.status(400).json({ error: 'Invalid file type classification.' });
      }

      let resolvedProjectId: number | null = null;
      let baseFolder = rawFolderPath || 'ProjectVerse/Global';

      if (rawProjectId !== null && Number.isInteger(rawProjectId) && rawProjectId > 0) {
        const proj = await db
          .select()
          .from(projects)
          .where(eq(projects.id, rawProjectId))
          .limit(1);
        if (proj.length === 0) {
          return res.status(404).json({ error: 'Target project not found.' });
        }
        resolvedProjectId = proj[0].id;
        if (!rawFolderPath) {
          if (fileKind === 'screenshot' || fileKind === 'thumbnail') {
            baseFolder = `${proj[0].folderPath}/Screenshots`;
          } else if (fileKind === 'pdf' || fileKind === 'documentation') {
            baseFolder = `${proj[0].folderPath}/Documentation`;
          } else {
            baseFolder = proj[0].folderPath;
          }
        }
      }

      const forcePublic = fileKind === 'profile_photo' || fileKind === 'thumbnail';
      const effectivePublic = forcePublic ? true : requestedPublic;

      const createdRecords = [];

      for (const f of uploadedFiles) {
        const safeName = sanitizeFileName(f.originalname);
        const insertedMeta = await db
          .insert(projectFiles)
          .values({
            projectId: resolvedProjectId,
            folderPath: baseFolder,
            fileKind,
            originalName: safeName,
            mimeType: f.mimetype || 'application/octet-stream',
            sizeBytes: f.size,
            isPublic: effectivePublic,
          })
          .returning();

        const fileRecord = insertedMeta[0];

        await db.insert(fileBlobs).values({
          fileId: fileRecord.id,
          data: f.buffer,
        });

        // Update linked profile photo or thumbnail URL automatically
        if (fileKind === 'profile_photo') {
          await db
            .update(portfolioSettings)
            .set({
              profilePhotoFileId: fileRecord.id,
              profilePhotoUrl: `/api/files/${fileRecord.id}`,
              updatedAt: new Date(),
            });
        } else if (fileKind === 'thumbnail' && resolvedProjectId !== null) {
          await db
            .update(projects)
            .set({
              thumbnailUrl: `/api/files/${fileRecord.id}`,
              updatedAt: new Date(),
            })
            .where(eq(projects.id, resolvedProjectId));
        }

        createdRecords.push(fileRecord);
      }

      res.status(201).json({ files: createdRecords });
    } catch (error) {
      console.error('File upload failed:', error);
      res.status(500).json({ error: 'File upload failed.' });
    }
  }
);

app.post(
  '/api/admin/files/:id/replace',
  requireAdmin,
  upload.single('file'),
  async (req: AuthRequest, res: Response) => {
    try {
      const fileId = Number(req.params.id);
      if (!Number.isInteger(fileId) || fileId <= 0) {
        return res.status(400).json({ error: 'Invalid file ID.' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No replacement file provided.' });
      }

      const existing = await db
        .select()
        .from(projectFiles)
        .where(eq(projectFiles.id, fileId))
        .limit(1);

      if (existing.length === 0) {
        return res.status(404).json({ error: 'File record not found.' });
      }

      const safeName = sanitizeFileName(req.file.originalname);
      const updated = await db
        .update(projectFiles)
        .set({
          originalName: safeName,
          mimeType: req.file.mimetype || 'application/octet-stream',
          sizeBytes: req.file.size,
          updatedAt: new Date(),
        })
        .where(eq(projectFiles.id, fileId))
        .returning();

      await db
        .insert(fileBlobs)
        .values({ fileId, data: req.file.buffer })
        .onConflictDoUpdate({
          target: fileBlobs.fileId,
          set: { data: req.file.buffer },
        });

      res.json({ file: updated[0] });
    } catch (error) {
      console.error('Replace file failed:', error);
      res.status(500).json({ error: 'Failed to replace file.' });
    }
  }
);

app.patch('/api/admin/files/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const fileId = Number(req.params.id);
    if (!Number.isInteger(fileId) || fileId <= 0) {
      return res.status(400).json({ error: 'Invalid file ID.' });
    }

    const existing = await db
      .select()
      .from(projectFiles)
      .where(eq(projectFiles.id, fileId))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const current = existing[0];
    const isPublic =
      req.body?.isPublic !== undefined ? Boolean(req.body.isPublic) : current.isPublic;
    const folderPath =
      req.body?.folderPath !== undefined
        ? String(req.body.folderPath).trim() || current.folderPath
        : current.folderPath;
    const originalName =
      req.body?.originalName !== undefined
        ? sanitizeFileName(String(req.body.originalName))
        : current.originalName;

    const updated = await db
      .update(projectFiles)
      .set({
        isPublic,
        folderPath,
        originalName,
        updatedAt: new Date(),
      })
      .where(eq(projectFiles.id, fileId))
      .returning();

    res.json({ file: updated[0] });
  } catch (error) {
    console.error('Update file failed:', error);
    res.status(500).json({ error: 'Failed to update file metadata.' });
  }
});

app.delete('/api/admin/files/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const fileId = Number(req.params.id);
    if (!Number.isInteger(fileId) || fileId <= 0) {
      return res.status(400).json({ error: 'Invalid file ID.' });
    }

    const existing = await db
      .select()
      .from(projectFiles)
      .where(eq(projectFiles.id, fileId))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const target = existing[0];
    await db.delete(projectFiles).where(eq(projectFiles.id, fileId));

    // Clean up URL references if this file was a thumbnail or profile photo
    if (target.fileKind === 'profile_photo') {
      await db
        .update(portfolioSettings)
        .set({ profilePhotoFileId: null, profilePhotoUrl: '', updatedAt: new Date() })
        .where(eq(portfolioSettings.profilePhotoFileId, fileId));
    }
    if (target.fileKind === 'thumbnail' && target.projectId !== null) {
      await db
        .update(projects)
        .set({ thumbnailUrl: '', updatedAt: new Date() })
        .where(
          and(
            eq(projects.id, target.projectId),
            eq(projects.thumbnailUrl, `/api/files/${fileId}`)
          )
        );
    }

    res.json({ ok: true, deletedId: fileId });
  } catch (error) {
    console.error('Delete file failed:', error);
    res.status(500).json({ error: 'Failed to delete file.' });
  }
});

// Admin Settings, Education, Timeline, Skills, Messages, Admin Allowlist
app.get('/api/admin/settings', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const rows = await db.select().from(portfolioSettings).limit(1);
    res.json({ settings: rows[0] || null });
  } catch (error) {
    console.error('Admin settings load failed:', error);
    res.status(500).json({ error: 'Unable to load settings.' });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const currentRows = await db.select().from(portfolioSettings).limit(1);
    if (currentRows.length === 0) {
      return res.status(404).json({ error: 'Portfolio settings not initialized.' });
    }

    const current = currentRows[0];
    const linkedinUrl = String(req.body?.linkedinUrl ?? current.linkedinUrl ?? '').trim();
    const githubUrl = String(req.body?.githubUrl ?? current.githubUrl).trim();
    const email = String(req.body?.email ?? current.email).trim();
    const defaultTheme = String(req.body?.defaultTheme ?? current.defaultTheme).trim();

    if (!isValidSafeHttpUrlOrEmpty(linkedinUrl) || !isValidSafeHttpUrlOrEmpty(githubUrl)) {
      return res.status(400).json({ error: 'Social URLs must start with http:// or https://.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid contact email address.' });
    }
    if (!ALLOWED_THEMES.has(defaultTheme)) {
      return res.status(400).json({ error: 'Invalid default theme value.' });
    }

    const strengths: StrengthItem[] = Array.isArray(req.body?.strengths)
      ? req.body.strengths.map((s: any, idx: number) => ({
          id: String(s?.id || `strength-${idx + 1}`),
          title: String(s?.title || '').trim(),
          description: String(s?.description || '').trim(),
          icon: String(s?.icon || 'layers').trim(),
        })).filter((s: StrengthItem) => s.title.length > 0)
      : current.strengths;

    const updated = await db
      .update(portfolioSettings)
      .set({
        name: String(req.body?.name ?? current.name).trim() || current.name,
        professionalTitle:
          String(req.body?.professionalTitle ?? current.professionalTitle).trim() ||
          current.professionalTitle,
        heroHeading:
          String(req.body?.heroHeading ?? current.heroHeading).trim() || current.heroHeading,
        heroSubtitle:
          String(req.body?.heroSubtitle ?? current.heroSubtitle).trim() || current.heroSubtitle,
        introText: String(req.body?.introText ?? current.introText).trim() || current.introText,
        location: String(req.body?.location ?? current.location).trim() || current.location,
        email,
        githubUrl: sanitizeSafeHttpUrl(githubUrl) || current.githubUrl,
        githubUsername:
          String(req.body?.githubUsername ?? current.githubUsername).trim() ||
          current.githubUsername,
        linkedinUrl: sanitizeSafeHttpUrl(linkedinUrl),
        phoneNumber: String(req.body?.phoneNumber ?? current.phoneNumber ?? '').trim(),
        showPhonePublicly:
          req.body?.showPhonePublicly !== undefined
            ? Boolean(req.body.showPhonePublicly)
            : current.showPhonePublicly,
        profilePhotoUrl:
          req.body?.profilePhotoUrl !== undefined
            ? String(req.body.profilePhotoUrl).trim()
            : current.profilePhotoUrl,
        defaultTheme,
        strengths,
        updatedAt: new Date(),
      })
      .where(eq(portfolioSettings.id, current.id))
      .returning();

    res.json({ settings: updated[0] });
  } catch (error) {
    console.error('Update settings failed:', error);
    res.status(500).json({ error: 'Failed to update portfolio settings.' });
  }
});

// Education CRUD
app.post('/api/admin/education', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const institution = String(req.body?.institution || '').trim();
    const degree = String(req.body?.degree || '').trim();
    const branch = String(req.body?.branch || '').trim();
    const academicStatus = String(req.body?.academicStatus || '').trim();
    const cgpa = String(req.body?.cgpa || '').trim();
    const expectedGraduation = String(req.body?.expectedGraduation || '').trim();
    const highlights = String(req.body?.highlights || '').trim();

    if (!institution || !degree || !branch) {
      return res.status(400).json({ error: 'Institution, degree, and branch are required.' });
    }

    const inserted = await db
      .insert(education)
      .values({
        institution,
        degree,
        branch,
        academicStatus,
        cgpa,
        expectedGraduation,
        highlights,
        sortOrder: Number(req.body?.sortOrder || 0),
      })
      .returning();

    res.status(201).json({ education: inserted[0] });
  } catch (error) {
    console.error('Create education failed:', error);
    res.status(500).json({ error: 'Failed to create education entry.' });
  }
});

app.put('/api/admin/education/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid education ID.' });
    }

    const updated = await db
      .update(education)
      .set({
        institution: String(req.body?.institution || '').trim(),
        degree: String(req.body?.degree || '').trim(),
        branch: String(req.body?.branch || '').trim(),
        academicStatus: String(req.body?.academicStatus || '').trim(),
        cgpa: String(req.body?.cgpa || '').trim(),
        expectedGraduation: String(req.body?.expectedGraduation || '').trim(),
        highlights: String(req.body?.highlights || '').trim(),
        updatedAt: new Date(),
      })
      .where(eq(education.id, id))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Education record not found.' });
    }
    res.json({ education: updated[0] });
  } catch (error) {
    console.error('Update education failed:', error);
    res.status(500).json({ error: 'Failed to update education entry.' });
  }
});

app.delete('/api/admin/education/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid education ID.' });
    }
    await db.delete(education).where(eq(education.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete education failed:', error);
    res.status(500).json({ error: 'Failed to delete education entry.' });
  }
});

// Timeline CRUD (About + Journey)
app.post('/api/admin/timeline', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const section = String(req.body?.section || 'journey').trim();
    const yearOrLabel = String(req.body?.yearOrLabel || '').trim();
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const sortOrder = Number(req.body?.sortOrder || 0);

    if (section !== 'about' && section !== 'journey') {
      return res.status(400).json({ error: 'Section must be about or journey.' });
    }
    if (!yearOrLabel || !title || !description) {
      return res.status(400).json({ error: 'Label, title, and description are required.' });
    }

    const inserted = await db
      .insert(timelineEntries)
      .values({ section, yearOrLabel, title, description, sortOrder })
      .returning();

    res.status(201).json({ entry: inserted[0] });
  } catch (error) {
    console.error('Create timeline entry failed:', error);
    res.status(500).json({ error: 'Failed to create timeline entry.' });
  }
});

app.put('/api/admin/timeline/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid timeline ID.' });
    }

    const updated = await db
      .update(timelineEntries)
      .set({
        yearOrLabel: String(req.body?.yearOrLabel || '').trim(),
        title: String(req.body?.title || '').trim(),
        description: String(req.body?.description || '').trim(),
        sortOrder: Number(req.body?.sortOrder ?? 0),
      })
      .where(eq(timelineEntries.id, id))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Timeline entry not found.' });
    }
    res.json({ entry: updated[0] });
  } catch (error) {
    console.error('Update timeline failed:', error);
    res.status(500).json({ error: 'Failed to update timeline entry.' });
  }
});

app.delete('/api/admin/timeline/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid timeline ID.' });
    }
    await db.delete(timelineEntries).where(eq(timelineEntries.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete timeline failed:', error);
    res.status(500).json({ error: 'Failed to delete timeline entry.' });
  }
});

// Skills CRUD
app.post('/api/admin/skills', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const name = String(req.body?.name || '').trim();
    const category = String(req.body?.category || '').trim();
    const iconKey = String(req.body?.iconKey || 'code').trim();
    const sortOrder = Number(req.body?.sortOrder || 0);

    if (!name || !category) {
      return res.status(400).json({ error: 'Skill name and category are required.' });
    }

    const inserted = await db
      .insert(skills)
      .values({ name, category, iconKey, sortOrder })
      .returning();
    res.status(201).json({ skill: inserted[0] });
  } catch (error) {
    console.error('Create skill failed:', error);
    res.status(500).json({ error: 'Failed to add skill.' });
  }
});

app.put('/api/admin/skills/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid skill ID.' });
    }
    const updated = await db
      .update(skills)
      .set({
        name: String(req.body?.name || '').trim(),
        category: String(req.body?.category || '').trim(),
        iconKey: String(req.body?.iconKey || 'code').trim(),
        sortOrder: Number(req.body?.sortOrder ?? 0),
      })
      .where(eq(skills.id, id))
      .returning();
    if (updated.length === 0) {
      return res.status(404).json({ error: 'Skill not found.' });
    }
    res.json({ skill: updated[0] });
  } catch (error) {
    console.error('Update skill failed:', error);
    res.status(500).json({ error: 'Failed to update skill.' });
  }
});

app.delete('/api/admin/skills/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid skill ID.' });
    }
    await db.delete(skills).where(eq(skills.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete skill failed:', error);
    res.status(500).json({ error: 'Failed to delete skill.' });
  }
});

// Messages inbox for admin
app.get('/api/admin/messages', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
    res.json({ messages: rows });
  } catch (error) {
    console.error('Load messages failed:', error);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

app.patch('/api/admin/messages/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || 'read').trim();
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid message ID.' });
    }
    if (!['unread', 'read', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const updated = await db
      .update(contactMessages)
      .set({ status })
      .where(eq(contactMessages.id, id))
      .returning();
    res.json({ message: updated[0] });
  } catch (error) {
    console.error('Update message failed:', error);
    res.status(500).json({ error: 'Failed to update message status.' });
  }
});

app.delete('/api/admin/messages/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid message ID.' });
    }
    await db.delete(contactMessages).where(eq(contactMessages.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete message failed:', error);
    res.status(500).json({ error: 'Failed to delete message.' });
  }
});

// Admin allowlist management
app.get('/api/admin/admins', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const list = await db
      .select()
      .from(adminAllowlist)
      .orderBy(asc(adminAllowlist.createdAt));
    res.json({ admins: list });
  } catch (error) {
    console.error('Load admin allowlist failed:', error);
    res.status(500).json({ error: 'Failed to load authorized admins.' });
  }
});

app.post('/api/admin/admins', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    const inserted = await db
      .insert(adminAllowlist)
      .values({ email, addedByEmail: req.user?.email || 'admin' })
      .onConflictDoNothing()
      .returning();
    res.status(201).json({ admin: inserted[0] || { email } });
  } catch (error) {
    console.error('Add admin email failed:', error);
    res.status(500).json({ error: 'Failed to authorize admin email.' });
  }
});

app.delete('/api/admin/admins/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid allowlist ID.' });
    }
    const countRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(adminAllowlist);
    if ((countRes[0]?.count ?? 0) <= 1) {
      return res.status(400).json({ error: 'At least one authorized admin must remain.' });
    }
    await db.delete(adminAllowlist).where(eq(adminAllowlist.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Remove admin email failed:', error);
    res.status(500).json({ error: 'Failed to remove admin email.' });
  }
});

// Export portfolio JSON snapshot
app.get('/api/admin/export', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [settingsRows, eduRows, timelineRows, skillRows, projectRows, fileRows] =
      await Promise.all([
        db.select().from(portfolioSettings),
        db.select().from(education),
        db.select().from(timelineEntries),
        db.select().from(skills),
        db.select().from(projects),
        db
          .select({
            id: projectFiles.id,
            projectId: projectFiles.projectId,
            folderPath: projectFiles.folderPath,
            fileKind: projectFiles.fileKind,
            originalName: projectFiles.originalName,
            mimeType: projectFiles.mimeType,
            sizeBytes: projectFiles.sizeBytes,
            isPublic: projectFiles.isPublic,
            createdAt: projectFiles.createdAt,
          })
          .from(projectFiles),
      ]);

    res.setHeader('Content-Disposition', 'attachment; filename="projectverse-export.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      settings: settingsRows[0] || null,
      education: eduRows,
      timeline: timelineRows,
      skills: skillRows,
      projects: projectRows,
      files: fileRows,
    });
  } catch (error) {
    console.error('Export failed:', error);
    res.status(500).json({ error: 'Export failed.' });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ProjectVerse server listening on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  void startServer();
}

export default app;
