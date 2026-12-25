export type AppCategory = 'app' | 'game';

export type AppStatus = 'live' | 'upcoming' | 'hidden';

export type SocialPlatform = 'none' | 'discord' | 'x' | 'instagram';

export interface StoreSettings {
  socialPlatform: SocialPlatform;
  socialUrl?: string;
  footerText?: string;
  updatedAt?: number;
}

export type CoverObjectPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'left top'
  | 'right top'
  | 'left bottom'
  | 'right bottom';

export interface AppItem {
  id: string;
  name: string;
  category: AppCategory;
  status: AppStatus;
  description: string;
  version?: string;
  releaseDate?: string; // YYYY-MM-DD
  tags: string[];
  heroTag?: string;
  featuredTags?: string[];
  exploreTag?: string;
  websiteUrl?: string;
  githubUrl?: string;
  userCountText?: string;
  iconUrl: string;
  heroUrl?: string;
  posterUrl?: string;
  cardUrl?: string;
  screenshots?: string[];
  autoCropFromCover?: boolean;
  objectPosition?: CoverObjectPosition;
  lipColor?: string;
  inHero: boolean;
  heroOrder?: number;
  isFeatured: boolean;
  featuredOrder?: number;
  createdAt?: number;
  updatedAt?: number;
}

export type AppItemInput = Omit<AppItem, 'createdAt' | 'updatedAt'>;

export const HERO_MAX_ITEMS = 4;
export const FEATURED_MAX_ITEMS = 8;
export const SCREENSHOTS_MAX_ITEMS = 10;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
