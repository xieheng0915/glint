# Glint API And Page Contract

Status: Draft v0.3
Date: 2026-05-02
Owner: Architect Agent

This document defines the MVP page list, page data needs, shared TypeScript data
shapes, and target API endpoints. It is meant to be reviewed before Backend and
Frontend agents start parallel implementation.

## Conventions

```ts
type UUID = string;
type ISODateTime = string;
type Url = string;

type CursorPage<T> = {
  next: string | null;
  previous: string | null;
  results: T[];
};

type ApiError = {
  code: string;
  message: string;
  field_errors?: Record<string, string[]>;
};
```

Rules:

- API prefix: `/api/v1/`.
- Dates: ISO 8601 strings.
- Public lists: cursor pagination.
- Authenticated mutation endpoints require JWT access token.
- The generated OpenAPI types should be the source of truth for frontend code.

## Shared Entities

```ts
type AuthorMini = {
  id: UUID;
  username: string;
  avatar: Url | null;
  is_verified: boolean;
};

type Category = {
  id: number;
  name: string;
  slug: string;
};

type Tag = {
  id: number;
  name: string;
  slug: string;
};

type UserProfile = {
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

type CurrentUser = UserProfile & {
  email: string;
};
```

## Auth Schemas

```ts
type RegisterRequest = {
  email: string;
  username: string;
  password: string;
};

type LoginRequest = {
  email: string;
  password: string;
};

type TokenPair = {
  access: string;
  refresh: string;
};

type RefreshTokenRequest = {
  refresh: string;
};

type RefreshTokenResponse = {
  access: string;
};
```

Target endpoints:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `POST` | `/api/v1/auth/register/` | No | Create account and return tokens |
| `POST` | `/api/v1/auth/token/` | No | Login and receive tokens |
| `POST` | `/api/v1/auth/token/refresh/` | No | Refresh access token |
| `GET` | `/api/v1/auth/me/` | Yes | Fetch current user |

Decision:

- Registration returns `TokenPair` immediately.

## Post Schemas

```ts
type PostStatus = 'draft' | 'published' | 'archived';

type PostCard = {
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

type PostDetail = PostCard & {
  content: string;
  tags: Tag[];
  status: PostStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  liked_by_me?: boolean;
};

type CreatePostRequest = {
  title: string;
  content: string;
  excerpt?: string;
  cover_media_id?: UUID | null;
  category_id?: number | null;
  tag_ids?: number[];
  status: 'draft' | 'published';
};

type UpdatePostRequest = Partial<CreatePostRequest>;

type DraftPost = {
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

type ManagedPost = DraftPost & {
  view_count: number;
  like_count: number;
  published_at: ISODateTime | null;
};

type PublishPostRequest = {
  id: UUID;
};
```

Target endpoints:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `GET` | `/api/v1/posts/` | Optional | Published masonry feed |
| `POST` | `/api/v1/posts/` | Yes | Create draft or publish |
| `GET` | `/api/v1/posts/{slug}/` | Optional | Post detail |
| `PATCH` | `/api/v1/posts/{slug}/` | Author | Edit post |
| `POST` | `/api/v1/posts/{slug}/publish/` | Author | Publish draft |
| `POST` | `/api/v1/posts/{slug}/archive/` | Author | Archive post |
| `POST` | `/api/v1/posts/{slug}/like/` | Yes | Toggle like |
| `GET` | `/api/v1/me/posts/` | Yes | Current user's posts, optionally filtered by `status` |
| `GET` | `/api/v1/me/drafts/` | Yes | Current user's drafts |

Decisions:

- Post body content is Markdown only for MVP.
- User-facing delete is archive-only. Hard delete is not part of MVP.
- Current scaffold may route posts as `/api/v1/posts/posts/`. Backend should
  flatten this to `/api/v1/posts/` before Frontend depends on it.

## Comment Schemas

```ts
type Comment = {
  id: UUID;
  content: string;
  author: AuthorMini;
  parent: UUID | null;
  replies: Comment[];
  created_at: ISODateTime;
};

type CreateCommentRequest = {
  content: string;
  parent?: UUID | null;
};
```

Target endpoints:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `GET` | `/api/v1/posts/{slug}/comments/` | Optional | List comments |
| `POST` | `/api/v1/posts/{slug}/comments/` | Yes | Create comment |

MVP constraint:

- Return top-level comments with up to 5 inline replies.
- Full nested comment pagination can be deferred.

## Media Schemas

```ts
type MediaAsset = {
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

type InitiateUploadRequest = {
  filename: string;
  content_type: string;
  file_size: number;
  media_type: 'image' | 'video';
};

type InitiateUploadResponse = {
  media_id: UUID;
  upload_url: string;
  upload_method: 'PUT' | 'POST';
  file_key: string;
};

type CompleteUploadRequest = {
  media_id: UUID;
};

type CompleteUploadResponse = {
  status: 'processing';
  media_id: UUID;
};
```

Target endpoints:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `POST` | `/api/v1/media/upload/init/` | Yes | Create upload target |
| `POST` | `/api/v1/media/upload/complete/` | Yes | Mark upload complete |
| `GET` | `/api/v1/media/{id}/` | Owner | Fetch media status |

## Content Generation Schemas

```ts
type GenerateContentMode =
  | 'outline'
  | 'draft'
  | 'rewrite'
  | 'summary'
  | 'title'
  | 'excerpt';

type GenerateContentTone =
  | 'neutral'
  | 'professional'
  | 'casual'
  | 'playful';

type GenerateContentRequest = {
  prompt: string;
  mode: GenerateContentMode;
  source_content?: string;
  tone?: GenerateContentTone;
  language?: 'zh' | 'en';
};

type GeneratedContent = {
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

type GenerateContentResponse = {
  id: UUID;
  generated_text: string;
  suggestions?: string[];
};
```

Target endpoint:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `POST` | `/api/v1/ai/generate/` | Yes | Generate writing support content |
| `GET` | `/api/v1/ai/generations/` | Yes | List generated content history |
| `DELETE` | `/api/v1/ai/generations/{id}/` | Owner | Delete generated content history item |

MVP behavior:

- The endpoint is synchronous for short requests.
- The response is not automatically saved into a post.
- The user chooses whether to insert generated text into the editor.
- Every generated output is saved to a centralized, user-owned history area.
- Users can review and delete generated outputs from history.

Deferred behavior:

- Long-running generation jobs.
- Provider selection.
- Billing, quotas, or usage analytics.

## User And Follow Schemas

```ts
type FollowResponse = {
  following: boolean;
  follower_count: number;
};
```

Target endpoints:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `GET` | `/api/v1/users/{username}/` | Optional | Public user profile |
| `GET` | `/api/v1/users/{username}/posts/` | Optional | User's published posts |
| `POST` | `/api/v1/users/{username}/follow/` | Yes | Toggle follow |
| `PATCH` | `/api/v1/me/profile/` | Yes | Update own profile |

## Taxonomy Schemas

Target endpoints:

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| `GET` | `/api/v1/categories/` | No | List categories |
| `GET` | `/api/v1/tags/` | No | List tags |
| `GET` | `/api/v1/categories/{slug}/posts/` | Optional | Posts by category |
| `GET` | `/api/v1/tags/{slug}/posts/` | Optional | Posts by tag |

## MVP Page List

### Home Feed

Route: `/`

Primary data:

```ts
type HomePageData = {
  posts: CursorPage<PostCard>;
  categories?: Category[];
  tags?: Tag[];
};
```

Uses:

- `GET /api/v1/posts/`
- Optional: `GET /api/v1/categories/`
- Optional: `GET /api/v1/tags/`

MVP notes:

- Desktop masonry feed.
- Infinite cursor pagination.
- Category/tag filtering can be basic or deferred.

### Post Detail

Route: `/posts/[slug]`

Primary data:

```ts
type PostDetailPageData = {
  post: PostDetail;
  comments: CursorPage<Comment>;
};
```

Uses:

- `GET /api/v1/posts/{slug}/`
- `GET /api/v1/posts/{slug}/comments/`
- `POST /api/v1/posts/{slug}/like/`

### User Profile

Route: `/users/[username]`

Primary data:

```ts
type UserProfilePageData = {
  user: UserProfile;
  posts: CursorPage<PostCard>;
};
```

Uses:

- `GET /api/v1/users/{username}/`
- `GET /api/v1/users/{username}/posts/`
- `POST /api/v1/users/{username}/follow/`

Agent design constraints:

- Frontend Agent may decide the first-pass layout.
- Must include avatar, username, bio, follower count, following count, post
  count, published post list, and follow button.
- Must match the visual direction of the homepage and post detail page.
- Must not introduce new API fields without updating this contract first.

### Login

Route: `/login`

Uses:

- `POST /api/v1/auth/token/`
- Redirect to home or previous page after success.

### Register

Route: `/register`

Uses:

- `POST /api/v1/auth/register/`
- Decision: registration returns tokens.

### Write

Route: `/posts/new`

Primary data:

```ts
type WritePageState = {
  draft: DraftPost | null;
  categories: Category[];
  tags: Tag[];
  uploaded_media: MediaAsset[];
};
```

Uses:

- `POST /api/v1/posts/`
- `PATCH /api/v1/posts/{slug}/`
- `POST /api/v1/posts/{slug}/publish/`
- `POST /api/v1/media/upload/init/`
- `POST /api/v1/media/upload/complete/`
- `GET /api/v1/media/{id}/`
- `POST /api/v1/ai/generate/`
- `GET /api/v1/ai/generations/`
- `DELETE /api/v1/ai/generations/{id}/`

MVP notes:

- Desktop editor only.
- Markdown-only post body.
- Supports draft save and publish.
- Supports AI-assisted outline, draft, rewrite, summary, title, and excerpt.
- Generated text is inserted only after user action.

### Edit Post

Route: `/posts/[slug]/edit`

Primary data:

```ts
type EditPostPageData = {
  draft: DraftPost;
  categories: Category[];
  tags: Tag[];
};
```

Uses:

- `GET /api/v1/posts/{slug}/`
- `PATCH /api/v1/posts/{slug}/`
- `POST /api/v1/posts/{slug}/publish/`
- `POST /api/v1/ai/generate/`

### Drafts

Route: `/drafts`

Primary data:

```ts
type DraftsPageData = {
  drafts: CursorPage<DraftPost>;
};
```

Uses:

- `GET /api/v1/me/posts/?status=draft`
- `GET /api/v1/me/drafts/`

### Creator Workspace

Route: `/posts/new`

Primary data:

```ts
type CreatorWorkspaceData = {
  me: CurrentUser | null;
  posts: CursorPage<ManagedPost>;
  categories: Category[];
  tags: Tag[];
};
```

Uses:

- `GET /api/v1/me/posts/`
- `POST /api/v1/posts/`
- `POST /api/v1/posts/{slug}/archive/`
- `GET /api/v1/categories/`
- `GET /api/v1/tags/`

### Profile Settings

Route: `/settings/profile`

Primary data:

```ts
type ProfileSettingsPageData = {
  me: CurrentUser;
};
```

Uses:

- `GET /api/v1/auth/me/`
- `PATCH /api/v1/me/profile/`

Agent design constraints:

- Frontend Agent may decide the first-pass layout.
- Must include avatar, username, bio, and email display/update behavior.
- Must match the visual direction of the homepage and post detail page.
- Must not introduce new API fields without updating this contract first.

### Category Page

Route: `/categories/[slug]`

Primary data:

```ts
type CategoryPageData = {
  category: Category;
  posts: CursorPage<PostCard>;
};
```

Uses:

- `GET /api/v1/categories/{slug}/posts/`

### Tag Page

Route: `/tags/[slug]`

Primary data:

```ts
type TagPageData = {
  tag: Tag;
  posts: CursorPage<PostCard>;
};
```

Uses:

- `GET /api/v1/tags/{slug}/posts/`

### Admin Portal

Route: `/admin/`

Owner: Backend Agent

Implementation surface:

- Django Admin with Unfold.
- Model admin configuration for MVP models.
- Not a custom Next.js frontend page for MVP.

Agent design constraints:

- Agent may decide the first-pass admin layout and model admin details.
- Primary color and overall tone must be consistent with the homepage design.
- Must prioritize practical admin workflows: list display, search, filters,
  readonly fields, and useful ordering.
- Must not become a separate custom admin application without a contract update.

## Deferred Pages

Search:

- Route: `/search`
- Reason: should wait until OpenSearch indexing and ranking are designed.

Mobile-specific layouts:

- Reason: desktop-first MVP. Mobile web, iOS, and Android can reuse the same
  API data shapes later.

## Frontend Implementation Rules

- Use Tailwind for styling.
- Build desktop-first layouts for MVP.
- Mobile web, iOS, and Android layouts are deferred.
- Do not hardcode API shapes when generated types exist.
- Use the shared API client.
- Do not add direct page-level `fetch` or `axios` calls unless the shared client
  wraps them.
- Treat mobile and native clients as future consumers of the same API contract.
- Agent-generated pages must match the homepage and post detail visual
  direction.
- Profile must include avatar, username, bio, follower count, following count,
  post count, published post list, and follow button.
- Settings must include avatar, username, bio, and email display/update
  behavior.

## Resolved Decisions

Resolved for Phase 2:

- Creation route: `/posts/new`.
- Post content format: Markdown only.
- Post API route: `/api/v1/posts/`.
- Registration returns tokens immediately.
- AI generation history is saved centrally and can be deleted by the user.
- Categories and tags are included in MVP.
- User-facing post deletion is archive-only.
