'use client';

import {
  Archive,
  BarChart3,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  GripVertical,
  Heart,
  Home,
  Image as ImageIcon,
  Loader2,
  LogOut,
  LockKeyhole,
  Menu,
  NotebookText,
  PencilLine,
  Play,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  clearAuthTokens,
  archivePost,
  createPost,
  deleteGeneration,
  deleteMedia,
  generateContent,
  getApiErrorMessage,
  getBestMediaUrl,
  getCurrentUser,
  getGenerationHistory,
  getMyPosts,
  getPost,
  getStoredAccessToken,
  getTags,
  loginUser,
  normalizeMediaUrl,
  publishPost,
  registerUser,
  updatePost,
  uploadMediaFile,
  type GenerateContentMode,
  type GenerateContentTone,
  type ManagedPost,
  type MediaAsset,
  type PostStatus,
} from '@/lib/api';
import { formatDate } from '@/lib/format';
import {
  brandFont,
  getTemplateImage,
  useLanguage,
} from '@/lib/language';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

const generationModes: GenerateContentMode[] = [
  'outline',
  'draft',
  'rewrite',
  'summary',
  'title',
  'excerpt',
];

const tones: GenerateContentTone[] = ['neutral', 'professional', 'casual', 'playful'];
const longformMediaSizes = ['small', 'medium', 'large', 'original'] as const;
const mediaMarkdownPattern =
  /^(!)?\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)(?:\{([^}]*)\})?\s*$/;
const composeModeMarkerPattern =
  /^\s*<!--\s*glint:compose-mode=(media|text)\s*-->\s*$/i;
const uuidPattern =
  '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const mediaVariantIdPattern = new RegExp(
  `(?:^|/)media-variants/(${uuidPattern})(?:/|$)`,
  'i',
);
const uploadedMediaIdPattern = new RegExp(
  `(?:^|/)uploads/[^/]+/(${uuidPattern})(?:/|$)`,
  'i',
);
const noteStatuses: PostStatus[] = ['published', 'draft', 'archived'];

const copy = {
  zh: {
    platformTitle: '创作平台',
    platformDescription:
      '先选择创作画布。图文视频适合连续图片或视频，长文创作会打开专注的 Markdown 写作台。',
    workspaceHome: '首页',
    workspaceNotes: '笔记管理',
    workspaceAnalytics: '数据看板',
    dashboardTitle: '创作概览',
    dashboardDescription: '这里会汇总你自己的发布、草稿和归档情况。',
    statPublished: '已发布',
    statDrafts: '草稿',
    statArchived: '归档',
    statViews: '浏览',
    statLikes: '喜欢',
    statUpdated: '最近更新',
    dashboardEmpty: '登录后会显示你的创作统计。',
    notesTitle: '笔记管理',
    notesDescription: '按状态管理自己的帖子，归档用于替代硬删除。',
    tabPublished: '已发布',
    tabDrafts: '草稿',
    tabArchived: '归档',
    edit: '编辑',
    archive: '归档',
    restorePublish: '发布',
    permissions: '权限设置',
    noteUntitled: '未命名作品',
    noteNoExcerpt: '还没有简介。',
    emptyNotes: '这里暂时没有对应状态的帖子。',
    archiveSuccess: '帖子已归档。',
    publishSuccess: '帖子已发布，已回到发布列表。',
    editLoadFailed: '帖子无法载入。',
    editingLabel: '编辑随笔',
    uploadTitle: '上传图片或视频',
    uploadHint: '拖拽文件到此处，或点击选择',
    selectFiles: '选择文件',
    selectMoreFiles: '继续选择',
    unsupportedMedia: '请选择 JPG、PNG、GIF、WEBP、MP4 或 MOV 文件。',
    mediaQueued: '已加入上传队列。',
    uploadedCount: '已上传',
    coverRecommended: '已为你推荐封面（可手动更换）',
    previewCover: '预览封面',
    contentLabel: '感想',
    contentPlaceholder: '写一点感想...',
    updateSaved: '修改已保存。',
    editPending: '正在打开编辑页。',
    permissionPending: '权限设置等待契约补齐。',
    analyticsTitle: '数据看板',
    analyticsPlaceholderTitle: '数据统计稍后接入',
    analyticsPlaceholderDescription:
      '这里会展示阅读、收藏、互动趋势和内容表现，当前先保留占位。',
    mediaKicker: 'Media post',
    mediaTitle: '发布图文视频',
    mediaDescription:
      '上传多张图片或视频，预览前后顺序，再补充标题、标签、封面和正文说明。',
    textKicker: 'Long-form',
    textTitle: '长文创作',
    textDescription: '打开 Markdown 写作台，旁边保留封面、目录和 AI 创作历史。',
    backToPostType: '返回创作平台',
    saveDraft: '保存草稿',
    publish: '发布',
    draftSaved: '草稿已保存。',
    published: '已发布。',
    mediaUploaded: '媒体已上传。',
    coverSelected: '封面已选择。',
    signedOut: '已退出登录。',
    signOut: '退出登录',
    signInRequired: '登录后可以上传媒体、生成草稿或保存文章。',
    settings: '设置',
    profile: '个人资料',
    template: '模板',
    mode: '模式',
    night: '夜光',
    day: '白天',
    signIn: '登录',
    checking: '检查中',
    passwordRulesTitle: '密码规则',
    passwordInvalid: '密码不符合规则，请确认下面四项都满足。',
    passwordRules: [
      '至少 12 个字符',
      '至少 1 个大写字母',
      '至少 1 个数字',
      '至少 1 个特殊字符',
    ],
  },
  en: {
    platformTitle: 'Creation platform',
    platformDescription:
      'Choose the canvas first. Media posts are built around image or video sequencing. Long-form posts open a focused Markdown desk.',
    workspaceHome: 'Home',
    workspaceNotes: 'Notes',
    workspaceAnalytics: 'Analytics',
    dashboardTitle: 'Creator overview',
    dashboardDescription: 'A quick view of your published posts, drafts, and archive.',
    statPublished: 'Published',
    statDrafts: 'Drafts',
    statArchived: 'Archived',
    statViews: 'Views',
    statLikes: 'Likes',
    statUpdated: 'Recent',
    dashboardEmpty: 'Sign in to see your creator stats.',
    notesTitle: 'Note management',
    notesDescription: 'Manage your posts by status. Archive replaces hard delete.',
    tabPublished: 'Published',
    tabDrafts: 'Drafts',
    tabArchived: 'Archive',
    edit: 'Edit',
    archive: 'Archive',
    restorePublish: 'Publish',
    permissions: 'Permissions',
    noteUntitled: 'Untitled post',
    noteNoExcerpt: 'No excerpt yet.',
    emptyNotes: 'No posts in this state yet.',
    archiveSuccess: 'Post archived.',
    publishSuccess: 'Post published and moved back to the published tab.',
    editLoadFailed: 'Post could not be loaded.',
    editingLabel: 'Edit note',
    uploadTitle: 'Upload images or videos',
    uploadHint: 'Drop files here or click to choose',
    selectFiles: 'Select files',
    selectMoreFiles: 'Select more',
    unsupportedMedia: 'Choose JPG, PNG, GIF, WEBP, MP4, or MOV files.',
    mediaQueued: 'Added to upload queue.',
    uploadedCount: 'Uploaded',
    coverRecommended: 'Recommended cover selected. You can change it.',
    previewCover: 'Preview cover',
    contentLabel: 'Thought',
    contentPlaceholder: 'Write a note...',
    updateSaved: 'Changes saved.',
    editPending: 'Opening editor.',
    permissionPending: 'Permissions are waiting for the contract.',
    analyticsTitle: 'Analytics',
    analyticsPlaceholderTitle: 'Analytics coming next',
    analyticsPlaceholderDescription:
      'Reading, saves, engagement trends, and content performance will appear here. This is a placeholder for now.',
    mediaKicker: 'Media post',
    mediaTitle: 'Media post',
    mediaDescription:
      'Upload multiple images or videos, review them with previous and next controls, then publish with title, tags, cover, and notes.',
    textKicker: 'Long-form',
    textTitle: 'Long-form',
    textDescription:
      'Open a Markdown writing desk with document structure, cover, table of contents, and AI writing history ready beside the editor.',
    backToPostType: 'Back to post type',
    saveDraft: 'Save draft',
    publish: 'Publish',
    draftSaved: 'Draft saved.',
    published: 'Published.',
    mediaUploaded: 'Media uploaded.',
    coverSelected: 'Cover selected.',
    signedOut: 'Signed out.',
    signOut: 'Sign out',
    signInRequired: 'Sign in before uploading media, generating drafts, or saving posts.',
    settings: 'Settings',
    profile: 'Profile',
    template: 'Templates',
    mode: 'Mode',
    night: 'Night',
    day: 'Day',
    signIn: 'Sign in',
    checking: 'Checking',
    passwordRulesTitle: 'Password rules',
    passwordInvalid: 'Password does not meet the rules. Please satisfy all four items below.',
    passwordRules: [
      'At least 12 characters',
      'At least 1 uppercase letter',
      'At least 1 number',
      'At least 1 special character',
    ],
  },
};

type AuthMode = 'sign-in' | 'register';
const registrationPasswordValidators = [
  (password: string) => password.length >= 12,
  (password: string) => /[A-Z]/.test(password),
  (password: string) => /\d/.test(password),
  (password: string) => /[^A-Za-z0-9]/.test(password),
];

function getRegistrationPasswordRules(password: string, labels: string[]) {
  return labels.map((label, index) => ({
    label,
    valid: registrationPasswordValidators[index]?.(password) ?? false,
  }));
}

function isRegistrationPasswordValid(password: string) {
  return registrationPasswordValidators.every((validator) => validator(password));
}
type ComposeMode = 'choose' | 'media' | 'text';
type WorkspaceView = 'home' | 'notes' | 'analytics';
type LongformMediaSize = (typeof longformMediaSizes)[number];
type LongformToolbarAction =
  | 'h1'
  | 'h2'
  | 'bold'
  | 'italic'
  | 'link'
  | 'list'
  | 'quote'
  | 'code';
type LongformMediaSelection = {
  lineStart: number;
  lineEnd: number;
  urlStart: number;
  urlEnd: number;
  size?: LongformMediaSize;
};
type LongformPreviewBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; depth: number; title: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'code'; text: string }
  | { type: 'image'; alt: string; url: string; size?: LongformMediaSize }
  | { type: 'video'; label: string; url: string; size?: LongformMediaSize };
type UploadMediaOptions = {
  insertInLongform?: boolean;
  mediaSize?: LongformMediaSize;
  coverOnly?: boolean;
};
type UploadedMedia = {
  id: string;
  name: string;
  previewUrl: string;
  remoteUrl: string | null;
  fileType: string;
  media: MediaAsset | null;
  status: 'uploading' | 'ready' | 'failed';
  error?: string;
};

type PreparedMediaFile = {
  file: File;
  fileType: string;
};

type NewPostPageProps = {
  editSlug?: string;
};

type ExistingMediaSource = {
  id: string;
  title: string;
  content: string;
  cover_image: string | null;
  cover_media_id: string | null;
  cover_media_type: 'image' | 'video' | null;
  created_at: string;
};

type PersistedComposeMode = Exclude<ComposeMode, 'choose'>;

const postComposeModeStorageKey = 'glint_post_compose_modes';

function readPostComposeModeMap() {
  if (typeof window === 'undefined') return {};

  try {
    const parsed = JSON.parse(
      localStorage.getItem(postComposeModeStorageKey) ?? '{}',
    );
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    return Object.entries(parsed).reduce<Record<string, PersistedComposeMode>>(
      (modes, [key, value]) => {
        if (value === 'media' || value === 'text') {
          modes[key] = value;
        }
        return modes;
      },
      {},
    );
  } catch {
    return {};
  }
}

function getStoredPostComposeMode(...keys: Array<string | null | undefined>) {
  const modes = readPostComposeModeMap();
  for (const key of keys) {
    if (key && modes[key]) return modes[key];
  }
  return null;
}

function rememberPostComposeMode(
  keys: Array<string | null | undefined>,
  mode: PersistedComposeMode,
) {
  if (typeof window === 'undefined') return;

  const modes = readPostComposeModeMap();
  keys.forEach((key) => {
    if (key) modes[key] = mode;
  });
  localStorage.setItem(postComposeModeStorageKey, JSON.stringify(modes));
}

function mediaUrlKey(url: string | null | undefined) {
  return normalizeMediaUrl(url) ?? url ?? '';
}

function inferMediaIdFromUrl(url: string | null | undefined) {
  const normalized = mediaUrlKey(url);
  if (!normalized) return null;

  return (
    normalized.match(mediaVariantIdPattern)?.[1] ??
    normalized.match(uploadedMediaIdPattern)?.[1] ??
    null
  );
}

function isVideoUrl(url: string) {
  return /\.(mp4|mov|m4v|webm|avi|mkv|ogv|mpeg|mpg|3gp|3g2)(?:[?#].*)?$/i.test(url);
}

function hasMediaType(attributeText: string | undefined, type: 'video') {
  return new RegExp(`(?:^|\\s)type=${type}(?:\\s|$)`).test(attributeText ?? '');
}

function fileTypeFromMediaUrl(url: string, isImageMarkdown: boolean) {
  if (!isImageMarkdown || isVideoUrl(url)) return 'video/mp4';
  if (/\.png(?:[?#].*)?$/i.test(url)) return 'image/png';
  if (/\.gif(?:[?#].*)?$/i.test(url)) return 'image/gif';
  if (/\.webp(?:[?#].*)?$/i.test(url)) return 'image/webp';
  if (/\.avif(?:[?#].*)?$/i.test(url)) return 'image/avif';
  return 'image/jpeg';
}

function fileNameFromMediaUrl(url: string, label: string, fallback: string) {
  const cleanLabel = label.trim();
  if (cleanLabel) return cleanLabel;

  try {
    const pathname = new URL(url, 'http://local').pathname;
    const filename = decodeURIComponent(pathname.split('/').filter(Boolean).at(-1) ?? '');
    return filename || fallback;
  } catch {
    return url.split('/').filter(Boolean).at(-1) || fallback;
  }
}

function syntheticMediaAsset(
  mediaId: string | null,
  mediaType: MediaAsset['media_type'],
  url: string,
  createdAt: string,
): MediaAsset | null {
  if (!mediaId) return null;

  return {
    id: mediaId,
    media_type: mediaType,
    status: 'ready',
    original_url: url,
    variants: {},
    width: null,
    height: null,
    duration: null,
    created_at: createdAt,
  };
}

function buildExistingGalleryMedia(
  post: ExistingMediaSource,
  fallbackName: string,
): UploadedMedia[] {
  const items: UploadedMedia[] = [];
  const seen = new Set<string>();
  const persistedMode = getPersistedComposeMode(post.content ?? '');

  function addExistingMedia({
    id,
    name,
    url,
    fileType,
    mediaId,
  }: {
    id: string;
    name: string;
    url: string | null;
    fileType: string;
    mediaId: string | null;
  }) {
    if (!url) return;
    const normalizedUrl = mediaUrlKey(url);
    const mediaType: MediaAsset['media_type'] = fileType.startsWith('video/')
      ? 'video'
      : 'image';
    const dedupeKey = mediaId ? `media:${mediaId}` : `url:${normalizedUrl}`;
    if (seen.has(dedupeKey)) return;

    seen.add(dedupeKey);
    items.push({
      id,
      name,
      previewUrl: normalizedUrl,
      remoteUrl: normalizedUrl,
      fileType,
      media: syntheticMediaAsset(mediaId, mediaType, normalizedUrl, post.created_at),
      status: 'ready',
    });
  }

  if (post.cover_image && post.cover_media_type !== 'video') {
    const mediaId = post.cover_media_id ?? inferMediaIdFromUrl(post.cover_image);
    addExistingMedia({
      id: `existing-cover-${mediaId ?? post.id}`,
      name: post.title || fallbackName,
      url: post.cover_image,
      fileType: 'image/jpeg',
      mediaId,
    });
  }

  post.content.split('\n').forEach((line, index) => {
    const match = line.trim().match(mediaMarkdownPattern);
    if (!match) return;

    const isImageMarkdown = Boolean(match[1]);
    const label = match[2] ?? '';
    const url = match[3];
    const isVideoMarkdown =
      !isImageMarkdown &&
      (isVideoUrl(url) || hasMediaType(match[4], 'video') || persistedMode === 'media');
    if (!isImageMarkdown && !isVideoMarkdown) return;

    const fileType = fileTypeFromMediaUrl(url, isImageMarkdown);
    const mediaId = inferMediaIdFromUrl(url);

    addExistingMedia({
      id: `existing-content-${mediaId ?? index}`,
      name: fileNameFromMediaUrl(url, label, post.title || fallbackName),
      url,
      fileType,
      mediaId,
    });
  });

  return items;
}

function mediaUrlsForItem(item: UploadedMedia) {
  const urls = [
    item.remoteUrl,
    item.previewUrl,
    item.media?.original_url,
    ...Object.values(item.media?.variants ?? {}),
  ];

  return new Set(
    urls
      .map((url) => mediaUrlKey(url))
      .filter((url): url is string => Boolean(url)),
  );
}

function removeMediaMarkdownFromContent(content: string, item: UploadedMedia) {
  const urls = mediaUrlsForItem(item);
  const mediaId =
    item.media?.id ??
    inferMediaIdFromUrl(item.remoteUrl) ??
    inferMediaIdFromUrl(item.previewUrl);
  if (!urls.size) return content;

  return content
    .split('\n')
    .filter((line) => {
      const match = line.trim().match(mediaMarkdownPattern);
      if (!match) return true;
      if (mediaId && inferMediaIdFromUrl(match[3]) === mediaId) return false;
      return !urls.has(mediaUrlKey(match[3]));
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getPersistedComposeMode(content: string) {
  for (const line of content.split('\n')) {
    const match = line.match(composeModeMarkerPattern);
    if (match) return match[1].toLowerCase() as PersistedComposeMode;
  }

  return null;
}

function stripComposeModeMarker(content: string) {
  return content
    .split('\n')
    .filter((line) => !composeModeMarkerPattern.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function withComposeModeMarker(mode: PersistedComposeMode, body: string) {
  const trimmed = stripComposeModeMarker(body);
  return [`<!-- glint:compose-mode=${mode} -->`, trimmed]
    .filter(Boolean)
    .join('\n\n');
}

function inferPostComposeMode(post: ExistingMediaSource) {
  const persistedMode = getPersistedComposeMode(post.content ?? '');
  if (persistedMode) return persistedMode;

  const content = stripComposeModeMarker(post.content ?? '');
  const hasLongformMarkdown =
    /^#{1,6}\s+\S/m.test(content) ||
    /^>\s+\S/m.test(content) ||
    /```/.test(content);
  if (hasLongformMarkdown) return 'text';

  const hasContentMedia = content
    .split('\n')
    .some((line) => {
      const match = line.trim().match(mediaMarkdownPattern);
      return Boolean(
        match?.[1] ||
          (match?.[3] && (isVideoUrl(match[3]) || hasMediaType(match[4], 'video'))),
      );
    });

  return hasContentMedia ? 'media' : 'text';
}

function stripMediaMarkdownFromContent(
  content: string,
  modeHint?: PersistedComposeMode | null,
) {
  return stripComposeModeMarker(content)
    .split('\n')
    .filter((line) => {
      const match = line.trim().match(mediaMarkdownPattern);
      if (!match) return true;

      const isVideoMarkdown =
        isVideoUrl(match[3]) || hasMediaType(match[4], 'video') || modeHint === 'media';
      return !match[1] && !isVideoMarkdown;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getAutomaticCoverMediaId(items: UploadedMedia[]) {
  const readyItems = items.filter(
    (item) => item.status === 'ready' && Boolean(item.media?.id),
  );
  const imageCover = readyItems.find(
    (item) => item.media?.media_type === 'image' || item.fileType.startsWith('image/'),
  );
  const videoCover = readyItems.find(
    (item) => item.media?.media_type === 'video' || item.fileType.startsWith('video/'),
  );

  return imageCover?.media?.id ?? videoCover?.media?.id ?? null;
}

function composeModeFromSearch(search: string): ComposeMode {
  const mode = new URLSearchParams(search).get('mode');
  return mode === 'media' || mode === 'text' ? mode : 'choose';
}

export function NewPostPage({ editSlug }: NewPostPageProps = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language, setTheme, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const isEditing = Boolean(editSlug);
  const templateImage = getTemplateImage(template);
  const pageStyle = {
    backgroundColor: isNight ? '#0f0b17' : undefined,
    backgroundImage: isNight
      ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.98), rgba(18, 13, 27, 0.96))'
      : `linear-gradient(90deg, rgba(251, 249, 253, 0.7), rgba(255, 255, 255, 0.54)), url(${templateImage})`,
    backgroundPosition: 'center',
    backgroundSize: 'cover',
    fontFamily: language === 'zh' ? brandFont : undefined,
  };

  const [composeMode, setComposeMode] = useState<ComposeMode>('choose');
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('home');
  const [noteStatus, setNoteStatus] = useState<PostStatus>('published');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [galleryMedia, setGalleryMedia] = useState<UploadedMedia[]>([]);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [generationPrompt, setGenerationPrompt] = useState('');
  const [generationMode, setGenerationMode] = useState<GenerateContentMode>('outline');
  const [generationTone, setGenerationTone] =
    useState<GenerateContentTone>('neutral');
  const [generatedText, setGeneratedText] = useState('');
  const [longformMediaSize, setLongformMediaSize] =
    useState<LongformMediaSize>('medium');
  const [longformMediaSelection, setLongformMediaSelection] =
    useState<LongformMediaSelection | null>(null);
  const [longformPreviewOpen, setLongformPreviewOpen] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [authEmail, setAuthEmail] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasswordError, setAuthPasswordError] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loadedEditSlug, setLoadedEditSlug] = useState<string | null>(null);
  const editUploadInputRef = useRef<HTMLInputElement>(null);
  const longformContentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const lastMediaInputSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    setHasToken(Boolean(getStoredAccessToken()));
  }, []);

  useEffect(() => {
    const syncComposeMode = () => {
      setComposeMode(composeModeFromSearch(window.location.search));
    };

    syncComposeMode();
    window.addEventListener('popstate', syncComposeMode);

    return () => window.removeEventListener('popstate', syncComposeMode);
  }, []);

  const tagsQuery = useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
    refetchInterval: 10 * 1000,
    refetchOnWindowFocus: 'always',
    staleTime: 0,
  });

  const currentUserQuery = useQuery({
    queryKey: ['current-user', authVersion],
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
  });
  const isSignedIn = Boolean(currentUserQuery.data);
  const isCheckingAuth = hasToken && currentUserQuery.isLoading;
  const authPasswordRules = getRegistrationPasswordRules(
    authPassword,
    text.passwordRules,
  );

  useEffect(() => {
    if (currentUserQuery.isError) {
      clearAuthTokens();
      setHasToken(false);
      queryClient.removeQueries({ queryKey: ['current-user'] });
    }
  }, [currentUserQuery.isError, queryClient]);

  const historyQuery = useQuery({
    queryKey: ['generation-history'],
    queryFn: getGenerationHistory,
    enabled: isSignedIn,
  });

  const myPostsQuery = useQuery({
    queryKey: ['my-posts', authVersion],
    queryFn: () => getMyPosts(),
    enabled: isSignedIn,
  });

  const editPostQuery = useQuery({
    queryKey: ['post', editSlug],
    queryFn: () => getPost(editSlug ?? ''),
    enabled: isEditing && isSignedIn && Boolean(editSlug),
    retry: false,
  });

  const selectedTags = useMemo(
    () => (tagsQuery.data ?? []).filter((tag) => tagIds.includes(tag.id)),
    [tagIds, tagsQuery.data],
  );

  useEffect(() => {
    if (!tagsQuery.data) return;
    const liveTagIds = new Set(tagsQuery.data.map((tag) => tag.id));
    setTagIds((current) => {
      const next = current.filter((tagId) => liveTagIds.has(tagId));
      return next.length === current.length ? current : next;
    });
  }, [tagsQuery.data]);
  const managedPosts = myPostsQuery.data?.results ?? [];
  const noteCounts = useMemo(
    () =>
      noteStatuses.reduce(
        (counts, status) => ({
          ...counts,
          [status]: managedPosts.filter((post) => post.status === status).length,
        }),
        { published: 0, draft: 0, archived: 0 } as Record<PostStatus, number>,
      ),
    [managedPosts],
  );
  const visibleManagedPosts = useMemo(
    () => managedPosts.filter((post) => post.status === noteStatus),
    [managedPosts, noteStatus],
  );
  const totalViews = managedPosts.reduce((total, post) => total + post.view_count, 0);
  const totalLikes = managedPosts.reduce((total, post) => total + post.like_count, 0);
  const recentlyUpdatedPost = useMemo(
    () =>
      [...managedPosts].sort(
        (first, second) =>
          new Date(second.updated_at).getTime() - new Date(first.updated_at).getTime(),
      )[0],
    [managedPosts],
  );

  const activeMedia = galleryMedia[activeMediaIndex] ?? null;
  const coverMedia = useMemo(
    () => galleryMedia.find((item) => item.media?.id === coverMediaId) ?? null,
    [coverMediaId, galleryMedia],
  );
  const coverPreview =
    coverMedia?.remoteUrl ??
    coverMedia?.previewUrl ??
    null;
  const readyImageMedia = galleryMedia.filter(
    (item) =>
      item.status === 'ready' &&
      (item.media?.media_type === 'image' || item.fileType.startsWith('image/')),
  );
  const isUploadingMedia = galleryMedia.some((item) => item.status === 'uploading');
  const tableOfContents = useMemo(
    () =>
      content
        .split('\n')
        .map((line) => line.match(/^(#{1,3})\s+(.+)/))
        .filter(Boolean)
        .map((match) => ({
          depth: match?.[1].length ?? 1,
          title: match?.[2] ?? '',
        }))
        .slice(0, 7),
    [content],
  );

  useEffect(() => {
    setActiveMediaIndex((current) =>
      Math.min(current, Math.max(galleryMedia.length - 1, 0)),
    );
  }, [galleryMedia.length]);

  useEffect(() => {
    const post = editPostQuery.data;
    if (!editSlug || !post || loadedEditSlug === editSlug) return;

    setLoadedEditSlug(editSlug);
    const postComposeMode =
      getStoredPostComposeMode(editSlug, post.slug, post.id) ??
      inferPostComposeMode(post);
    rememberPostComposeMode([editSlug, post.slug, post.id], postComposeMode);
    setComposeMode(postComposeMode);
    setLongformPreviewOpen(false);
    setTitle(post.title ?? '');
    setExcerpt(post.excerpt ?? '');
    setContent(
      postComposeMode === 'media'
        ? stripMediaMarkdownFromContent(post.content ?? '', postComposeMode)
        : stripComposeModeMarker(post.content ?? ''),
    );
    const existingGalleryMedia = buildExistingGalleryMedia(post, text.noteUntitled);
    setTagIds(post.tags.map((tag) => tag.id));
    setCoverMediaId(
      post.cover_media_id ??
        (postComposeMode === 'media'
          ? getAutomaticCoverMediaId(existingGalleryMedia)
          : null),
    );
    setActiveMediaIndex(0);
    setSavedMessage(null);
    setGalleryMedia(existingGalleryMedia);
  }, [editPostQuery.data, editSlug, loadedEditSlug, text.noteUntitled]);

  const createMutation = useMutation({
    mutationFn: (status: 'draft' | 'published') => {
      const payload = {
        title: title.trim(),
        content: buildPostContent(),
        excerpt: excerpt.trim() || undefined,
        cover_media_id: coverMediaId,
        category_id: null,
        tag_ids: tagIds,
        status,
      };

      if (isEditing && editSlug) {
        return updatePost(editSlug, payload);
      }

      return createPost(payload);
    },
    onSuccess: (_post, status) => {
      const savedPost = _post as { id?: string; slug?: string };
      if (composeMode === 'media' || composeMode === 'text') {
        rememberPostComposeMode(
          [editSlug, savedPost.slug, savedPost.id],
          composeMode,
        );
      }
      setSavedMessage(
        isEditing
          ? status === 'published'
            ? text.published
            : text.updateSaved
          : status === 'published'
            ? text.published
            : text.draftSaved,
      );
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['my-posts'] });
      if (editSlug) {
        queryClient.invalidateQueries({ queryKey: ['post', editSlug] });
      }
      if (status === 'published') {
        window.setTimeout(() => router.push('/'), 650);
        return;
      }
      if (!isEditing) {
        returnToPlatform();
      }
    },
  });

  const generationMutation = useMutation({
    mutationFn: () =>
      generateContent({
        prompt: generationPrompt,
        mode: generationMode,
        tone: generationTone,
        language: 'zh',
        source_content: content || undefined,
      }),
    onSuccess: (result) => {
      setGeneratedText(result.generated_text);
      queryClient.invalidateQueries({ queryKey: ['generation-history'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteGeneration,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['generation-history'] });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: archivePost,
    onSuccess: () => {
      setSavedMessage(text.archiveSuccess);
      queryClient.invalidateQueries({ queryKey: ['my-posts'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const publishMutation = useMutation({
    mutationFn: publishPost,
    onSuccess: () => {
      setSavedMessage(text.publishSuccess);
      setNoteStatus('published');
      queryClient.invalidateQueries({ queryKey: ['my-posts'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const authMutation = useMutation({
    mutationFn: () => {
      const email = authEmail.trim();
      if (authMode === 'sign-in') {
        return loginUser({ email, password: authPassword });
      }
      return registerUser({
        email,
        username: authUsername.trim(),
        password: authPassword,
      });
    },
    onSuccess: () => {
      setHasToken(true);
      setAuthPassword('');
      setSavedMessage(authMode === 'sign-in' ? 'Signed in.' : 'Account created.');
      setAuthVersion((version) => version + 1);
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      queryClient.invalidateQueries({ queryKey: ['generation-history'] });
      queryClient.invalidateQueries({ queryKey: ['my-posts'] });
    },
  });

  function toggleTag(id: number) {
    setTagIds((current) =>
      current.includes(id) ? current.filter((tagId) => tagId !== id) : [...current, id],
    );
  }

  function openComposeMode(mode: Exclude<ComposeMode, 'choose'>) {
    setSavedMessage(null);
    setLongformPreviewOpen(false);
    window.history.pushState({ composeMode: mode }, '', `/posts/new?mode=${mode}`);
    setComposeMode(mode);
  }

  function returnToPlatform() {
    setLongformPreviewOpen(false);
    window.history.replaceState({ composeMode: 'choose' }, '', '/posts/new');
    setComposeMode('choose');
  }

  function markdownAltText(filename: string) {
    return (
      filename
        .replace(/\.[^.]+$/, '')
        .replace(/[[\]]/g, '')
        .trim() || 'uploaded media'
    );
  }

  function isVideoMedia(item: UploadedMedia) {
    return (
      item.fileType.startsWith('video/') ||
      item.media?.media_type === 'video' ||
      /\.(mp4|mov|m4v|webm|avi|mkv|ogv|mpeg|mpg|3gp|3g2)$/i.test(item.name)
    );
  }

  function getSupportedMediaKind(file: File) {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
    if (/\.(jpe?g|png|gif|webp|avif|heic|heif)$/i.test(file.name)) return 'image';
    if (/\.(mp4|mov|m4v|webm|avi|mkv|ogv|mpeg|mpg|3gp|3g2)$/i.test(file.name)) {
      return 'video';
    }
    return null;
  }

  function mediaMimeFromName(file: File) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.gif')) return 'image/gif';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.avif')) return 'image/avif';
    if (name.endsWith('.heic')) return 'image/heic';
    if (name.endsWith('.heif')) return 'image/heif';
    if (name.endsWith('.mov')) return 'video/quicktime';
    if (name.endsWith('.webm')) return 'video/webm';
    if (name.endsWith('.mp4') || name.endsWith('.m4v')) return 'video/mp4';
    if (name.endsWith('.avi')) return 'video/x-msvideo';
    if (name.endsWith('.mkv')) return 'video/x-matroska';
    if (name.endsWith('.ogv')) return 'video/ogg';
    if (name.endsWith('.mpeg') || name.endsWith('.mpg')) return 'video/mpeg';
    if (name.endsWith('.3gp') || name.endsWith('.3g2')) return 'video/3gpp';
    if (/\.(jpe?g)$/i.test(name)) return 'image/jpeg';
    return null;
  }

  async function detectMediaMime(file: File) {
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      return file.type;
    }

    const mimeFromName = mediaMimeFromName(file);
    if (mimeFromName) return mimeFromName;

    const header = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    const ascii = String.fromCharCode(...header);

    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
      return 'image/jpeg';
    }
    if (
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47
    ) {
      return 'image/png';
    }
    if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) {
      return 'image/gif';
    }
    if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') {
      return 'image/webp';
    }
    if (ascii.slice(4, 8) === 'ftyp') {
      const brand = ascii.slice(8, 16).toLowerCase();
      if (brand.includes('heic') || brand.includes('heif') || brand.includes('mif1')) {
        return 'image/heic';
      }
      return brand.includes('qt') ? 'video/quicktime' : 'video/mp4';
    }

    return null;
  }

  async function prepareMediaFile(file: File): Promise<PreparedMediaFile | null> {
    const mime = await detectMediaMime(file);
    if (!mime || (!mime.startsWith('image/') && !mime.startsWith('video/'))) {
      return null;
    }

    return {
      file: file.type ? file : new File([file], file.name, {
        type: mime,
        lastModified: file.lastModified,
      }),
      fileType: mime,
    };
  }

  function handleMediaInputChange(
    event: ChangeEvent<HTMLInputElement> | FormEvent<HTMLInputElement>,
    options: UploadMediaOptions = {},
  ) {
    const input = event.currentTarget;
    const selectedFiles = Array.from(input.files ?? []);
    const signature = selectedFiles
      .map((file) => `${file.name}:${file.size}:${file.lastModified}`)
      .join('|');

    input.value = '';
    if (!selectedFiles.length) return;
    if (signature && lastMediaInputSignatureRef.current === signature) return;

    lastMediaInputSignatureRef.current = signature;
    void uploadGalleryMedia(selectedFiles, options).finally(() => {
      if (lastMediaInputSignatureRef.current === signature) {
        lastMediaInputSignatureRef.current = null;
      }
    });
  }

  function mediaSizePattern(size: LongformMediaSize | undefined) {
    return mediaAttributePattern({ size });
  }

  function mediaAttributePattern({
    size,
    type,
  }: {
    size?: LongformMediaSize;
    type?: 'video';
  }) {
    const attributes = [
      size ? `size=${size}` : null,
      type ? `type=${type}` : null,
    ].filter(Boolean);
    return attributes.length ? `{${attributes.join(' ')}}` : '';
  }

  function parseLongformMediaSize(attributeText: string | undefined) {
    const size = attributeText?.match(
      /(?:^|\s)size=(small|medium|large|original)(?:\s|$)/,
    )?.[1];
    return size as LongformMediaSize | undefined;
  }

  function markdownForMedia(item: UploadedMedia, size?: LongformMediaSize) {
    if (!item.remoteUrl) return '';
    const label = markdownAltText(item.name);

    if (isVideoMedia(item)) {
      return `[${label}](${item.remoteUrl})${mediaAttributePattern({
        size,
        type: 'video',
      })}`;
    }

    return `![${label}](${item.remoteUrl})${mediaSizePattern(size)}`;
  }

  function insertLongformContentAtCursor(markdown: string) {
    if (!markdown) return;

    const textarea = longformContentTextareaRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? start;

    setContent((current) => {
      const before = current.slice(0, start);
      const after = current.slice(end);
      const leadingBreak = before
        ? before.endsWith('\n\n')
          ? ''
          : before.endsWith('\n')
            ? '\n'
            : '\n\n'
        : '';
      const trailingBreak = after
        ? after.startsWith('\n\n')
          ? ''
          : after.startsWith('\n')
            ? '\n'
            : '\n\n'
        : '';
      const next = `${before}${leadingBreak}${markdown}${trailingBreak}${after}`;
      const cursorPosition = before.length + leadingBreak.length + markdown.length;

      requestAnimationFrame(() => {
        textarea?.focus();
        textarea?.setSelectionRange(cursorPosition, cursorPosition);
      });

      return next;
    });
  }

  function insertMediaMarkdown(
    item: UploadedMedia,
    options: {
      atCursor?: boolean;
      size?: LongformMediaSize;
    } = {},
  ) {
    const markdown = markdownForMedia(item, options.size);
    if (!markdown) return;

    if (options.atCursor) {
      insertLongformContentAtCursor(markdown);
      return;
    }

    setContent((current) => (current ? `${current}\n\n${markdown}` : markdown));
  }

  function getLongformMediaSelection(
    value: string,
    selectionStart: number,
    selectionEnd: number,
  ): LongformMediaSelection | null {
    const start = Math.min(selectionStart, selectionEnd);
    const end = Math.max(selectionStart, selectionEnd);
    const lineStart = start > 0 ? value.lastIndexOf('\n', start - 1) + 1 : 0;
    const nextBreak = value.indexOf('\n', start);
    const lineEnd = nextBreak === -1 ? value.length : nextBreak;
    const rawLine = value.slice(lineStart, lineEnd);
    const leadingWhitespace = rawLine.match(/^\s*/)?.[0].length ?? 0;
    const line = rawLine.trim();
    const match = line.match(mediaMarkdownPattern);

    if (!match) return null;

    const url = match[3];
    const urlInLine = line.indexOf(url);
    if (urlInLine < 0) return null;

    const urlStart = lineStart + leadingWhitespace + urlInLine;
    const urlEnd = urlStart + url.length;
    const hasSelection = end > start;
    const selectionTouchesUrl = hasSelection
      ? start < urlEnd && end > urlStart
      : start >= urlStart && start <= urlEnd;

    if (!selectionTouchesUrl) return null;

    return {
      lineStart,
      lineEnd,
      urlStart,
      urlEnd,
      size: parseLongformMediaSize(match[4]),
    };
  }

  function syncLongformMediaSelection(
    textarea: HTMLTextAreaElement | null = longformContentTextareaRef.current,
    value = content,
  ) {
    if (!textarea) {
      setLongformMediaSelection(null);
      return;
    }

    setLongformMediaSelection(
      getLongformMediaSelection(
        value,
        textarea.selectionStart,
        textarea.selectionEnd,
      ),
    );
  }

  function replaceLongformSelection(
    buildReplacement: (
      selectedText: string,
    ) => {
      text: string;
      selectOffsetStart?: number;
      selectOffsetEnd?: number;
    },
  ) {
    const textarea = longformContentTextareaRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? start;

    setContent((current) => {
      const safeStart = Math.min(start, current.length);
      const safeEnd = Math.min(Math.max(end, safeStart), current.length);
      const selectedText = current.slice(safeStart, safeEnd);
      const replacement = buildReplacement(selectedText);
      const next = `${current.slice(0, safeStart)}${replacement.text}${current.slice(safeEnd)}`;
      const selectionStart =
        safeStart + (replacement.selectOffsetStart ?? replacement.text.length);
      const selectionEnd =
        safeStart + (replacement.selectOffsetEnd ?? replacement.text.length);

      requestAnimationFrame(() => {
        textarea?.focus();
        textarea?.setSelectionRange(selectionStart, selectionEnd);
        syncLongformMediaSelection(textarea, next);
      });

      return next;
    });
  }

  function replaceLongformSelectedLines(
    transformLine: (line: string, isOnlyLine: boolean) => string,
  ) {
    const textarea = longformContentTextareaRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? start;

    setContent((current) => {
      const safeStart = Math.min(start, current.length);
      const safeEnd = Math.min(Math.max(end, safeStart), current.length);
      const lineStart =
        safeStart > 0 ? current.lastIndexOf('\n', safeStart - 1) + 1 : 0;
      const nextBreak = current.indexOf('\n', safeEnd);
      const lineEnd = nextBreak === -1 ? current.length : nextBreak;
      const selectedBlock = current.slice(lineStart, lineEnd);
      const lines = selectedBlock ? selectedBlock.split('\n') : [''];
      const replacement = lines
        .map((line) => transformLine(line, lines.length === 1))
        .join('\n');
      const next = `${current.slice(0, lineStart)}${replacement}${current.slice(lineEnd)}`;

      requestAnimationFrame(() => {
        textarea?.focus();
        textarea?.setSelectionRange(lineStart, lineStart + replacement.length);
        syncLongformMediaSelection(textarea, next);
      });

      return next;
    });
  }

  function wrapLongformSelection(
    before: string,
    after: string,
    placeholder: string,
  ) {
    replaceLongformSelection((selectedText) => {
      if (
        selectedText &&
        selectedText.startsWith(before) &&
        selectedText.endsWith(after)
      ) {
        const text = selectedText.slice(
          before.length,
          selectedText.length - after.length,
        );
        return { text };
      }

      const body = selectedText || placeholder;
      return {
        text: `${before}${body}${after}`,
        selectOffsetStart: before.length,
        selectOffsetEnd: before.length + body.length,
      };
    });
  }

  function applyLongformToolbarAction(action: LongformToolbarAction) {
    if (action === 'h1' || action === 'h2') {
      const marker = action === 'h1' ? '# ' : '## ';
      replaceLongformSelectedLines((line, isOnlyLine) => {
        const body = line.replace(/^\s*#{1,6}\s+/, '').trimStart();
        return `${marker}${body || (isOnlyLine ? '标题' : '')}`;
      });
      return;
    }

    if (action === 'list') {
      replaceLongformSelectedLines((line, isOnlyLine) => {
        const body = line.replace(/^\s*[-*]\s+/, '').trimStart();
        return `- ${body || (isOnlyLine ? '列表项' : '')}`;
      });
      return;
    }

    if (action === 'quote') {
      replaceLongformSelectedLines((line, isOnlyLine) => {
        const body = line.replace(/^\s*>\s?/, '').trimStart();
        return `> ${body || (isOnlyLine ? '引用内容' : '')}`;
      });
      return;
    }

    if (action === 'bold') {
      wrapLongformSelection('**', '**', '加粗文字');
      return;
    }

    if (action === 'italic') {
      wrapLongformSelection('*', '*', '斜体文字');
      return;
    }

    if (action === 'link') {
      replaceLongformSelection((selectedText) => {
        const selected = selectedText.trim();
        const isUrl = /^https?:\/\//i.test(selected);
        const label = isUrl ? '链接文字' : selected || '链接文字';
        const url = isUrl ? selected : 'https://';
        return {
          text: `[${label}](${url})`,
          selectOffsetStart: 1,
          selectOffsetEnd: 1 + label.length,
        };
      });
      return;
    }

    if (action === 'code') {
      replaceLongformSelection((selectedText) => {
        if (selectedText.includes('\n')) {
          return {
            text: `\`\`\`\n${selectedText || 'code'}\n\`\`\``,
            selectOffsetStart: 4,
            selectOffsetEnd: 4 + (selectedText || 'code').length,
          };
        }

        const body = selectedText || 'code';
        return {
          text: `\`${body}\``,
          selectOffsetStart: 1,
          selectOffsetEnd: 1 + body.length,
        };
      });
    }
  }

  function applyLongformMediaSize(size: LongformMediaSize) {
    const selection = longformMediaSelection;
    if (!selection) return;

    setLongformMediaSize(size);
    setContent((current) => {
      const rawLine = current.slice(selection.lineStart, selection.lineEnd);
      const leadingWhitespace = rawLine.match(/^\s*/)?.[0] ?? '';
      const line = rawLine.trim();
      const match = line.match(mediaMarkdownPattern);
      if (!match) return current;

      const prefix = match[1] ?? '';
      const mediaType =
        !prefix && (isVideoUrl(match[3]) || hasMediaType(match[4], 'video'))
          ? 'video'
          : undefined;
      const nextLine = `${leadingWhitespace}${prefix}[${match[2]}](${match[3]})${mediaAttributePattern({ size, type: mediaType })}`;
      const next = `${current.slice(0, selection.lineStart)}${nextLine}${current.slice(selection.lineEnd)}`;

      requestAnimationFrame(() => {
        const textarea = longformContentTextareaRef.current;
        textarea?.focus();
        textarea?.setSelectionRange(selection.urlStart, selection.urlEnd);
        syncLongformMediaSelection(textarea, next);
      });

      return next;
    });
  }

  function handleLongformContentChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const nextContent = event.currentTarget.value;
    setContent(nextContent);
    setLongformMediaSelection(
      getLongformMediaSelection(
        nextContent,
        event.currentTarget.selectionStart,
        event.currentTarget.selectionEnd,
      ),
    );
  }

  function parseLongformPreviewBlocks(value: string): LongformPreviewBlock[] {
    const blocks: LongformPreviewBlock[] = [];
    const paragraphBuffer: string[] = [];
    let codeBuffer: string[] | null = null;

    function flushParagraph() {
      const textValue = paragraphBuffer.join('\n').trim();
      if (textValue) blocks.push({ type: 'paragraph', text: textValue });
      paragraphBuffer.length = 0;
    }

    function pushListItem(item: string) {
      const previous = blocks.at(-1);
      if (previous?.type === 'list') {
        previous.items.push(item);
        return;
      }
      blocks.push({ type: 'list', items: [item] });
    }

    for (const rawLine of stripComposeModeMarker(value).split('\n')) {
      const line = rawLine.trim();

      if (line.startsWith('```')) {
        if (codeBuffer) {
          blocks.push({ type: 'code', text: codeBuffer.join('\n') });
          codeBuffer = null;
        } else {
          flushParagraph();
          codeBuffer = [];
        }
        continue;
      }

      if (codeBuffer) {
        codeBuffer.push(rawLine);
        continue;
      }

      if (!line) {
        flushParagraph();
        continue;
      }

      const mediaMatch = line.match(mediaMarkdownPattern);
      if (mediaMatch) {
        const isImage = Boolean(mediaMatch[1]);
        const label = mediaMatch[2] || 'media';
        const url = mediaMatch[3];
        const size = parseLongformMediaSize(mediaMatch[4]);
        const isVideo = isVideoUrl(url) || hasMediaType(mediaMatch[4], 'video');

        if (isImage) {
          flushParagraph();
          blocks.push({ type: 'image', alt: label, url, size });
          continue;
        }

        if (isVideo) {
          flushParagraph();
          blocks.push({ type: 'video', label, url, size });
          continue;
        }
      }

      const headingMatch = line.match(/^(#{1,3})\s+(.+)/);
      if (headingMatch) {
        flushParagraph();
        blocks.push({
          type: 'heading',
          depth: headingMatch[1].length,
          title: headingMatch[2].trim(),
        });
        continue;
      }

      const quoteMatch = line.match(/^>\s?(.+)/);
      if (quoteMatch) {
        flushParagraph();
        blocks.push({ type: 'quote', text: quoteMatch[1].trim() });
        continue;
      }

      const listMatch = line.match(/^[-*]\s+(.+)/);
      if (listMatch) {
        flushParagraph();
        pushListItem(listMatch[1].trim());
        continue;
      }

      paragraphBuffer.push(rawLine);
    }

    if (codeBuffer) blocks.push({ type: 'code', text: codeBuffer.join('\n') });
    flushParagraph();

    return blocks;
  }

  function longformPreviewMediaWidthClass(size: LongformMediaSize | undefined) {
    if (size === 'small') return 'max-w-[420px]';
    if (size === 'medium') return 'max-w-[620px]';
    if (size === 'original') return 'max-w-none';
    return 'max-w-full';
  }

  function buildPostContentFrom(
    contentValue: string,
    mediaItems: UploadedMedia[],
    mode: ComposeMode = composeMode,
  ) {
    if (mode === 'choose') {
      return stripComposeModeMarker(contentValue);
    }

    const contentWithoutMode = stripComposeModeMarker(contentValue);
    const trimmed =
      mode === 'media'
        ? stripMediaMarkdownFromContent(contentWithoutMode)
        : contentWithoutMode.trim();

    if (mode === 'text') {
      return withComposeModeMarker('text', trimmed);
    }

    const mediaBlocks = mediaItems
      .filter(
        (item) =>
          item.status === 'ready' &&
          item.remoteUrl &&
          !trimmed.includes(item.remoteUrl),
      )
      .map((item) => markdownForMedia(item))
      .filter(Boolean);

    return withComposeModeMarker(
      'media',
      [trimmed, ...mediaBlocks].filter(Boolean).join('\n\n'),
    );
  }

  function buildPostContent() {
    return buildPostContentFrom(content, galleryMedia);
  }

  function hasRequiredPostFields() {
    return (
      composeMode !== 'choose' &&
      title.trim().length > 0 &&
      stripComposeModeMarker(buildPostContent()).length > 0
    );
  }

  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavedMessage(null);
    resetAuthFeedback();
    if (authMode === 'register' && !isRegistrationPasswordValid(authPassword)) {
      setAuthPasswordError(true);
      return;
    }
    authMutation.mutate();
  }

  function resetAuthFeedback() {
    if (authMutation.isError || authMutation.isSuccess) {
      authMutation.reset();
    }
    setAuthPasswordError(false);
  }

  function changeAuthMode(mode: AuthMode) {
    resetAuthFeedback();
    setSavedMessage(null);
    setAuthMode(mode);
  }

  function signOut() {
    clearAuthTokens();
    setHasToken(false);
    setSettingsOpen(false);
    setAuthVersion((version) => version + 1);
    setSavedMessage(text.signedOut);
    queryClient.removeQueries({ queryKey: ['current-user'] });
    queryClient.removeQueries({ queryKey: ['generation-history'] });
    queryClient.removeQueries({ queryKey: ['my-posts'] });
  }

  function toggleMode() {
    setTheme(isNight ? 'day' : 'night');
  }

  function handleSubmit(status: 'draft' | 'published') {
    setSavedMessage(null);
    createMutation.reset();
    if (!isSignedIn) {
      setAuthMode('register');
      setSavedMessage(text.signInRequired);
      return;
    }
    if (isUploadingMedia) return;
    if (!hasRequiredPostFields()) return;
    createMutation.mutate(status);
  }

  function updateGalleryMedia(id: string, patch: Partial<UploadedMedia>) {
    setGalleryMedia((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function removeGalleryMedia(id: string) {
    const item = galleryMedia.find((media) => media.id === id);
    if (!item) return;

    const nextContent = removeMediaMarkdownFromContent(content, item);
    const nextGalleryMedia = galleryMedia.filter((media) => media.id !== id);
    const mediaId =
      item.media?.id ??
      inferMediaIdFromUrl(item.remoteUrl) ??
      inferMediaIdFromUrl(item.previewUrl);
    const shouldReplaceCover = mediaId === coverMediaId || !coverMediaId;
    const nextCoverMediaId = shouldReplaceCover
      ? getAutomaticCoverMediaId(nextGalleryMedia)
      : coverMediaId;
    const nextPersistedContent = buildPostContentFrom(
      nextContent,
      nextGalleryMedia,
      'media',
    );

    if (item.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.previewUrl);
    }

    setGalleryMedia(nextGalleryMedia);
    setContent(nextContent);
    setCoverMediaId(nextCoverMediaId);

    const persistRemoval = async () => {
      if (!editSlug) return Promise.resolve();
      await updatePost(editSlug, {
        content: nextPersistedContent,
        cover_media_id: nextCoverMediaId,
      });
    };

    void (async () => {
      let deleteError: unknown = null;

      if (mediaId) {
        try {
          await deleteMedia(mediaId);
        } catch (error) {
          deleteError = error;
        }
      }

      await persistRemoval();
      return deleteError;
    })()
      .then((deleteError) => {
        queryClient.invalidateQueries({ queryKey: ['my-posts'] });
        if (editSlug) {
          queryClient.invalidateQueries({ queryKey: ['post', editSlug] });
        }

        if (deleteError) {
          setSavedMessage(
            getApiErrorMessage(
              deleteError,
              language === 'zh'
                ? '图片已从文章移除，但存储文件删除失败。'
                : 'Media was removed from the post, but the storage delete failed.',
            ),
          );
          return;
        }

        setSavedMessage(
          mediaId
            ? language === 'zh'
              ? '图片已删除。'
              : 'Media deleted.'
            : language === 'zh'
              ? '图片已从文章中移除。'
              : 'Media removed from the post.',
        );
      })
      .catch((error) => {
        setSavedMessage(
          getApiErrorMessage(
            error,
            language === 'zh'
              ? '图片移除失败。'
              : 'Media could not be removed from the post.',
          ),
        );
      });
  }

  async function uploadGalleryMedia(
    files: FileList | File[] | null,
    options: UploadMediaOptions = {},
  ) {
    if (!files?.length) return;
    if (!isSignedIn) {
      setAuthMode('register');
      setSavedMessage(text.signInRequired);
      return;
    }

    const selectedFiles = Array.from(files);
    const preparedFiles = (
      await Promise.all(selectedFiles.map((file) => prepareMediaFile(file)))
    )
      .filter((item): item is PreparedMediaFile => Boolean(item))
      .filter((item) => !options.coverOnly || item.fileType.startsWith('image/'));

    if (!preparedFiles.length) {
      setSavedMessage(text.unsupportedMedia);
      return;
    }

    const startIndex = galleryMedia.length;
    const queuedItems = preparedFiles.map(({ file, fileType }, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      file,
      previewUrl: URL.createObjectURL(file),
      fileType,
    }));

    setGalleryMedia((items) => [
      ...items,
      ...queuedItems.map(({ id, file, previewUrl, fileType }) => ({
        id,
        name: file.name,
        previewUrl,
        remoteUrl: null,
        fileType,
        media: null,
        status: 'uploading' as const,
      })),
    ]);
    setActiveMediaIndex(startIndex);
    setSavedMessage(text.mediaQueued);

    const uploadOne = async (item: (typeof queuedItems)[number]) => {
      try {
        const media = await uploadMediaFile(item.file);
        const remoteUrl = getBestMediaUrl(media);
        const readyItem: UploadedMedia = {
          id: item.id,
          name: item.file.name,
          previewUrl: item.previewUrl,
          remoteUrl,
          fileType: item.fileType,
          media,
          status: 'ready',
        };
        updateGalleryMedia(item.id, {
          media,
          remoteUrl,
          status: 'ready',
        });
        if (
          (media.media_type === 'image' || media.media_type === 'video') &&
          (options.coverOnly || (!options.insertInLongform && composeMode === 'media'))
        ) {
          setCoverMediaId((current) => current ?? media.id);
        }
        if (options.coverOnly && media.media_type === 'image') {
          setCoverMediaId(media.id);
        }
        if (options.insertInLongform) {
          insertMediaMarkdown(readyItem, {
            atCursor: true,
            size: options.mediaSize ?? longformMediaSize,
          });
        }
        setSavedMessage(options.coverOnly ? text.coverSelected : text.mediaUploaded);
      } catch (error) {
        const message = getApiErrorMessage(error, 'The media upload failed.');
        updateGalleryMedia(item.id, {
          status: 'failed',
          error: message,
        });
        setSavedMessage(message);
      }
    };

    if (options.insertInLongform) {
      for (const item of queuedItems) {
        await uploadOne(item);
      }
      return;
    }

    await Promise.all(queuedItems.map((item) => uploadOne(item)));
  }

  function showPreviousMedia() {
    if (galleryMedia.length <= 1) return;
    setActiveMediaIndex((index) =>
      index === 0 ? galleryMedia.length - 1 : index - 1,
    );
  }

  function showNextMedia() {
    if (galleryMedia.length <= 1) return;
    setActiveMediaIndex((index) =>
      index === galleryMedia.length - 1 ? 0 : index + 1,
    );
  }

  function insertGeneratedText(text = generatedText) {
    if (!text.trim()) return;

    if (generationMode === 'title') {
      setTitle(text.trim().slice(0, 120));
      return;
    }

    if (generationMode === 'excerpt') {
      setExcerpt(text.trim());
      return;
    }

    setContent((current) => (current ? `${current}\n\n${text}` : text));
  }

  function renderMediaThumb(item: UploadedMedia, index: number) {
    const isVideo = isVideoMedia(item);
    const isCover = item.media?.id === coverMediaId;

    return (
      <article
        key={item.id}
        className={cn(
          'group overflow-hidden rounded-[8px] border bg-white/78 shadow-sm transition',
          activeMediaIndex === index
            ? 'border-[#9f7ed2] ring-2 ring-[#decff4]'
            : 'border-[#e5ddec] hover:border-[#c6b8de]',
        )}
      >
        <button
          type="button"
          onClick={() => setActiveMediaIndex(index)}
          className="relative block h-32 w-full bg-[#f1edf6]"
        >
          {isVideo ? (
            <video src={item.previewUrl} className="h-full w-full object-cover" muted />
          ) : (
            <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
          )}
          {isVideo ? (
            <span className="absolute inset-0 flex items-center justify-center bg-black/10 text-white">
              <Play className="h-8 w-8 fill-white" aria-hidden="true" />
            </span>
          ) : null}
          {item.status === 'uploading' ? (
            <span className="absolute inset-0 flex items-center justify-center bg-white/68 text-[#7352bb]">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </span>
          ) : null}
          <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/82 text-[#7b7187]">
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
        <div className="flex items-center gap-2 p-2">
          <button
            type="button"
            onClick={() => {
              if (!item.media || item.media.media_type !== 'image') return;
              setCoverMediaId(item.media.id);
              setSavedMessage(text.coverSelected);
            }}
            disabled={!item.media || item.media.media_type !== 'image'}
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition disabled:cursor-not-allowed disabled:opacity-35',
              isCover
                ? 'border-[#d2b25b] bg-[#fff7d7] text-[#a27617]'
                : 'border-[#dfd5ea] bg-white text-[#7c7288] hover:border-[#c6b8de]',
            )}
            aria-label="Set cover"
          >
            <Star className={cn('h-4 w-4', isCover ? 'fill-current' : '')} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[#514b5a]">{item.name}</p>
            <p className="text-[11px] text-[#9a93a3]">
              {item.status === 'ready'
                ? isVideo
                  ? 'video ready'
                  : 'image ready'
                : item.status}
            </p>
          </div>
          <button
            type="button"
            onClick={() => removeGalleryMedia(item.id)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8a8493] transition hover:bg-[#fff0f3] hover:text-[#a45568]"
            aria-label="Remove media"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {item.status === 'failed' ? (
          <p className="px-2 pb-2 text-xs leading-5 text-[#a45568]">{item.error}</p>
        ) : null}
      </article>
    );
  }

  function renderSaveButtons(
    compact = false,
    options: { previewInsteadOfDraft?: boolean } = {},
  ) {
    const showPreviewButton = Boolean(options.previewInsteadOfDraft);
    const previewDisabled =
      !title.trim() ||
      stripComposeModeMarker(buildPostContent()).length === 0 ||
      isUploadingMedia;
    const draftDisabled =
      (isSignedIn && !hasRequiredPostFields()) ||
      createMutation.isPending ||
      isUploadingMedia;

    return (
      <div className={cn('flex items-center gap-3', compact ? 'justify-end' : '')}>
        <button
          type="button"
          onClick={() =>
            showPreviewButton ? setLongformPreviewOpen(true) : handleSubmit('draft')
          }
          disabled={showPreviewButton ? previewDisabled : draftDisabled}
          className="inline-flex h-11 items-center rounded-full border border-[#d7cbe7] bg-white/76 px-5 text-sm font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {showPreviewButton ? (
            <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
          ) : (
            <Save className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {showPreviewButton ? 'Preview' : text.saveDraft}
        </button>
        <button
          type="button"
          onClick={() => handleSubmit('published')}
          disabled={
            (isSignedIn && !hasRequiredPostFields()) ||
            createMutation.isPending ||
            isUploadingMedia
          }
          className="inline-flex h-11 items-center rounded-full bg-[#7d5cc6] px-6 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {createMutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {text.publish}
        </button>
      </div>
    );
  }

  function renderStatusMessages() {
    return (
      <>
        {createMutation.isError ? (
          <div className="mb-5">
            <ErrorState
              title="Post could not be saved"
              message={getApiErrorMessage(createMutation.error)}
            />
          </div>
        ) : null}

        {savedMessage ? (
          <div className="mb-5 rounded-[8px] border border-[#dcebdc] bg-[#f7fff8] px-4 py-3 text-sm text-[#4f7a58]">
            {savedMessage}
          </div>
        ) : null}

        {!isSignedIn ? (
          <div className="mb-5 rounded-[8px] border border-[#ead8c1] bg-[#fffaf4] px-4 py-3 text-sm text-[#82623c]">
            {text.signInRequired}
          </div>
        ) : null}
      </>
    );
  }

  function renderMetadataControls() {
    return (
      <div className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-[#514164]">Title</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value.slice(0, 90))}
            className="h-12 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-4 text-sm font-medium text-[#2f2938] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
            placeholder="Give this post a title"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-[#514164]">Excerpt</span>
          <textarea
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            rows={3}
            className="w-full resize-none rounded-[8px] border border-[#ddd4e7] bg-white/76 p-3 text-sm leading-6 text-[#403849] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
            placeholder="A short preview for the feed"
          />
        </label>

        {renderEditTagPicker()}
      </div>
    );
  }

  function renderEditTagPicker() {
    const availableTags = (tagsQuery.data ?? []).filter(
      (tag) => !tagIds.includes(tag.id),
    );

    return (
      <div>
        <span className="mb-2 block text-sm font-medium text-[#514164]">标签</span>
        {selectedTags.length ? (
          <div className="mb-2 flex flex-wrap gap-2">
            {selectedTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={cn(
                  'inline-flex h-8 items-center rounded-full px-3 text-xs font-medium transition',
                  isNight
                    ? 'bg-white/[0.10] text-white hover:bg-white/[0.16]'
                    : 'bg-[#eee7f8] text-[#7352bb] hover:bg-[#e3d7f4]',
                )}
              >
                {tag.name}
                <X className="ml-1.5 h-3 w-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}
        <div className="relative">
          <select
            value=""
            onChange={(event) => {
              const nextTagId = Number(event.target.value);
              if (nextTagId) toggleTag(nextTagId);
            }}
            disabled={!availableTags.length}
            className={cn(
              'h-12 w-full appearance-none rounded-[8px] border px-4 pr-10 text-sm outline-none focus:border-[#a88bd1] disabled:cursor-not-allowed disabled:opacity-60',
              isNight
                ? 'border-white/[0.14] bg-[#191325] text-white'
                : 'border-[#ddd4e7] bg-white/76 text-[#403849]',
            )}
          >
            <option value="">
              {availableTags.length ? '添加标签...' : '没有更多标签'}
            </option>
            {availableTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-4 top-3.5 h-5 w-5 text-[#8a8493]"
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }

  function renderLongformToolbar() {
    const toolbarItems: Array<{ label: string; action: LongformToolbarAction }> = [
      { label: 'H1', action: 'h1' },
      { label: 'H2', action: 'h2' },
      { label: 'B', action: 'bold' },
      { label: 'I', action: 'italic' },
      { label: 'Link', action: 'link' },
      { label: 'List', action: 'list' },
      { label: 'Quote', action: 'quote' },
      { label: 'Code', action: 'code' },
    ];

    return (
      <div className="mb-6 flex flex-wrap items-center gap-1 rounded-[8px] border border-[#e7e0ef] bg-white/66 p-2">
        {toolbarItems.map((item) => (
          <button
            key={item.action}
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              applyLongformToolbarAction(item.action);
            }}
            className="h-9 rounded-[7px] px-3 text-xs font-medium text-[#625a70] transition hover:bg-[#eee7f8] hover:text-[#7352bb]"
          >
            {item.label}
          </button>
        ))}
        <label
          className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] text-[#625a70] transition hover:bg-[#eee7f8] hover:text-[#7352bb]"
          title={language === 'zh' ? '插入图片' : 'Insert image'}
          aria-label={language === 'zh' ? '插入图片' : 'Insert image'}
        >
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          <input
            type="file"
            accept="image/*"
            multiple
            className="absolute inset-0 cursor-pointer opacity-0"
            onInput={(event) =>
              handleMediaInputChange(event, { insertInLongform: true })
            }
            onChange={(event) =>
              handleMediaInputChange(event, { insertInLongform: true })
            }
          />
        </label>
        <label
          className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] text-[#625a70] transition hover:bg-[#eee7f8] hover:text-[#7352bb]"
          title={language === 'zh' ? '插入视频' : 'Insert video'}
          aria-label={language === 'zh' ? '插入视频' : 'Insert video'}
        >
          <Video className="h-4 w-4" aria-hidden="true" />
          <input
            type="file"
            multiple
            className="absolute inset-0 cursor-pointer opacity-0"
            onInput={(event) =>
              handleMediaInputChange(event, { insertInLongform: true })
            }
            onChange={(event) =>
              handleMediaInputChange(event, { insertInLongform: true })
            }
          />
        </label>
      </div>
    );
  }

  function renderLongformMediaSizeBubble() {
    if (!longformMediaSelection) return null;

    return (
      <div className="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-full border border-[#d7cbe7] bg-white/92 p-1 shadow-[0_16px_42px_rgba(68,54,86,0.16)] backdrop-blur">
        <span className="pl-3 pr-1 text-xs font-medium text-[#625a70]">
          {language === 'zh' ? '媒体尺寸' : 'Media size'}
        </span>
        {longformMediaSizes.map((size) => {
          const selected = (longformMediaSelection.size ?? 'medium') === size;
          const sizeLabel =
            language === 'zh'
              ? ({ small: '小', medium: '中', large: '大', original: '原' } as const)[size]
              : ({ small: 'S', medium: 'M', large: 'L', original: '1:1' } as const)[size];
          const sizeTitle =
            language === 'zh'
              ? ({ small: '小尺寸', medium: '中尺寸', large: '大尺寸', original: '原图大小' } as const)[size]
              : ({ small: 'Small', medium: 'Medium', large: 'Large', original: 'Original size' } as const)[size];

          return (
            <button
              key={size}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                applyLongformMediaSize(size);
              }}
              title={sizeTitle}
              className={cn(
                'h-8 min-w-8 rounded-full px-2 text-xs font-medium transition',
                selected
                  ? 'bg-[#ded1f7] text-[#4e347f]'
                  : 'text-[#625a70] hover:bg-[#eee7f8] hover:text-[#7352bb]',
              )}
            >
              {sizeLabel}
            </button>
          );
        })}
      </div>
    );
  }

  function renderLongformContentTextarea() {
    return (
      <div className="relative">
        {renderLongformMediaSizeBubble()}
        <textarea
          ref={longformContentTextareaRef}
          value={content}
          onChange={handleLongformContentChange}
          onSelect={(event) => syncLongformMediaSelection(event.currentTarget)}
          onClick={(event) => syncLongformMediaSelection(event.currentTarget)}
          onKeyUp={(event) => syncLongformMediaSelection(event.currentTarget)}
          onMouseUp={(event) => syncLongformMediaSelection(event.currentTarget)}
          onFocus={(event) => syncLongformMediaSelection(event.currentTarget)}
          rows={22}
          className="glint-scrollbar mt-8 w-full resize-y rounded-[8px] border border-transparent bg-white/50 p-6 text-lg leading-9 text-[#3f3949] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#d8cde6] focus:bg-white/76"
          placeholder={'Start writing in Markdown...\n\n## A heading can build the table of contents\n\nYour story begins here.'}
        />
      </div>
    );
  }

  function renderLongformCoverPanel() {
    return (
      <div className="mt-5 border-t border-[#e7e0ef] pt-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3
              className={cn(
                'text-sm font-semibold',
                isNight ? 'text-white' : 'text-[#514164]',
              )}
            >
              Cover 图片
            </h3>
            <p
              className={cn(
                'mt-1 text-xs leading-5',
                isNight ? 'text-white/58' : 'text-[#8a8493]',
              )}
            >
              上传后会显示在长文详情页右侧。
            </p>
          </div>
          <label
            className={cn(
              'relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full border px-3 text-xs font-medium transition',
              isNight
                ? 'border-white/15 bg-[#191325] text-white hover:border-white/35'
                : 'border-[#d7cbe7] bg-white text-[#5d4d76] hover:border-[#bba8d9]',
            )}
          >
            Upload
            <input
              type="file"
              accept="image/*"
              className="absolute inset-0 cursor-pointer opacity-0"
              onInput={(event) =>
                handleMediaInputChange(event, { coverOnly: true })
              }
              onChange={(event) =>
                handleMediaInputChange(event, { coverOnly: true })
              }
            />
          </label>
        </div>

        {coverPreview ? (
          <img
            src={coverPreview}
            alt="Cover preview"
            className="h-44 w-full rounded-[8px] object-cover"
          />
        ) : (
          <div
            className={cn(
              'flex h-44 items-center justify-center rounded-[8px] border border-dashed px-5 text-center text-sm leading-6',
              isNight
                ? 'border-white/15 bg-white/[0.06] text-white/58'
                : 'border-[#d9cdec] bg-white/55 text-[#8a8493]',
            )}
          >
            还没有指定 cover 图片。
          </div>
        )}
      </div>
    );
  }

  function renderLongformPreviewPage() {
    const previewBlocks = parseLongformPreviewBlocks(content);
    const previewAuthor = currentUserQuery.data;
    const previewDate =
      editPostQuery.data?.published_at ??
      editPostQuery.data?.updated_at ??
      new Date().toISOString();
    const readingMinutes = Math.max(
      1,
      Math.ceil(
        previewBlocks
          .map((block) =>
            block.type === 'paragraph' || block.type === 'quote' || block.type === 'code'
              ? block.text
              : block.type === 'heading'
                ? block.title
                : block.type === 'list'
                  ? block.items.join('')
                  : '',
          )
          .join('')
          .length / 500,
      ),
    );

    return (
      <main
        className={cn(
          'mx-auto min-h-[calc(100vh-5rem)] xl:min-w-[1320px] max-w-[1700px] px-4 md:px-8 xl:px-10 py-6 md:py-8',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        <div className="mb-7 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setLongformPreviewOpen(false)}
            className={cn(
              'inline-flex h-11 items-center rounded-full border px-5 text-sm font-medium transition',
              isNight
                ? 'border-white/15 bg-[#191325] text-white hover:border-white/35'
                : 'border-[#d7cbe7] bg-white/76 text-[#5d4d76] hover:border-[#bba8d9]',
            )}
          >
            <PencilLine className="mr-2 h-4 w-4" aria-hidden="true" />
            编辑
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('published')}
            disabled={
              (isSignedIn && !hasRequiredPostFields()) ||
              createMutation.isPending ||
              isUploadingMedia
            }
            className="inline-flex h-11 items-center rounded-full bg-[#7d5cc6] px-6 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {text.publish}
          </button>
        </div>

        {renderStatusMessages()}

        <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,700px)_320px] gap-6 lg:gap-16">
          <aside className="sticky top-36 flex h-[calc(100vh-9rem)] items-center justify-center">
            <div
              className={cn(
                'flex w-[68px] flex-col items-center gap-5 rounded-[8px] border py-6 shadow-[0_22px_64px_rgba(68,54,86,0.12)]',
                isNight
                  ? 'border-white/[0.12] bg-[#15111f]/92 text-white/74'
                  : 'border-[#e9e2ef] bg-white/88 text-[#6f6878]',
              )}
            >
              <span className="flex flex-col items-center gap-1 text-[#e5768b]">
                <Heart className="h-6 w-6" aria-hidden="true" />
                <span className="text-xs">0</span>
              </span>
              <span className="flex flex-col items-center gap-1 text-[#a995cc]">
                <Star className="h-6 w-6" aria-hidden="true" />
                <span className="text-xs">{selectedTags.length}</span>
              </span>
              <span className="flex flex-col items-center gap-1">
                <Eye className="h-6 w-6" aria-hidden="true" />
                <span className="text-xs">预览</span>
              </span>
              <span className="flex flex-col items-center gap-1">
                <FileText className="h-6 w-6" aria-hidden="true" />
                <span className="text-xs">{readingMinutes}m</span>
              </span>
            </div>
          </aside>

          <article className="min-w-0 pb-20">
            <header className="pt-5">
              <h1
                className={cn(
                  'text-[52px] font-semibold leading-tight tracking-normal',
                  isNight ? 'text-white' : 'text-[#2f2938]',
                )}
                style={language === 'zh' ? { fontFamily: brandFont } : undefined}
              >
                {title.trim() || text.noteUntitled}
              </h1>

              <div
                className={cn(
                  'mt-8 flex flex-wrap items-center gap-4 text-sm',
                  isNight ? 'text-white/68' : 'text-[#7b7385]',
                )}
              >
                <UserRound className="h-9 w-9 rounded-full bg-[#eee7f8] p-2 text-[#7352bb]" aria-hidden="true" />
                <span className={cn('font-semibold', isNight ? 'text-white' : 'text-[#332b3d]')}>
                  {previewAuthor?.username ?? 'Author'}
                </span>
                <span>{formatDate(previewDate)}</span>
                <span>·</span>
                <span>{readingMinutes} 分钟阅读</span>
                {selectedTags.slice(0, 3).map((tag) => (
                  <span
                    key={tag.id}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-medium',
                      isNight ? 'bg-white/[0.10] text-white/78' : 'bg-[#eee7f8] text-[#7352bb]',
                    )}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>

              <div
                className={cn(
                  'mt-8 flex items-center gap-8 border-b pb-7 text-sm',
                  isNight ? 'border-white/[0.12] text-white/66' : 'border-[#e5ddec] text-[#6f6878]',
                )}
              >
                <span className="inline-flex items-center gap-2">
                  <Heart className="h-5 w-5 text-[#e5768b]" aria-hidden="true" />
                  0
                </span>
                <span className="inline-flex items-center gap-2">
                  <Star className="h-5 w-5" aria-hidden="true" />
                  {selectedTags.length}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Eye className="h-5 w-5" aria-hidden="true" />
                  Preview
                </span>
              </div>
            </header>

            {excerpt.trim() ? (
              <p
                className={cn(
                  'mt-8 text-xl leading-9',
                  isNight ? 'text-white/72' : 'text-[#746f7d]',
                )}
              >
                {excerpt.trim()}
              </p>
            ) : null}

            <div
              className={cn(
                'mt-8 space-y-7 text-[18px] leading-9',
                isNight ? 'text-white/82' : 'text-[#4f4858]',
              )}
            >
              {previewBlocks.length ? (
                previewBlocks.map((block, index) => {
                  if (block.type === 'heading') {
                    const Heading = block.depth === 1 ? 'h2' : block.depth === 2 ? 'h3' : 'h4';
                    return (
                      <Heading
                        key={`preview-heading-${index}`}
                        className={cn(
                          block.depth === 1
                            ? 'pt-4 text-3xl'
                            : block.depth === 2
                              ? 'pt-3 text-2xl'
                              : 'pt-2 text-xl',
                          'font-semibold leading-tight tracking-normal',
                          isNight ? 'text-white' : 'text-[#2f2938]',
                        )}
                      >
                        {block.title}
                      </Heading>
                    );
                  }

                  if (block.type === 'quote') {
                    return (
                      <blockquote
                        key={`preview-quote-${index}`}
                        className={cn(
                          'mx-auto max-w-[620px] border-l-2 py-1 pl-8 text-[20px] leading-10',
                          isNight
                            ? 'border-[#a88bd1] text-white/82'
                            : 'border-[#8d6cdf] text-[#5b5368]',
                        )}
                      >
                        <span className="mb-2 block text-3xl text-[#7d5cc6]">“</span>
                        {block.text}
                      </blockquote>
                    );
                  }

                  if (block.type === 'list') {
                    return (
                      <ul
                        key={`preview-list-${index}`}
                        className="list-disc space-y-2 pl-7"
                      >
                        {block.items.map((item, itemIndex) => (
                          <li key={`${item}-${itemIndex}`}>{item}</li>
                        ))}
                      </ul>
                    );
                  }

                  if (block.type === 'code') {
                    return (
                      <pre
                        key={`preview-code-${index}`}
                        className={cn(
                          'overflow-auto rounded-[8px] border p-5 text-sm leading-7',
                          isNight
                            ? 'border-white/[0.12] bg-black/24 text-white/78'
                            : 'border-[#e5ddec] bg-white/70 text-[#4f4858]',
                        )}
                      >
                        <code>{block.text}</code>
                      </pre>
                    );
                  }

                  if (block.type === 'image') {
                    return (
                      <figure
                        key={`preview-image-${index}`}
                        className={cn('mx-auto', longformPreviewMediaWidthClass(block.size))}
                      >
                        <img
                          src={block.url}
                          alt={block.alt}
                          className="max-h-[620px] w-full rounded-[8px] object-contain shadow-[0_24px_70px_rgba(68,54,86,0.13)]"
                        />
                        {block.alt ? (
                          <figcaption
                            className={cn(
                              'mt-3 text-center text-sm',
                              isNight ? 'text-white/52' : 'text-[#8a8493]',
                            )}
                          >
                            {block.alt}
                          </figcaption>
                        ) : null}
                      </figure>
                    );
                  }

                  if (block.type === 'video') {
                    return (
                      <figure
                        key={`preview-video-${index}`}
                        className={cn('mx-auto', longformPreviewMediaWidthClass(block.size))}
                      >
                        <video
                          src={block.url}
                          controls
                          className="max-h-[620px] w-full rounded-[8px] bg-black object-contain shadow-[0_24px_70px_rgba(68,54,86,0.13)]"
                        />
                      </figure>
                    );
                  }

                  return (
                    <p key={`preview-paragraph-${index}`} className="whitespace-pre-wrap">
                      {block.text}
                    </p>
                  );
                })
              ) : (
                <p>{excerpt || '暂无正文内容。'}</p>
              )}
            </div>
          </article>

          <aside className="sticky top-32 h-[calc(100vh-7rem)] min-h-[620px]">
            <div className="flex h-full flex-col gap-8">
              <div
                className={cn(
                  'flex min-h-[360px] items-center justify-center overflow-hidden rounded-[8px]',
                  isNight ? 'bg-white/[0.04]' : 'bg-transparent',
                )}
              >
                {coverPreview ? (
                  <img
                    src={coverPreview}
                    alt="Cover preview"
                    className="max-h-[360px] w-full object-contain opacity-90"
                  />
                ) : (
                  <div
                    className={cn(
                      'rounded-[8px] border border-dashed px-8 py-14 text-center text-sm leading-6',
                      isNight
                        ? 'border-white/15 text-white/50'
                        : 'border-[#d9cdec] text-[#8a8493]',
                    )}
                  >
                    还没有指定 cover 图片。
                  </div>
                )}
              </div>

              <div
                className={cn(
                  'rounded-[8px] border p-7 shadow-[0_24px_70px_rgba(68,54,86,0.10)]',
                  isNight
                    ? 'border-white/[0.12] bg-[#15111f]/92 text-white'
                    : 'border-[#eee7f5] bg-white/90',
                )}
              >
                <h2 className={cn('text-lg font-semibold', isNight ? 'text-white' : 'text-[#2f2938]')}>
                  Outline
                </h2>
                {tableOfContents.length ? (
                  <div className="mt-5 space-y-4">
                    {tableOfContents.slice(0, 5).map((heading, index) => (
                      <div
                        key={`${heading.title}-${index}`}
                        className={cn(
                          'border-l pl-4 text-sm',
                          index === 0
                            ? 'border-[#7d5cc6] text-[#7352bb]'
                            : isNight
                              ? 'border-white/18 text-white/62'
                              : 'border-[#e2d9ec] text-[#6f6878]',
                          heading.depth === 2
                            ? 'ml-3'
                            : heading.depth > 2
                              ? 'ml-6'
                              : '',
                        )}
                      >
                        {heading.title}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={cn('mt-4 text-sm', isNight ? 'text-white/52' : 'text-[#8a8493]')}>
                    暂无目录
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    );
  }

  function renderEditMediaCard(item: UploadedMedia, index: number) {
    const isVideo = isVideoMedia(item);
    const isCover = item.media?.id === coverMediaId;

    return (
      <article
        key={item.id}
        className="overflow-hidden rounded-[8px] border border-[#e5ddec] bg-white/78 shadow-[0_14px_34px_rgba(68,54,86,0.11)]"
      >
        <div className="relative h-36 w-full bg-[#f1edf6]">
          <button
            type="button"
            onClick={() => setActiveMediaIndex(index)}
            className="block h-full w-full"
            aria-label="Select media"
          >
            {isVideo ? (
              <video src={item.previewUrl} className="h-full w-full object-cover" muted />
            ) : (
              <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
            )}
            {isVideo ? (
              <span className="absolute inset-0 flex items-center justify-center bg-black/16 text-white">
                <Play className="h-9 w-9 fill-white" aria-hidden="true" />
              </span>
            ) : null}
          </button>
          <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/88 text-[#7b7187] shadow-sm">
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              removeGalleryMedia(item.id);
            }}
            className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/92 text-[#7b7187] shadow-sm transition hover:bg-[#fff0f3] hover:text-[#a45568]"
            aria-label="Remove media"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#514b5a]">{item.name}</p>
            <p className="text-xs text-[#9a93a3]">
              {item.status === 'ready' ? (isVideo ? 'video ready' : 'image ready') : item.status}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!item.media || item.media.media_type !== 'image') return;
              setCoverMediaId(item.media.id);
              setSavedMessage(text.coverSelected);
            }}
            disabled={!item.media || item.media.media_type !== 'image'}
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-35',
              isCover
                ? 'text-[#7d5cc6]'
                : 'text-[#9a93a3] hover:bg-[#eee7f8] hover:text-[#7352bb]',
            )}
            aria-label="Set cover"
          >
            <Star className={cn('h-4 w-4', isCover ? 'fill-current' : '')} aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  }

  function renderEditPostPage() {
    const showLoading = isCheckingAuth || (isSignedIn && editPostQuery.isLoading);

    return (
      <main
        className={cn(
          'mx-auto grid min-h-[calc(100vh-5rem)] xl:min-w-[1024px] max-w-[1760px] grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 lg:gap-7 px-4 md:px-8 py-6 md:py-8 2xl:grid-cols-[1fr_3fr_1fr]',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        {showLoading ? (
          <div className="glint-panel col-span-1 lg:col-span-2 flex min-h-[620px] items-center justify-center rounded-[8px] 2xl:col-start-2 2xl:col-span-1">
            <LoadingState label="Loading post" />
          </div>
        ) : !isSignedIn ? (
          <div className="col-span-1 lg:col-span-2 mx-auto grid w-full max-w-[1120px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4 md:gap-6 2xl:col-start-2 2xl:col-span-1">
            <section className="glint-panel rounded-[8px] p-10">
              <h1 className="text-4xl font-semibold text-[#2f2938]">
                {text.editingLabel}
              </h1>
              <p className="mt-3 text-sm leading-6 text-[#746f7d]">
                {text.signInRequired}
              </p>
            </section>
            {renderAccountPanel()}
          </div>
        ) : editPostQuery.isError ? (
          <div className="col-span-1 lg:col-span-2 2xl:col-start-2 2xl:col-span-1">
            <ErrorState
              title={text.editLoadFailed}
              message={getApiErrorMessage(editPostQuery.error)}
            />
          </div>
        ) : (
          <section className="glint-panel col-span-1 lg:col-span-2 grid lg:min-h-[860px] grid-cols-1 lg:grid-cols-[3fr_2fr] overflow-hidden rounded-[8px] 2xl:col-span-3 2xl:grid-cols-[1fr_3fr_1fr]">
            <div className="hidden 2xl:block" aria-hidden="true" />
            <div className="min-w-0 border-r border-[#e8e0ef] px-12 py-10">
              <div>
                <h1
                  className="text-4xl font-semibold tracking-normal text-[#2f2938]"
                  style={language === 'zh' ? { fontFamily: brandFont } : undefined}
                >
                  {text.editingLabel}
                </h1>
                <p className="mt-4 text-base text-[#8a8493]">
                  {text.mediaDescription}
                </p>
              </div>

              <div className="mt-8 flex min-h-52 flex-col items-center justify-center rounded-[8px] border border-dashed border-[#bdaee1] bg-white/42 px-8 text-center transition hover:border-[#9f7ed2] hover:bg-white/62">
                <UploadCloud className="mb-4 h-11 w-11 text-[#7d5cc6]" aria-hidden="true" />
                <span className="text-lg font-semibold text-[#7352bb]">
                  {text.uploadTitle}
                </span>
                <span className="mt-2 text-sm text-[#8a8493]">{text.uploadHint}</span>
                <span className="mt-2 text-xs text-[#9a93a3]">
                  JPG, PNG, GIF, MP4, MOV
                </span>
                <button
                  type="button"
                  onClick={() => editUploadInputRef.current?.click()}
                  className="mt-5 inline-flex h-10 items-center rounded-full bg-[#7d5cc6] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6d4db6]"
                >
                  <UploadCloud className="mr-2 h-4 w-4" aria-hidden="true" />
                  {text.selectFiles}
                </button>
                <input
                  ref={editUploadInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onInput={handleMediaInputChange}
                  onChange={handleMediaInputChange}
                />
              </div>

              <div className="mt-7 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#514164]">
                  {text.uploadedCount} {galleryMedia.length} 项
                </h2>
              </div>

              {galleryMedia.length ? (
                <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
                  {galleryMedia.map(renderEditMediaCard)}
                </div>
              ) : (
                <div className="mt-4 rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-8 text-sm leading-6 text-[#8a8493]">
                  Your selected images and videos will be shown here.
                </div>
              )}

              <p className="mt-7 text-sm text-[#8a8493]">
                <Star className="mr-2 inline h-4 w-4 text-[#7d5cc6]" aria-hidden="true" />
                星标为推荐封面，系统将优先选中作为封面
              </p>
            </div>

            <aside className="min-w-0 px-9 py-10">
              {renderStatusMessages()}

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">标题</span>
                <div className="relative">
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value.slice(0, 80))}
                    className="h-12 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-4 pr-16 text-sm text-[#2f2938] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                    placeholder="给这篇随笔起个标题吧..."
                  />
                  <span className="absolute right-4 top-3.5 text-xs text-[#9a93a3]">
                    {title.length}/80
                  </span>
                </div>
              </label>

              <div className="mt-7">{renderEditTagPicker()}</div>

              <div className="mt-7">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <span className="block text-sm font-medium text-[#514164]">封面</span>
                    <span className="mt-1 block text-xs text-[#8a8493]">
                      {text.coverRecommended}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#514164]">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {text.previewCover}
                  </span>
                </div>

                {readyImageMedia.length ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {readyImageMedia.slice(0, 4).map((item) => {
                      const selected = item.media?.id === coverMediaId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (!item.media) return;
                            setCoverMediaId(item.media.id);
                            setSavedMessage(text.coverSelected);
                          }}
                          disabled={!item.media}
                          className={cn(
                            'relative h-28 overflow-hidden rounded-[8px] border bg-white disabled:cursor-not-allowed',
                            selected
                              ? 'border-[#9f7ed2] ring-2 ring-[#decff4]'
                              : 'border-[#e5ddec]',
                          )}
                        >
                          <img
                            src={item.previewUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                          {selected ? (
                            <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#7d5cc6]">
                              <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex h-28 items-center justify-center rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 text-sm text-[#8a8493]">
                    No cover selected
                  </div>
                )}
              </div>

              <label className="mt-7 block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">
                  {text.contentLabel}
                </span>
                <div className="relative">
                  <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value.slice(0, 5000))}
                    rows={8}
                    className="w-full resize-none rounded-[8px] border border-[#ddd4e7] bg-white/76 p-4 pb-9 text-sm leading-6 text-[#403849] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                    placeholder={text.contentPlaceholder}
                  />
                  <span className="absolute bottom-4 right-4 text-xs text-[#9a93a3]">
                    {content.length}/5000
                  </span>
                </div>
              </label>

              <div className="mt-7 flex items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={() => handleSubmit('draft')}
                  disabled={
                    (isSignedIn && !hasRequiredPostFields()) ||
                    createMutation.isPending ||
                    isUploadingMedia
                  }
                  className="inline-flex h-11 items-center rounded-full border border-[#d7cbe7] bg-white/76 px-6 text-sm font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {text.saveDraft}
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmit('published')}
                  disabled={
                    (isSignedIn && !hasRequiredPostFields()) ||
                    createMutation.isPending ||
                    isUploadingMedia
                  }
                  className="inline-flex h-11 items-center rounded-full bg-[#7d5cc6] px-8 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {text.publish}
                </button>
              </div>
            </aside>
          </section>
        )}
      </main>
    );
  }

  function renderAccountPanel() {
    return (
      <section
        className={cn(
          'glint-panel rounded-[8px] p-6',
          isNight ? 'glint-night-menu border-white/12 text-white' : '',
        )}
      >
        <div className="mb-5 flex items-center gap-3">
          <span
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full',
              isNight ? 'bg-[#211936] text-white' : 'bg-[#eee7f8] text-[#7352bb]',
            )}
          >
            <UserRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className={cn('text-lg font-semibold', isNight ? 'text-white' : 'text-[#2f2938]')}>
              Account
            </h2>
            <p className={cn('text-sm', isNight ? 'text-white/70' : 'text-[#8a8493]')}>
              {isSignedIn ? currentUserQuery.data?.email : 'Required for posting.'}
            </p>
          </div>
        </div>

        {isSignedIn ? (
          <div>
            <p className={cn('text-sm font-medium', isNight ? 'text-white' : 'text-[#514164]')}>
              Signed in as {currentUserQuery.data?.username}
            </p>
            <button
              type="button"
              onClick={signOut}
              className={cn(
                'mt-4 inline-flex h-10 w-full items-center justify-center rounded-full border text-sm font-medium transition',
                isNight
                  ? 'border-white/15 bg-[#191325] text-white hover:border-white/35 hover:bg-[#211936]'
                  : 'border-[#d7cbe7] bg-white/70 text-[#5d4d76] hover:border-[#bba8d9]',
              )}
            >
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        ) : isCheckingAuth ? (
          <div className="rounded-[8px] border border-[#dcebdc] bg-[#f7fff8] p-4">
            <p className="text-sm font-medium text-[#4f7a58]">
              {authMutation.isSuccess && authMode === 'register'
                ? 'Account created.'
                : 'Signed in.'}
            </p>
            <p className="mt-1 text-xs text-[#6f8a75]">Checking session...</p>
          </div>
        ) : (
          <form onSubmit={submitAuth} className="space-y-3" noValidate>
            <div
              className={cn(
                'grid grid-cols-2 gap-2 rounded-[8px] p-1',
                isNight ? 'bg-[#191325]' : 'bg-white/55',
              )}
            >
              {(['register', 'sign-in'] as AuthMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => changeAuthMode(mode)}
                  className={cn(
                    'h-9 rounded-[7px] text-xs font-medium transition',
                    authMode === mode
                      ? 'bg-[#7d5cc6] text-white'
                      : isNight
                        ? 'text-white/72 hover:bg-[#211936] hover:text-white'
                        : 'text-[#6d647a] hover:bg-white/80',
                  )}
                >
                  {mode === 'sign-in' ? 'Sign in' : 'Register'}
                </button>
              ))}
            </div>

            <input
              type="email"
              value={authEmail}
              onChange={(event) => {
                resetAuthFeedback();
                setAuthEmail(event.target.value);
              }}
              className={cn(
                'h-10 w-full rounded-[8px] border px-3 text-sm outline-none focus:border-[#a88bd1]',
                isNight
                  ? 'border-white/14 bg-[#191325] text-white placeholder:text-white/42'
                  : 'border-[#ddd4e7] bg-white/76',
              )}
              placeholder="Email"
              autoComplete="email"
              required
            />

            {authMode === 'register' ? (
              <input
                value={authUsername}
                onChange={(event) => {
                  resetAuthFeedback();
                  setAuthUsername(event.target.value);
                }}
                className={cn(
                  'h-10 w-full rounded-[8px] border px-3 text-sm outline-none focus:border-[#a88bd1]',
                  isNight
                    ? 'border-white/14 bg-[#191325] text-white placeholder:text-white/42'
                    : 'border-[#ddd4e7] bg-white/76',
                )}
                placeholder="Username"
                autoComplete="username"
                required
              />
            ) : null}

            <input
              type="password"
              value={authPassword}
              onChange={(event) => {
                resetAuthFeedback();
                setAuthPassword(event.target.value);
              }}
              className={cn(
                'h-10 w-full rounded-[8px] border px-3 text-sm outline-none focus:border-[#a88bd1]',
                isNight
                  ? 'border-white/14 bg-[#191325] text-white placeholder:text-white/42'
                  : 'border-[#ddd4e7] bg-white/76',
              )}
              placeholder="Password"
              autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'}
              required
            />
            {authMode === 'register' ? (
              <div
                className={cn(
                  'rounded-[8px] border px-3 py-2 text-xs leading-5',
                  authPasswordError
                    ? isNight
                      ? 'border-[#a45568]/60 bg-[#3a1822] text-[#ffc7d2]'
                      : 'border-[#f1d2dc] bg-[#fff5f7] text-[#a45568]'
                    : isNight
                      ? 'border-white/12 bg-[#191325] text-white/58'
                      : 'border-[#e6deef] bg-white/55 text-[#8a8493]',
                )}
              >
                <p className="font-medium">{text.passwordRulesTitle}</p>
                {authPasswordError ? (
                  <p className="mt-1">{text.passwordInvalid}</p>
                ) : null}
                <ul className="mt-1 space-y-1">
                  {authPasswordRules.map((rule) => (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-2',
                        rule.valid
                          ? isNight
                            ? 'text-[#b9e8c2]'
                            : 'text-[#4f7a58]'
                          : '',
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          rule.valid ? 'bg-[#5f9f6e]' : isNight ? 'bg-white/26' : 'bg-[#c8bdd5]',
                        )}
                        aria-hidden="true"
                      />
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={authMutation.isPending}
              className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#7d5cc6] text-sm font-semibold text-white transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {authMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              {authMode === 'sign-in' ? 'Sign in' : 'Create account'}
            </button>

            {hasToken && currentUserQuery.isLoading ? (
              <p className={cn('text-xs', isNight ? 'text-white/58' : 'text-[#8a8493]')}>
                Checking session...
              </p>
            ) : null}
            {authMutation.isError ? (
              <p className="text-xs leading-5 text-[#a45568]">
                {getApiErrorMessage(authMutation.error)}
              </p>
            ) : null}
            {currentUserQuery.isError ? (
              <p className="text-xs leading-5 text-[#a45568]">
                Session expired. Sign in again.
              </p>
            ) : null}
          </form>
        )}
      </section>
    );
  }

  function renderAssistPanel() {
    return (
      <section className="glint-panel rounded-[8px] p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eee7f8] text-[#7352bb]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[#2f2938]">Writing assist</h2>
            <p className="text-sm text-[#8a8493]">Generate, review, insert.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-[#514164]">Mode</span>
            <select
              value={generationMode}
              onChange={(event) =>
                setGenerationMode(event.target.value as GenerateContentMode)
              }
              className="h-10 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-3 text-sm outline-none"
            >
              {generationModes.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-[#514164]">Tone</span>
            <select
              value={generationTone}
              onChange={(event) =>
                setGenerationTone(event.target.value as GenerateContentTone)
              }
              className="h-10 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-3 text-sm outline-none"
            >
              {tones.map((tone) => (
                <option key={tone} value={tone}>
                  {tone}
                </option>
              ))}
            </select>
          </label>
        </div>

        <textarea
          value={generationPrompt}
          onChange={(event) => setGenerationPrompt(event.target.value)}
          rows={4}
          className="mt-4 w-full resize-none rounded-[8px] border border-[#ddd4e7] bg-white/76 p-3 text-sm leading-6 outline-none placeholder:text-[#aaa2b5]"
          placeholder="Prompt"
        />

        <button
          type="button"
          onClick={() => generationMutation.mutate()}
          disabled={!isSignedIn || !generationPrompt.trim() || generationMutation.isPending}
          className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full bg-[#7d5cc6] text-sm font-semibold text-white transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generationMutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Bot className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Generate
        </button>

        {generationMutation.isError ? (
          <p className="mt-3 text-xs leading-5 text-[#a45568]">
            {getApiErrorMessage(generationMutation.error)}
          </p>
        ) : null}

        {generatedText ? (
          <div className="mt-5 rounded-[8px] border border-[#e5ddec] bg-white/70 p-4">
            <p className="max-h-56 overflow-auto whitespace-pre-wrap text-sm leading-6 text-[#403849]">
              {generatedText}
            </p>
            <button
              type="button"
              onClick={() => insertGeneratedText()}
              className="mt-4 h-9 rounded-full border border-[#cdbde3] bg-white px-4 text-xs font-medium text-[#7352bb] transition hover:bg-[#eee7f8]"
            >
              Insert
            </button>
          </div>
        ) : null}
      </section>
    );
  }

  function renderHistoryPanel() {
    return (
      <section className="glint-panel rounded-[8px] p-6">
        <h2 className="text-lg font-semibold text-[#2f2938]">Generation history</h2>
        <div className="glint-scrollbar mt-4 max-h-[360px] space-y-3 overflow-auto pr-1">
          {historyQuery.isLoading ? (
            <LoadingState label="Loading history" />
          ) : historyQuery.isError ? (
            <ErrorState
              title="History is unavailable"
              message={getApiErrorMessage(historyQuery.error)}
            />
          ) : !isSignedIn ? (
            <p className="rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-4 text-sm leading-6 text-[#8a8493]">
              Sign in to review generated drafts.
            </p>
          ) : historyQuery.data?.results.length ? (
            historyQuery.data.results.map((item) => (
              <div
                key={item.id}
                className="rounded-[8px] border border-[#e8e0ef] bg-white/65 p-3"
              >
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8f7bb0]">
                      {item.mode}
                    </p>
                    <p className="mt-1 text-xs text-[#9a93a3]">
                      {formatDate(item.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#8a8493] transition hover:bg-[#fff0f3] hover:text-[#a45568]"
                    aria-label="Delete generation"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="line-clamp-3 text-sm leading-6 text-[#514b5a]">
                  {item.generated_text}
                </p>
                <button
                  type="button"
                  onClick={() => insertGeneratedText(item.generated_text)}
                  className="mt-3 text-xs font-medium text-[#7352bb]"
                >
                  Insert
                </button>
              </div>
            ))
          ) : (
            <p className="rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-4 text-sm leading-6 text-[#8a8493]">
              No generated drafts yet.
            </p>
          )}
        </div>
      </section>
    );
  }

  function renderWorkspaceMenu() {
    const items: Array<{
      id: WorkspaceView;
      label: string;
      icon: typeof Home;
    }> = [
      { id: 'home', label: text.workspaceHome, icon: Home },
      { id: 'notes', label: text.workspaceNotes, icon: NotebookText },
      { id: 'analytics', label: text.workspaceAnalytics, icon: BarChart3 },
    ];

    return (
      <aside
        className={cn(
          'glint-panel h-fit rounded-[8px] p-3',
          isNight ? 'glint-night-menu border-white/12 text-white' : '',
        )}
      >
        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = workspaceView === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setWorkspaceView(item.id)}
                className={cn(
                  'flex h-11 w-full items-center gap-3 rounded-[8px] px-3 text-sm font-medium transition',
                  active
                      ? 'bg-[#7d5cc6] text-white shadow-sm'
                      : isNight
                      ? 'text-white/82 hover:bg-[#211936] hover:text-white'
                      : 'text-[#625a70] hover:bg-white/76 hover:text-[#493d5b]',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>
    );
  }

  function renderSettingsMenu() {
    return (
      <div className="relative">
        {settingsOpen ? (
          <div
            className={cn(
              'mb-3 overflow-hidden rounded-[8px] border p-1.5 shadow-[0_18px_44px_rgba(68,54,86,0.16)]',
              isNight
                ? 'glint-night-menu border-white/12 text-white'
                : 'border-[#e0d6eb] bg-white/95',
            )}
          >
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                router.push('/settings/profile');
              }}
              className={cn(
                'flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition',
                isNight
                  ? 'text-white hover:bg-[#211936]'
                  : 'text-[#5f596a] hover:bg-[#f3eef8]',
              )}
            >
              <span>{text.profile}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                router.push('/templates');
              }}
              className={cn(
                'mt-1 flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition',
                isNight
                  ? 'text-white hover:bg-[#211936]'
                  : 'text-[#5f596a] hover:bg-[#f3eef8]',
              )}
            >
              <span>{text.template}</span>
            </button>
            <button
              type="button"
              onClick={toggleMode}
              className={cn(
                'mt-1 flex h-9 w-full items-center justify-start gap-2.5 rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition',
                isNight
                  ? 'text-white hover:bg-[#211936]'
                  : 'text-[#5f596a] hover:bg-[#f3eef8]',
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'relative h-5 w-9 rounded-full transition',
                    isNight ? 'bg-[#8d6cdf]' : 'bg-[#ded4ea]',
                  )}
                  aria-hidden="true"
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition',
                      isNight ? 'left-[18px]' : 'left-0.5',
                    )}
                  />
                </span>
                <span className={isNight ? 'text-white/72' : 'text-[#8a8493]'}>
                  {isNight ? text.day : text.night}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={
                currentUserQuery.data
                  ? signOut
                  : () => {
                      setSettingsOpen(false);
                      setAuthMode('sign-in');
                      setSavedMessage(text.signInRequired);
                      openComposeMode('media');
                    }
              }
              disabled={hasToken && currentUserQuery.isLoading}
              className={cn(
                'mt-1 flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[clamp(11px,0.8vw,12px)] transition disabled:cursor-not-allowed disabled:opacity-55',
                isNight
                  ? 'text-white hover:bg-[#211936]'
                  : 'text-[#5f596a] hover:bg-[#f3eef8]',
              )}
            >
              <span>
                {hasToken && currentUserQuery.isLoading
                  ? text.checking
                  : currentUserQuery.data
                    ? text.signOut
                    : text.signIn}
              </span>
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setSettingsOpen((open) => !open)}
          className={cn(
            'flex h-10 w-full items-center gap-2 rounded-[8px] border px-3 text-[clamp(11px,0.8vw,12px)] font-medium shadow-sm transition',
            isNight
              ? 'border-white/15 bg-[#191325] text-white hover:border-white/35 hover:bg-[#211936]'
              : 'border-[#dfd5ea] bg-white/72 text-[#514164] hover:border-[#c6b8de] hover:bg-white',
          )}
          aria-expanded={settingsOpen}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          {text.settings}
        </button>
      </div>
    );
  }

  function renderCreationChoices() {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <button
          type="button"
          onClick={() => openComposeMode('media')}
          className={cn(
            'group min-h-[420px] overflow-hidden rounded-[8px] border text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_rgba(125,92,198,0.18)]',
            isNight
              ? 'border-white/12 bg-white/8 hover:border-white/32'
              : 'border-[#e5ddec] bg-white/70 hover:border-[#bba8d9]',
          )}
        >
          <div className="relative h-56 bg-[#efe8f8]">
            <div
              className="absolute inset-0 opacity-95"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, rgba(125,92,198,0.18), rgba(255,255,255,0.16)), url(' +
                  templateImage +
                  ')',
                backgroundPosition: 'center',
                backgroundSize: 'cover',
              }}
            />
            <span className="absolute bottom-5 left-5 flex h-14 w-14 items-center justify-center rounded-full bg-white/86 text-[#7352bb] shadow-sm">
              <ImageIcon className="h-7 w-7" aria-hidden="true" />
            </span>
          </div>
          <div className="p-6">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              {text.mediaKicker}
            </p>
            <h2
              className={cn(
                'mt-2 text-3xl font-semibold',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {text.mediaTitle}
            </h2>
            <p
              className={cn(
                'mt-3 text-sm leading-6',
                isNight ? 'text-white/68' : 'text-[#746f7d]',
              )}
            >
              {text.mediaDescription}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openComposeMode('text')}
          className={cn(
            'group min-h-[420px] overflow-hidden rounded-[8px] border text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_rgba(125,92,198,0.18)]',
            isNight
              ? 'border-white/12 bg-white/8 hover:border-white/32'
              : 'border-[#e5ddec] bg-white/70 hover:border-[#bba8d9]',
          )}
        >
          <div
            className="relative h-56 overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 22% 20%, rgba(255,255,255,0.96), rgba(245,241,255,0.72) 34%, rgba(225,238,255,0.78) 72%)',
            }}
          >
            <div
              className="absolute -right-8 top-8 h-36 w-48 rotate-6 rounded-[10px] border p-3 shadow-[0_20px_48px_rgba(109,137,196,0.22)]"
              style={{
                backgroundColor: '#e8f4ff',
                borderColor: '#c8dcff',
                color: '#8bbcff',
              }}
            >
              <div
                className="h-16 rounded-[8px]"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, rgba(91,131,204,0.18), rgba(255,255,255,0.2)), url(' +
                    templateImage +
                    ')',
                  backgroundPosition: 'center',
                  backgroundSize: 'cover',
                }}
              />
              <div className="mt-3 text-[24px] font-semibold leading-none">article</div>
              <div className="mt-3 h-2 w-28 rounded-full" style={{ backgroundColor: '#b8d5fb' }} />
              <div className="mt-2 h-2 w-20 rounded-full" style={{ backgroundColor: '#cbe0fb' }} />
            </div>

            <div
              className="absolute left-8 top-4 h-48 w-40 rounded-[18px] border p-3 shadow-[0_24px_58px_rgba(88,72,125,0.22)]"
              style={{
                backgroundColor: '#fbfbf8',
                borderColor: 'rgba(255,255,255,0.86)',
                color: '#111827',
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="h-5 w-5 rounded-full"
                    style={{
                      backgroundImage:
                        'linear-gradient(135deg, rgba(125,92,198,0.35), rgba(232,178,90,0.65))',
                    }}
                  />
                  <span className="text-[9px] font-semibold">光影六年</span>
                </div>
                <span
                  className="rounded-full border px-2 py-0.5 text-[8px] font-semibold"
                  style={{ borderColor: '#ff6b8a', color: '#ff4774' }}
                >
                  订阅
                </span>
              </div>
              <div className="mb-3 h-3 rounded-sm" style={{ backgroundColor: '#d9d9d6' }} />
              <div className="space-y-1 text-[13px] font-bold leading-[1.12]">
                <span style={{ backgroundColor: '#fff16d' }}>自由之丘的</span>
                <br />
                <span style={{ backgroundColor: '#dbeafe' }}>光与影</span>
                <br />
                <span style={{ backgroundColor: '#dbeafe' }}>街角散步手记</span>
              </div>
              <p className="mt-2 line-clamp-2 text-[7px] font-medium leading-3">
                在午后的坡道与小店橱窗之间，收集被阳伞筛过的光。
              </p>
              <div className="relative mt-2 h-16 overflow-hidden rounded-[8px] bg-[#f8eadf]">
                <div className="absolute inset-x-0 bottom-0 h-5 bg-[#dbc0a7]" />
                <div className="absolute left-4 top-4 h-9 w-7 rounded-t-full bg-[#b86f76]" />
                <div className="absolute left-[21px] top-2 h-4 w-4 rounded-full bg-[#f0c7a5]" />
                <div className="absolute left-[18px] top-[28px] h-8 w-3 rotate-12 bg-[#f6d6bf]" />
                <div className="absolute left-[30px] top-[28px] h-8 w-3 -rotate-12 bg-[#f6d6bf]" />
                <div className="absolute left-[22px] top-5 h-8 w-2 bg-[#f8e6dc]" />
                <div className="absolute right-6 top-3 h-10 w-px rotate-12 bg-[#7e5c69]" />
                <div
                  className="absolute right-1 top-0 h-12 w-24 rounded-t-full border-b border-[#c97b8b]"
                  style={{
                    background:
                      'repeating-conic-gradient(from 200deg, #f8c8d3 0deg 16deg, #fff1f4 16deg 28deg)',
                    clipPath: 'ellipse(50% 48% at 50% 100%)',
                  }}
                />
                <div className="absolute right-11 top-9 h-3 w-8 rounded-b-full border-b border-[#7e5c69]" />
                <div className="absolute left-2 top-2 h-1 w-16 rounded-full bg-white/55" />
                <div className="absolute left-14 top-11 h-1 w-14 rounded-full bg-white/45" />
              </div>
            </div>

            <span
              className="absolute bottom-5 left-5 flex h-14 w-14 items-center justify-center rounded-full shadow-sm"
              style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: '#7352bb' }}
            >
              <FileText className="h-7 w-7" aria-hidden="true" />
            </span>
          </div>
          <div className="p-6">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              {text.textKicker}
            </p>
            <h2
              className={cn(
                'mt-2 text-3xl font-semibold',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {text.textTitle}
            </h2>
            <p
              className={cn(
                'mt-3 text-sm leading-6',
                isNight ? 'text-white/68' : 'text-[#746f7d]',
              )}
            >
              {text.textDescription}
            </p>
          </div>
        </button>
      </div>
    );
  }

  function renderCreatorDashboard() {
    const stats = [
      { label: text.statPublished, value: noteCounts.published, icon: Send },
      { label: text.statDrafts, value: noteCounts.draft, icon: FileText },
      { label: text.statArchived, value: noteCounts.archived, icon: Archive },
      { label: text.statViews, value: totalViews, icon: Eye },
      { label: text.statLikes, value: totalLikes, icon: Heart },
      {
        label: text.statUpdated,
        value: recentlyUpdatedPost ? formatDate(recentlyUpdatedPost.updated_at) : '-',
        icon: ShieldCheck,
      },
    ];

    return (
      <section
        className={cn(
          'mt-8 rounded-[8px] border p-6',
          isNight ? 'border-white/12 bg-white/8' : 'border-[#e5ddec] bg-white/58',
        )}
      >
        <div className="flex items-start justify-between gap-5">
          <div>
            <h2
              className={cn(
                'text-2xl font-semibold',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {text.dashboardTitle}
            </h2>
            <p className={cn('mt-2 text-sm', isNight ? 'text-white/68' : 'text-[#746f7d]')}>
              {text.dashboardDescription}
            </p>
          </div>
          {myPostsQuery.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#7d5cc6]" aria-hidden="true" />
          ) : null}
        </div>

        {!isSignedIn ? (
          <div
            className={cn(
              'mt-5 rounded-[8px] border border-dashed p-5 text-sm',
              isNight
                ? 'border-white/16 bg-black/12 text-white/62'
                : 'border-[#d9cdec] bg-white/55 text-[#8a8493]',
            )}
          >
            {text.dashboardEmpty}
          </div>
        ) : myPostsQuery.isError ? (
          <div className="mt-5">
            <ErrorState
              title="Creator stats are unavailable"
              message={getApiErrorMessage(myPostsQuery.error)}
            />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 md:grid-cols-3 gap-3">
            {stats.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={cn(
                    'rounded-[8px] border p-4',
                    isNight ? 'border-white/12 bg-black/14' : 'border-[#eadff0] bg-white/70',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={cn('text-sm', isNight ? 'text-white/62' : 'text-[#82788f]')}>
                      {item.label}
                    </span>
                    <Icon className="h-4 w-4 text-[#9b8ab9]" aria-hidden="true" />
                  </div>
                  <p
                    className={cn(
                      'mt-3 truncate text-2xl font-semibold',
                      isNight ? 'text-white' : 'text-[#2f2938]',
                    )}
                  >
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  function renderManagedPostRow(post: ManagedPost) {
    const cover = post.cover_image ?? templateImage;
    const canArchive = post.status !== 'archived';
    const isArchivedPost = post.status === 'archived';

    return (
      <article
        key={post.id}
        className={cn(
          'grid grid-cols-1 sm:grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-4 rounded-[8px] border p-3',
          isNight ? 'border-white/12 bg-white/8' : 'border-[#e5ddec] bg-white/68',
        )}
      >
        <img
          src={cover}
          alt={post.title || text.noteUntitled}
          className="h-20 w-24 rounded-[8px] object-cover"
        />
        <div className="min-w-0">
          <h3
            className={cn(
              'truncate text-base font-semibold',
              isNight ? 'text-white' : 'text-[#2f2938]',
            )}
          >
            {post.title || text.noteUntitled}
          </h3>
          <p className={cn('mt-1 line-clamp-1 text-sm', isNight ? 'text-white/62' : 'text-[#746f7d]')}>
            {post.excerpt || text.noteNoExcerpt}
          </p>
          <div className="mt-3 flex items-center gap-4 text-xs text-[#9b8ab9]">
            <span>{formatDate(post.updated_at)}</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {post.view_count}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              {post.like_count}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSavedMessage(text.editPending);
              router.push(`/posts/${post.slug}/edit`);
            }}
            className="inline-flex h-9 items-center rounded-full border border-[#d7cbe7] bg-white/70 px-3 text-xs font-medium text-[#5d4d76] transition hover:border-[#bba8d9]"
          >
            <PencilLine className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {text.edit}
          </button>
          <button
            type="button"
            onClick={() =>
              isArchivedPost
                ? publishMutation.mutate(post.slug)
                : archiveMutation.mutate(post.slug)
            }
            disabled={
              isArchivedPost
                ? publishMutation.isPending
                : !canArchive || archiveMutation.isPending
            }
            className="inline-flex h-9 items-center rounded-full border border-[#d7cbe7] bg-white/70 px-3 text-xs font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isArchivedPost ? (
              <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Archive className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isArchivedPost ? text.restorePublish : text.archive}
          </button>
          <button
            type="button"
            onClick={() => setSavedMessage(text.permissionPending)}
            className="inline-flex h-9 items-center rounded-full border border-[#d7cbe7] bg-white/70 px-3 text-xs font-medium text-[#5d4d76] transition hover:border-[#bba8d9]"
          >
            <LockKeyhole className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {text.permissions}
          </button>
        </div>
      </article>
    );
  }

  function renderNotesManagement() {
    const tabs = [
      { status: 'published' as PostStatus, label: text.tabPublished },
      { status: 'draft' as PostStatus, label: text.tabDrafts },
      { status: 'archived' as PostStatus, label: text.tabArchived },
    ];

    return (
      <section>
        <div className="flex items-start justify-between gap-5">
          <div>
            <h2
              className={cn(
                'text-3xl font-semibold',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {text.notesTitle}
            </h2>
            <p className={cn('mt-2 text-sm', isNight ? 'text-white/68' : 'text-[#746f7d]')}>
              {text.notesDescription}
            </p>
          </div>
          {myPostsQuery.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#7d5cc6]" aria-hidden="true" />
          ) : null}
        </div>

        <div
          className={cn(
            'mt-6 flex gap-2 rounded-[8px] p-1',
            isNight ? 'bg-black/18' : 'bg-white/62',
          )}
        >
          {tabs.map((tab) => (
            <button
              key={tab.status}
              type="button"
              onClick={() => setNoteStatus(tab.status)}
              className={cn(
                'h-10 rounded-[7px] px-4 text-sm font-medium transition',
                noteStatus === tab.status
                  ? 'bg-[#7d5cc6] text-white'
                  : isNight
                    ? 'text-white/70 hover:bg-white/10 hover:text-white'
                    : 'text-[#625a70] hover:bg-white',
              )}
            >
              {tab.label} ({noteCounts[tab.status]})
            </button>
          ))}
        </div>

        {!isSignedIn ? (
          <div
            className={cn(
              'mt-6 rounded-[8px] border border-dashed p-8 text-sm',
              isNight
                ? 'border-white/16 bg-black/12 text-white/62'
                : 'border-[#d9cdec] bg-white/55 text-[#8a8493]',
            )}
          >
            {text.signInRequired}
          </div>
        ) : myPostsQuery.isError ? (
          <div className="mt-6">
            <ErrorState
              title="Posts are unavailable"
              message={getApiErrorMessage(myPostsQuery.error)}
            />
          </div>
        ) : visibleManagedPosts.length ? (
          <div className="mt-6 space-y-3">
            {visibleManagedPosts.map(renderManagedPostRow)}
          </div>
        ) : (
          <div
            className={cn(
              'mt-6 rounded-[8px] border border-dashed p-8 text-sm',
              isNight
                ? 'border-white/16 bg-black/12 text-white/62'
                : 'border-[#d9cdec] bg-white/55 text-[#8a8493]',
            )}
          >
            {text.emptyNotes}
          </div>
        )}
      </section>
    );
  }

  function renderAnalyticsPlaceholder() {
    return (
      <section>
        <h2
          className={cn(
            'text-3xl font-semibold',
            isNight ? 'text-white' : 'text-[#2f2938]',
          )}
          style={language === 'zh' ? { fontFamily: brandFont } : undefined}
        >
          {text.analyticsTitle}
        </h2>
        <div
          className={cn(
            'mt-6 flex min-h-[420px] flex-col items-center justify-center rounded-[8px] border border-dashed px-4 md:px-10 text-center',
            isNight
              ? 'border-white/18 bg-black/14 text-white/64'
              : 'border-[#d9cdec] bg-white/55 text-[#8a8493]',
          )}
        >
          <BarChart3 className="mb-5 h-12 w-12 text-[#9b8ab9]" aria-hidden="true" />
          <h3
            className={cn(
              'text-2xl font-semibold',
              isNight ? 'text-white' : 'text-[#2f2938]',
            )}
          >
            {text.analyticsPlaceholderTitle}
          </h3>
          <p className="mt-3 max-w-xl text-sm leading-6">
            {text.analyticsPlaceholderDescription}
          </p>
        </div>
      </section>
    );
  }

  if (isEditing) {
    const showLongformEdit =
      composeMode === 'text' &&
      isSignedIn &&
      !isCheckingAuth &&
      !editPostQuery.isLoading &&
      !editPostQuery.isError;

    if (showLongformEdit) {
      if (longformPreviewOpen) return renderLongformPreviewPage();

      return (
        <main
          className={cn(
            'mx-auto grid xl:min-w-[1024px] max-w-[1840px] grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 lg:gap-7 px-4 md:px-8 py-6 md:py-8 2xl:grid-cols-[1fr_3fr_1fr]',
            isNight ? 'glint-night-page glint-longform-page text-white' : '',
          )}
          style={pageStyle}
        >
          <section className="min-w-0 2xl:col-start-2">
            <div className="mb-5 flex items-center justify-between gap-5">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
                  {text.textKicker}
                </p>
                <h1
                  className={cn(
                    'mt-2 text-4xl font-semibold tracking-normal',
                    isNight ? 'text-white' : 'text-[#2f2938]',
                  )}
                  style={language === 'zh' ? { fontFamily: brandFont } : undefined}
                >
                  {text.textTitle}
                </h1>
              </div>
              {renderSaveButtons(true, { previewInsteadOfDraft: true })}
            </div>

            {renderStatusMessages()}

            <div className="glint-panel rounded-[8px] p-7">
              {renderLongformToolbar()}

              <div className="mx-auto max-w-4xl">
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value.slice(0, 120))}
                  className="w-full border-none bg-transparent text-5xl font-semibold tracking-normal text-[#2f2938] outline-none placeholder:text-[#b8afc5]"
                  placeholder="Untitled story"
                />
                <textarea
                  value={excerpt}
                  onChange={(event) => setExcerpt(event.target.value)}
                  rows={2}
                  className="mt-5 w-full resize-none border-none bg-transparent text-xl leading-8 text-[#746f7d] outline-none placeholder:text-[#b8afc5]"
                  placeholder="Add a quiet subtitle or excerpt..."
                />
                {renderLongformContentTextarea()}
              </div>
            </div>
          </section>

          <aside className="space-y-5 2xl:col-start-3">
            <section className="glint-panel rounded-[8px] p-6">
              <div>
                <h2 className="text-lg font-semibold text-[#2f2938]">Outline</h2>
                <p className="text-sm text-[#8a8493]">Document outline and cover</p>
              </div>

              <div className="mt-5 border-t border-[#e7e0ef] pt-5">
                <h3 className="text-sm font-semibold text-[#514164]">Table of contents</h3>
                {tableOfContents.length ? (
                  <div className="mt-3 space-y-2">
                    {tableOfContents.map((item, index) => (
                      <p
                        key={`${item.title}-${index}`}
                        className={cn(
                          'truncate text-sm text-[#625a70]',
                          item.depth === 2 ? 'pl-3' : item.depth === 3 ? 'pl-6' : '',
                        )}
                      >
                        {item.title}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-4 text-sm leading-6 text-[#8a8493]">
                    Markdown headings will appear here.
                  </p>
                )}
              </div>

              {renderLongformCoverPanel()}

              <div className="mt-5 border-t border-[#e7e0ef] pt-5">
                {renderMetadataControls()}
              </div>
            </section>

            {renderAccountPanel()}
          </aside>
        </main>
      );
    }

    return renderEditPostPage();
  }

  if (composeMode === 'choose') {
    return (
      <main
        className={cn(
          'mx-auto grid xl:min-w-[1024px] max-w-[1740px] grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 lg:gap-7 px-4 md:px-8 py-6 md:py-10',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        <aside className="sticky top-28 flex min-h-[calc(100vh-8rem)] flex-col gap-5 self-start">
          {renderWorkspaceMenu()}
          <div className="mt-auto">{renderSettingsMenu()}</div>
        </aside>

        <section
          className={cn(
            'glint-panel overflow-hidden rounded-[8px] p-10',
            isNight ? 'border-white/12 bg-[#15111f]/72' : '',
          )}
        >
          <div className="max-w-3xl">
            <h1
              className={cn(
                'text-5xl font-semibold tracking-normal',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {text.platformTitle}
            </h1>
            <p
              className={cn(
                'mt-4 max-w-2xl text-base leading-7',
                isNight ? 'text-white/72' : 'text-[#746f7d]',
              )}
            >
              {text.platformDescription}
            </p>
          </div>

          {savedMessage ? (
            <div className="mt-6 rounded-[8px] border border-[#dcebdc] bg-[#f7fff8] px-4 py-3 text-sm text-[#4f7a58]">
              {savedMessage}
            </div>
          ) : null}

          {archiveMutation.isError ? (
            <div className="mt-6">
              <ErrorState
                title="Post could not be archived"
                message={getApiErrorMessage(archiveMutation.error)}
              />
            </div>
          ) : null}

          {publishMutation.isError ? (
            <div className="mt-6">
              <ErrorState
                title="Post could not be published"
                message={getApiErrorMessage(publishMutation.error)}
              />
            </div>
          ) : null}

          <div className="mt-10">
            {workspaceView === 'home' ? (
              <>
                {renderCreationChoices()}
                {renderCreatorDashboard()}
              </>
            ) : workspaceView === 'notes' ? (
              renderNotesManagement()
            ) : (
              renderAnalyticsPlaceholder()
            )}
          </div>
        </section>
      </main>
    );
  }

  if (composeMode === 'media') {
    return (
      <main
        className={cn(
          'mx-auto grid xl:min-w-[1024px] max-w-[1800px] grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 lg:gap-7 px-4 md:px-8 py-6 md:py-8 2xl:grid-cols-[1fr_3fr_1fr]',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        <section className="contents">
          <div className="mb-5 flex items-center justify-between gap-5 2xl:col-start-2">
            <div>
              <button
                type="button"
                onClick={returnToPlatform}
                className="mb-4 text-sm font-medium text-[#7352bb]"
              >
                {text.backToPostType}
              </button>
              <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
                {text.mediaKicker}
              </p>
              <h1
                className={cn(
                  'mt-2 text-4xl font-semibold tracking-normal',
                  isNight ? 'text-white' : 'text-[#2f2938]',
                )}
                style={language === 'zh' ? { fontFamily: brandFont } : undefined}
              >
                {text.mediaTitle}
              </h1>
            </div>
            {renderSaveButtons(true)}
          </div>

          <div className="2xl:col-start-2">{renderStatusMessages()}</div>

          <div className="col-span-1 lg:col-span-2 grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 lg:gap-7 2xl:col-span-3 2xl:grid-cols-[1fr_3fr_1fr]">
            <div className="hidden 2xl:block" aria-hidden="true" />
            <div className="space-y-5">
              <section className="glint-panel rounded-[8px] p-5">
                <div className="relative min-h-[460px] overflow-hidden rounded-[8px] border border-dashed border-[#cdbde3] bg-white/58">
                  {activeMedia ? (
                    <>
                      {isVideoMedia(activeMedia) ? (
                        <video
                          src={activeMedia.previewUrl}
                          className="h-[460px] w-full bg-black object-contain"
                          controls
                        />
                      ) : (
                        <img
                          src={activeMedia.previewUrl}
                          alt={activeMedia.name}
                          className="h-[460px] w-full object-contain"
                        />
                      )}
                      <div className="absolute left-5 top-5 rounded-full bg-white/86 px-3 py-1 text-xs font-medium text-[#514164] shadow-sm">
                        {activeMediaIndex + 1} / {galleryMedia.length}
                      </div>
                      <button
                        type="button"
                        onClick={showPreviousMedia}
                        disabled={galleryMedia.length <= 1}
                        className="absolute left-5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/86 text-[#514164] shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label="Previous media"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={showNextMedia}
                        disabled={galleryMedia.length <= 1}
                        className="absolute right-5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/86 text-[#514164] shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label="Next media"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <div className="flex h-[460px] flex-col items-center justify-center px-8 text-center text-[#8a8493]">
                      <UploadCloud className="mb-5 h-12 w-12 text-[#7d5cc6]" aria-hidden="true" />
                      <h2 className="text-2xl font-semibold text-[#514164]">
                        Drop your media here
                      </h2>
                      <p className="mt-2 max-w-md text-sm leading-6">
                        Upload images or videos. They will appear below as a sortable
                        sequence and in this preview carousel.
                      </p>
                    </div>
                  )}
                  <label className="absolute bottom-5 right-5 inline-flex h-10 cursor-pointer items-center rounded-full bg-[#7d5cc6] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6d4db6]">
                    <UploadCloud className="mr-2 h-4 w-4" aria-hidden="true" />
                    Upload
                    <input
                      type="file"
                      multiple
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onInput={handleMediaInputChange}
                      onChange={handleMediaInputChange}
                      aria-label="Upload images or videos"
                    />
                  </label>
                </div>
              </section>

              <section className="glint-panel rounded-[8px] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-[#2f2938]">Media sequence</h2>
                    <p className="text-sm text-[#8a8493]">
                      {galleryMedia.length ? `${galleryMedia.length} items uploaded` : 'No media yet'}
                    </p>
                  </div>
                  <label className="relative inline-flex h-10 cursor-pointer items-center rounded-full bg-[#7d5cc6] px-4 text-sm font-semibold text-white">
                    <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                    Add media
                    <input
                      type="file"
                      multiple
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onInput={handleMediaInputChange}
                      onChange={handleMediaInputChange}
                    />
                  </label>
                </div>
                {galleryMedia.length ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {galleryMedia.map(renderMediaThumb)}
                  </div>
                ) : (
                  <div className="rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-6 text-sm leading-6 text-[#8a8493]">
                    Your selected images and videos will be shown here.
                  </div>
                )}
              </section>
            </div>

            <aside className="space-y-5">
              <section className="glint-panel rounded-[8px] p-6">
                {renderMetadataControls()}

                <div className="mt-5">
                  <span className="mb-2 block text-sm font-medium text-[#514164]">
                    Cover
                  </span>
                  {readyImageMedia.length ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {readyImageMedia.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (!item.media) return;
                            setCoverMediaId(item.media.id);
                            setSavedMessage(text.coverSelected);
                          }}
                          className={cn(
                            'relative h-20 overflow-hidden rounded-[8px] border bg-white',
                            item.media?.id === coverMediaId
                              ? 'border-[#9f7ed2] ring-2 ring-[#decff4]'
                              : 'border-[#e5ddec]',
                          )}
                        >
                          <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
                          {item.media?.id === coverMediaId ? (
                            <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#a27617]">
                              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            </span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-4 text-sm leading-6 text-[#8a8493]">
                      Upload an image to choose a cover.
                    </p>
                  )}
                </div>

                <label className="mt-5 block">
                  <span className="mb-2 block text-sm font-medium text-[#514164]">
                    Thought
                  </span>
                  <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    rows={8}
                    className="w-full resize-none rounded-[8px] border border-[#ddd4e7] bg-white/76 p-4 text-sm leading-6 text-[#403849] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                    placeholder="Write a note for this media post..."
                  />
                </label>
              </section>

              {renderAccountPanel()}
            </aside>
          </div>
        </section>
      </main>
    );
  }

  if (longformPreviewOpen) return renderLongformPreviewPage();

  return (
    <main
      className={cn(
        'mx-auto grid xl:min-w-[1024px] max-w-[1840px] grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 lg:gap-7 px-4 md:px-8 py-6 md:py-8 2xl:grid-cols-[1fr_3fr_1fr]',
        isNight ? 'glint-night-page glint-longform-page text-white' : '',
      )}
      style={pageStyle}
    >
      <section className="min-w-0 2xl:col-start-2">
        <div className="mb-5 flex items-center justify-between gap-5">
          <div>
            <button
              type="button"
              onClick={returnToPlatform}
              className="mb-4 text-sm font-medium text-[#7352bb]"
            >
              {text.backToPostType}
            </button>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              {text.textKicker}
            </p>
            <h1
              className={cn(
                'mt-2 text-4xl font-semibold tracking-normal',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {text.textTitle}
            </h1>
          </div>
          {renderSaveButtons(true, { previewInsteadOfDraft: true })}
        </div>

        {renderStatusMessages()}

        <div className="glint-panel rounded-[8px] p-7">
          {renderLongformToolbar()}

          <div className="mx-auto max-w-4xl">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value.slice(0, 120))}
              className="w-full border-none bg-transparent text-5xl font-semibold tracking-normal text-[#2f2938] outline-none placeholder:text-[#b8afc5]"
              placeholder="Untitled story"
            />
            <textarea
              value={excerpt}
              onChange={(event) => setExcerpt(event.target.value)}
              rows={2}
              className="mt-5 w-full resize-none border-none bg-transparent text-xl leading-8 text-[#746f7d] outline-none placeholder:text-[#b8afc5]"
              placeholder="Add a quiet subtitle or excerpt..."
            />
            {renderLongformContentTextarea()}
          </div>
        </div>
      </section>

      <aside className="space-y-5 2xl:col-start-3">
        <section className="glint-panel rounded-[8px] p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#2f2938]">Outline</h2>
            <p className="text-sm text-[#8a8493]">Document outline and cover</p>
          </div>

          <div className="mt-5 border-t border-[#e7e0ef] pt-5">
            <h3 className="text-sm font-semibold text-[#514164]">Table of contents</h3>
            {tableOfContents.length ? (
              <div className="mt-3 space-y-2">
                {tableOfContents.map((item, index) => (
                  <p
                    key={`${item.title}-${index}`}
                    className={cn(
                      'truncate text-sm text-[#625a70]',
                      item.depth === 2 ? 'pl-3' : item.depth === 3 ? 'pl-6' : '',
                    )}
                  >
                    {item.title}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 p-4 text-sm leading-6 text-[#8a8493]">
                Markdown headings will appear here.
              </p>
            )}
          </div>

          {renderLongformCoverPanel()}

          <div className="mt-5 border-t border-[#e7e0ef] pt-5">
            {renderMetadataControls()}
          </div>
        </section>

        {galleryMedia.length ? (
          <section className="glint-panel rounded-[8px] p-6">
            <h2 className="text-lg font-semibold text-[#2f2938]">Media library</h2>
            <div className="mt-4 space-y-3">
              {galleryMedia.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-[8px] border border-[#e5ddec] bg-white/66 p-2"
                >
                  <button
                    type="button"
                    onClick={() => setActiveMediaIndex(index)}
                    className="h-14 w-16 overflow-hidden rounded-[8px] bg-[#f1edf6]"
                  >
                    {isVideoMedia(item) ? (
                      <video src={item.previewUrl} className="h-full w-full object-cover" muted />
                    ) : (
                      <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#514b5a]">{item.name}</p>
                    <p className="text-[11px] text-[#9a93a3]">{item.status}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      insertMediaMarkdown(item, {
                        atCursor: true,
                        size: longformMediaSize,
                      })
                    }
                    disabled={item.status !== 'ready' || !item.remoteUrl}
                    className="h-8 rounded-full border border-[#d7cbe7] px-3 text-xs font-medium text-[#7352bb] transition hover:bg-[#eee7f8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {renderAccountPanel()}
      </aside>
    </main>
  );
}
