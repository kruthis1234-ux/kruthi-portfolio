import { relations } from 'drizzle-orm';
import {
  boolean,
  customType,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea';
  },
});

export interface StrengthItem {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default(''),
  role: text('role').notNull().default('visitor'), // 'admin' | 'visitor'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminAllowlist = pgTable('admin_allowlist', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  addedByEmail: text('added_by_email').default('system'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const portfolioSettings = pgTable('portfolio_settings', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  professionalTitle: text('professional_title').notNull(),
  heroHeading: text('hero_heading').notNull(),
  heroSubtitle: text('hero_subtitle').notNull(),
  introText: text('intro_text').notNull(),
  location: text('location').notNull(),
  email: text('email').notNull(),
  githubUrl: text('github_url').notNull(),
  githubUsername: text('github_username').notNull(),
  linkedinUrl: text('linkedin_url').default(''),
  phoneNumber: text('phone_number').default(''),
  showPhonePublicly: boolean('show_phone_publicly').notNull().default(false),
  profilePhotoFileId: integer('profile_photo_file_id'),
  profilePhotoUrl: text('profile_photo_url').default(''),
  defaultTheme: text('default_theme').notNull().default('colourful'), // 'light' | 'dark' | 'colourful'
  strengths: jsonb('strengths').$type<StrengthItem[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const education = pgTable('education', {
  id: serial('id').primaryKey(),
  institution: text('institution').notNull(),
  degree: text('degree').notNull(),
  branch: text('branch').notNull(),
  academicStatus: text('academic_status').notNull(),
  cgpa: text('cgpa').notNull(),
  expectedGraduation: text('expected_graduation').notNull(),
  highlights: text('highlights').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const timelineEntries = pgTable('timeline_entries', {
  id: serial('id').primaryKey(),
  section: text('section').notNull(), // 'about' | 'journey'
  yearOrLabel: text('year_or_label').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  accentColor: text('accent_color').notNull().default('emerald'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  iconKey: text('icon_key').notNull().default('code'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortDescription: text('short_description').notNull(),
  fullDescription: text('full_description').notNull(),
  purpose: text('purpose').default(''),
  category: text('category').notNull(),
  technologies: jsonb('technologies').$type<string[]>().notNull().default([]),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  liveDemoUrl: text('live_demo_url').default(''),
  alternateDemoUrl: text('alternate_demo_url').default(''),
  githubUrl: text('github_url').default(''),
  teamName: text('team_name').default(''),
  organizationName: text('organization_name').default(''),
  thumbnailUrl: text('thumbnail_url').default(''),
  folderPath: text('folder_path').notNull(),
  status: text('status').notNull().default('draft'), // 'published' | 'draft' | 'coming_soon'
  isFeatured: boolean('is_featured').notNull().default(false),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectFiles = pgTable('project_files', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  folderPath: text('folder_path').notNull(),
  fileKind: text('file_kind').notNull(), // 'thumbnail' | 'screenshot' | 'zip' | 'source_code' | 'pdf' | 'video' | 'documentation' | 'profile_photo'
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  isPublic: boolean('is_public').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const fileBlobs = pgTable('file_blobs', {
  fileId: integer('file_id')
    .primaryKey()
    .references(() => projectFiles.id, { onDelete: 'cascade' }),
  data: bytea('data').notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  senderName: text('sender_name').notNull(),
  senderEmail: text('sender_email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('unread'), // 'unread' | 'read' | 'archived'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projectsRelations = relations(projects, ({ many }) => ({
  files: many(projectFiles),
}));

export const projectFilesRelations = relations(projectFiles, ({ one }) => ({
  project: one(projects, {
    fields: [projectFiles.projectId],
    references: [projects.id],
  }),
  blob: one(fileBlobs, {
    fields: [projectFiles.id],
    references: [fileBlobs.fileId],
  }),
}));
