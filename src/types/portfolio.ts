export type PortfolioTheme = 'light' | 'dark' | 'colourful';
export type ProjectStatus = 'published' | 'draft' | 'coming_soon';

export interface StrengthItem {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface PortfolioSettings {
  id: number;
  name: string;
  professionalTitle: string;
  heroHeading: string;
  heroSubtitle: string;
  introText: string;
  location: string;
  email: string;
  githubUrl: string;
  githubUsername: string;
  linkedinUrl: string;
  phoneNumber: string;
  showPhonePublicly: boolean;
  profilePhotoUrl: string;
  defaultTheme: PortfolioTheme;
  strengths: StrengthItem[];
  updatedAt?: string;
}

export interface EducationItem {
  id: number;
  institution: string;
  degree: string;
  branch: string;
  academicStatus: string;
  cgpa: string;
  expectedGraduation: string;
  highlights: string;
  sortOrder: number;
}

export interface TimelineEntry {
  id: number;
  section: 'about' | 'journey';
  yearOrLabel: string;
  title: string;
  description: string;
  sortOrder: number;
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  accentColor: string;
}

export interface SkillItem {
  id: number;
  name: string;
  category: string;
  iconKey: string;
  sortOrder: number;
}

export interface ProjectFileItem {
  id: number;
  projectId: number | null;
  folderPath: string;
  fileKind: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ProjectItem {
  id: number;
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  purpose: string;
  category: string;
  technologies: string[];
  features: string[];
  liveDemoUrl: string;
  alternateDemoUrl: string;
  githubUrl: string;
  teamName: string;
  organizationName: string;
  thumbnailUrl: string;
  folderPath: string;
  status: ProjectStatus;
  isFeatured: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  files: ProjectFileItem[];
}

export interface PortfolioData {
  settings: PortfolioSettings;
  education: EducationItem[];
  timeline: TimelineEntry[];
  skills: SkillItem[];
  categories: CategoryItem[];
  projects: ProjectItem[];
}

export interface ContactMessageItem {
  id: number;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  createdAt: string;
}

export interface AdminOverviewData {
  stats: {
    totalProjects: number;
    publishedProjects: number;
    comingSoonProjects: number;
    draftProjects: number;
    totalFiles: number;
    publicFiles: number;
    privateFiles: number;
    unreadMessages: number;
  };
  recentProjects: ProjectItem[];
  recentFiles: ProjectFileItem[];
  settings: PortfolioSettings | null;
}

export interface AdminAllowlistItem {
  id: number;
  email: string;
  addedByEmail: string;
  createdAt: string;
}
