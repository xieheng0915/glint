import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

export type UUID = string;
export type ISODateTime = string;
export type Url = string;

export type CursorPage<T> = {
  next: string | null;
  previous: string | null;
  results: T[];
};

export type ApiError = {
  code?: string;
  message?: string;
  detail?: string;
  field_errors?: Record<string, string[]>;
  non_field_errors?: string[];
  [key: string]: unknown;
};

export type AuthorMini = {
  id: UUID;
  username: string;
  avatar: Url | null;
  is_verified: boolean;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
};

export type Tag = {
  id: number;
  name: string;
  slug: string;
};

export type UserProfile = {
  id: UUID;
  username: string;
  bio: string;
  avatar: Url | null;
  is_verified: boolean;
  follower_count: number;
  following_count: number;
  post_count: number;
  is_following?: boolean;
};

export type CurrentUser = UserProfile & {
  email: string;
};

export type AuthTokens = {
  access: string;
  refresh: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = LoginRequest & {
  username: string;
};

export type UpdateProfileRequest = {
  username?: string;
  bio?: string;
};

export type PostStatus = 'draft' | 'published' | 'archived';

export type PostCard = {
  id: UUID;
  slug: string;
  title: string;
  excerpt: string;
  cover_image: Url | null;
  cover_aspect_ratio: number;
  author: AuthorMini;
  category: Category | null;
  view_count: number;
  like_count: number;
  published_at: ISODateTime;
};

export type PostDetail = PostCard & {
  content: string;
  tags: Tag[];
  status: PostStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  liked_by_me?: boolean;
};

export type CreatePostRequest = {
  title: string;
  content: string;
  excerpt?: string;
  cover_media_id?: UUID | null;
  category_id?: number | null;
  tag_ids?: number[];
  status: 'draft' | 'published';
};

export type DraftPost = {
  id: UUID;
  slug: string;
  title: string;
  content: string;
  excerpt: string;
  cover_image: Url | null;
  cover_media_id: UUID | null;
  cover_aspect_ratio: number;
  category: Category | null;
  tags: Tag[];
  status: PostStatus;
  autosaved_at: ISODateTime | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
};

export type ManagedPost = DraftPost & {
  view_count: number;
  like_count: number;
  published_at: ISODateTime | null;
};

export type Comment = {
  id: UUID;
  content: string;
  author: AuthorMini;
  parent: UUID | null;
  replies: Comment[];
  created_at: ISODateTime;
};

export type CreateCommentRequest = {
  content: string;
  parent?: UUID | null;
};

export type InitiateUploadRequest = {
  filename: string;
  content_type: string;
  file_size: number;
  media_type: 'image' | 'video';
};

export type InitiateUploadResponse = {
  media_id: UUID;
  upload_url: string;
  upload_method: 'PUT' | 'POST';
  file_key: string;
};

export type CompleteUploadResponse = {
  status: 'processing';
  media_id: UUID;
};

export type MediaAsset = {
  id: UUID;
  media_type: 'image' | 'video';
  status: 'uploading' | 'processing' | 'ready' | 'failed';
  original_url: Url;
  variants: Record<string, Url>;
  width: number | null;
  height: number | null;
  duration: number | null;
  created_at: ISODateTime;
};

export type GenerateContentMode =
  | 'outline'
  | 'draft'
  | 'rewrite'
  | 'summary'
  | 'title'
  | 'excerpt';

export type GenerateContentTone =
  | 'neutral'
  | 'professional'
  | 'casual'
  | 'playful';

export type GenerateContentRequest = {
  prompt: string;
  mode: GenerateContentMode;
  source_content?: string;
  tone?: GenerateContentTone;
  language?: 'zh' | 'en';
};

export type GeneratedContent = {
  id: UUID;
  prompt: string;
  mode: GenerateContentMode;
  source_content: string | null;
  tone: GenerateContentTone | null;
  language: 'zh' | 'en';
  generated_text: string;
  suggestions: string[];
  created_at: ISODateTime;
};

export type GenerateContentResponse = {
  id: UUID;
  generated_text: string;
  suggestions?: string[];
};

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

type RefreshTokenResponse = {
  access: string;
};

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

export function getStoredAccessToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function storeAuthTokens(tokens: AuthTokens) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
}

export function clearAuthTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export const api = axios.create({
  baseURL: '',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as RetriableRequestConfig | undefined;

    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const refresh =
        typeof window !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;

      if (refresh) {
        try {
          const { data } = await axios.post<RefreshTokenResponse>(
            '/api/v1/auth/token/refresh/',
            { refresh },
          );
          localStorage.setItem(ACCESS_TOKEN_KEY, data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api.request(original);
        } catch {
          clearAuthTokens();
        }
      }
    }

    return Promise.reject(error);
  },
);

function formatErrorValue(label: string, value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => `${label}: ${String(item)}`);
  }

  if (typeof value === 'string') {
    return [`${label}: ${value}`];
  }

  return [];
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.') {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data === 'string') {
      return data;
    }

    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const payload = data as Record<string, unknown>;
      const directMessage = payload.message ?? payload.detail ?? payload.error;

      if (typeof directMessage === 'string') {
        return directMessage;
      }

      const fieldErrors = payload.field_errors;
      if (
        fieldErrors &&
        typeof fieldErrors === 'object' &&
        !Array.isArray(fieldErrors)
      ) {
        const messages = Object.entries(fieldErrors).flatMap(([field, value]) =>
          formatErrorValue(field, value),
        );
        if (messages.length) return messages.join(' ');
      }

      const messages = Object.entries(payload).flatMap(([field, value]) => {
        if (['code', 'message', 'detail', 'error', 'field_errors'].includes(field)) {
          return [];
        }
        return formatErrorValue(field, value);
      });

      if (messages.length) {
        return messages.join(' ');
      }
    }

    return error.message ?? fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export function cursorFromUrl(next: string | null | undefined) {
  if (!next) return undefined;
  try {
    return new URL(next, 'http://localhost').searchParams.get('cursor') ?? undefined;
  } catch {
    return undefined;
  }
}

export async function getPosts(cursor?: string | null) {
  const { data } = await api.get<CursorPage<PostCard>>('/api/v1/posts/', {
    params: cursor ? { cursor } : undefined,
  });
  return data;
}

export async function getCategories() {
  const { data } = await api.get<Category[]>('/api/v1/categories/');
  return data;
}

export async function getTags() {
  const { data } = await api.get<Tag[]>('/api/v1/tags/');
  return data;
}

export async function getPost(slug: string) {
  const { data } = await api.get<PostDetail>(`/api/v1/posts/${slug}/`);
  return data;
}

export async function getPostComments(slug: string) {
  const { data } = await api.get<CursorPage<Comment>>(
    `/api/v1/posts/${slug}/comments/`,
  );
  return data;
}

export async function loginUser(payload: LoginRequest) {
  const { data } = await api.post<AuthTokens>('/api/v1/auth/token/', payload);
  storeAuthTokens(data);
  return data;
}

export async function registerUser(payload: RegisterRequest) {
  const { data } = await api.post<AuthTokens>('/api/v1/auth/register/', payload);
  storeAuthTokens(data);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get<CurrentUser>('/api/v1/auth/me/');
  return data;
}

export async function updateProfile(payload: UpdateProfileRequest | FormData) {
  const { data } = await api.patch<CurrentUser>('/api/v1/me/profile/', payload);
  return data;
}

export async function getMyPosts(status?: PostStatus, cursor?: string | null) {
  const { data } = await api.get<CursorPage<ManagedPost>>('/api/v1/me/posts/', {
    params: {
      ...(status ? { status } : {}),
      ...(cursor ? { cursor } : {}),
    },
  });
  return data;
}

export async function togglePostLike(slug: string) {
  const { data } = await api.post<unknown>(`/api/v1/posts/${slug}/like/`);
  return data;
}

export async function createComment(slug: string, payload: CreateCommentRequest) {
  const { data } = await api.post<Comment>(
    `/api/v1/posts/${slug}/comments/`,
    payload,
  );
  return data;
}

export async function createPost(payload: CreatePostRequest) {
  const { data } = await api.post<DraftPost | PostDetail>('/api/v1/posts/', payload);
  return data;
}

export async function archivePost(slug: string) {
  const { data } = await api.post<PostDetail>(`/api/v1/posts/${slug}/archive/`);
  return data;
}

export async function initiateUpload(payload: InitiateUploadRequest) {
  const { data } = await api.post<InitiateUploadResponse>(
    '/api/v1/media/upload/init/',
    payload,
  );
  return data;
}

export async function completeUpload(mediaId: UUID) {
  const { data } = await api.post<CompleteUploadResponse>(
    '/api/v1/media/upload/complete/',
    { media_id: mediaId },
  );
  return data;
}

export async function getMedia(mediaId: UUID) {
  const { data } = await api.get<MediaAsset>(`/api/v1/media/${mediaId}/`);
  return data;
}

export function normalizeMediaUrl(url: string | null | undefined) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === 'backend'
    ) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Relative URLs are expected in local/dev environments.
  }

  return url;
}

export function getBestMediaUrl(media: MediaAsset) {
  return normalizeMediaUrl(
    media.variants?.medium_800 ??
      media.variants?.large_1600 ??
      media.variants?.thumbnail_200 ??
      media.variants?.thumbnail ??
      media.original_url,
  );
}

export async function uploadMediaFile(file: File) {
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Please sign in before uploading media.');
  }

  const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
  const upload = await initiateUpload({
    filename: file.name,
    content_type: file.type || 'application/octet-stream',
    file_size: file.size,
    media_type: mediaType,
  });

  let uploadResponse: Response;
  if (upload.upload_method === 'PUT') {
    uploadResponse = await fetch(upload.upload_url, {
      method: upload.upload_method,
      body: file,
      headers: file.type ? { 'Content-Type': file.type } : undefined,
    });
  } else {
    const body = new FormData();
    body.append('file', file);
    uploadResponse = await fetch(upload.upload_url, {
      method: upload.upload_method,
      body,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  if (!uploadResponse.ok) {
    throw new Error('The media upload failed.');
  }

  await completeUpload(upload.media_id);
  return getMedia(upload.media_id);
}

export async function generateContent(payload: GenerateContentRequest) {
  const { data } = await api.post<GenerateContentResponse>(
    '/api/v1/ai/generate/',
    payload,
  );
  return data;
}

export async function getGenerationHistory() {
  const { data } = await api.get<CursorPage<GeneratedContent>>(
    '/api/v1/ai/generations/',
  );
  return data;
}

export async function deleteGeneration(id: UUID) {
  await api.delete(`/api/v1/ai/generations/${id}/`);
}
