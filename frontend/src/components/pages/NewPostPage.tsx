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
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  clearAuthTokens,
  archivePost,
  createPost,
  deleteGeneration,
  generateContent,
  getApiErrorMessage,
  getBestMediaUrl,
  getCategories,
  getCurrentUser,
  getGenerationHistory,
  getMyPosts,
  getStoredAccessToken,
  getTags,
  loginUser,
  registerUser,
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
const mediaFormats = ['Image', 'Video', 'Text', 'Sticker'];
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
    permissions: '权限设置',
    noteUntitled: '未命名作品',
    noteNoExcerpt: '还没有简介。',
    emptyNotes: '这里暂时没有对应状态的帖子。',
    archiveSuccess: '帖子已归档。',
    editPending: '编辑页会接入 /posts/[slug]/edit。',
    permissionPending: '权限设置等待契约补齐。',
    analyticsTitle: '数据看板',
    analyticsPlaceholderTitle: '数据统计稍后接入',
    analyticsPlaceholderDescription:
      '这里会展示阅读、收藏、互动趋势和内容表现，当前先保留占位。',
    mediaKicker: 'Media post',
    mediaTitle: '发布图文视频',
    mediaDescription:
      '上传多张图片或视频，预览前后顺序，再补充标题、标签、分类、封面和正文说明。',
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
    signInRequired: '登录后可以上传媒体、生成草稿或保存文章。',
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
    permissions: 'Permissions',
    noteUntitled: 'Untitled post',
    noteNoExcerpt: 'No excerpt yet.',
    emptyNotes: 'No posts in this state yet.',
    archiveSuccess: 'Post archived.',
    editPending: 'The edit page will use /posts/[slug]/edit.',
    permissionPending: 'Permissions are waiting for the contract.',
    analyticsTitle: 'Analytics',
    analyticsPlaceholderTitle: 'Analytics coming next',
    analyticsPlaceholderDescription:
      'Reading, saves, engagement trends, and content performance will appear here. This is a placeholder for now.',
    mediaKicker: 'Media post',
    mediaTitle: 'Media post',
    mediaDescription:
      'Upload multiple images or videos, review them with previous and next controls, then publish with title, tags, category, cover, and notes.',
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
    signInRequired: 'Sign in before uploading media, generating drafts, or saving posts.',
  },
};

type AuthMode = 'sign-in' | 'register';
type ComposeMode = 'choose' | 'media' | 'text';
type WorkspaceView = 'home' | 'notes' | 'analytics';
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

function composeModeFromSearch(search: string): ComposeMode {
  const mode = new URLSearchParams(search).get('mode');
  return mode === 'media' || mode === 'text' ? mode : 'choose';
}

export function NewPostPage() {
  const queryClient = useQueryClient();
  const { language, template, theme } = useLanguage();
  const text = copy[language];
  const isNight = theme === 'night';
  const templateImage = getTemplateImage(template);
  const pageStyle = {
    backgroundImage: `${
      isNight
        ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.94), rgba(24, 18, 35, 0.86))'
        : 'linear-gradient(90deg, rgba(251, 249, 253, 0.7), rgba(255, 255, 255, 0.54))'
    }, url(${templateImage})`,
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
  const [categoryId, setCategoryId] = useState<number | null>(null);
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
  const [hasToken, setHasToken] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [authEmail, setAuthEmail] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authVersion, setAuthVersion] = useState(0);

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

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const tagsQuery = useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
  });

  const currentUserQuery = useQuery({
    queryKey: ['current-user', authVersion],
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
  });
  const isSignedIn = Boolean(currentUserQuery.data);
  const isCheckingAuth = hasToken && currentUserQuery.isLoading;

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

  const selectedTags = useMemo(
    () => (tagsQuery.data ?? []).filter((tag) => tagIds.includes(tag.id)),
    [tagIds, tagsQuery.data],
  );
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
  const coverPreview = coverMedia?.remoteUrl ?? coverMedia?.previewUrl ?? null;
  const readyImageMedia = galleryMedia.filter(
    (item) => item.status === 'ready' && item.media?.media_type === 'image',
  );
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

  const createMutation = useMutation({
    mutationFn: (status: 'draft' | 'published') =>
      createPost({
        title: title.trim(),
        content: buildPostContent(),
        excerpt: excerpt.trim() || undefined,
        cover_media_id: coverMediaId,
        category_id: categoryId,
        tag_ids: tagIds,
        status,
      }),
    onSuccess: (_post, status) => {
      setSavedMessage(status === 'published' ? text.published : text.draftSaved);
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['my-posts'] });
      returnToPlatform();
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
    window.history.pushState({ composeMode: mode }, '', `/posts/new?mode=${mode}`);
    setComposeMode(mode);
  }

  function returnToPlatform() {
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
    return item.fileType.startsWith('video/') || item.media?.media_type === 'video';
  }

  function markdownForMedia(item: UploadedMedia) {
    if (!item.remoteUrl) return '';
    const label = markdownAltText(item.name);

    if (isVideoMedia(item)) {
      return `[${label}](${item.remoteUrl})`;
    }

    return `![${label}](${item.remoteUrl})`;
  }

  function insertMediaMarkdown(item: UploadedMedia) {
    const markdown = markdownForMedia(item);
    if (!markdown) return;

    setContent((current) => (current ? `${current}\n\n${markdown}` : markdown));
  }

  function buildPostContent() {
    const trimmed = content.trim();

    if (composeMode !== 'media') {
      return trimmed;
    }

    const mediaBlocks = galleryMedia
      .filter((item) => item.status === 'ready' && item.remoteUrl)
      .map(markdownForMedia)
      .filter(Boolean);

    return [trimmed, ...mediaBlocks].filter(Boolean).join('\n\n');
  }

  function canSubmit() {
    return (
      composeMode !== 'choose' &&
      isSignedIn &&
      title.trim().length > 0 &&
      buildPostContent().length > 0
    );
  }

  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavedMessage(null);
    authMutation.mutate();
  }

  function resetAuthFeedback() {
    if (authMutation.isError || authMutation.isSuccess) {
      authMutation.reset();
    }
  }

  function changeAuthMode(mode: AuthMode) {
    resetAuthFeedback();
    setSavedMessage(null);
    setAuthMode(mode);
  }

  function signOut() {
    clearAuthTokens();
    setHasToken(false);
    setAuthVersion((version) => version + 1);
    setSavedMessage(text.signedOut);
    queryClient.removeQueries({ queryKey: ['current-user'] });
    queryClient.removeQueries({ queryKey: ['generation-history'] });
    queryClient.removeQueries({ queryKey: ['my-posts'] });
  }

  function handleSubmit(status: 'draft' | 'published') {
    setSavedMessage(null);
    createMutation.reset();
    createMutation.mutate(status);
  }

  function updateGalleryMedia(id: string, patch: Partial<UploadedMedia>) {
    setGalleryMedia((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function removeGalleryMedia(id: string) {
    const item = galleryMedia.find((media) => media.id === id);
    if (item) {
      URL.revokeObjectURL(item.previewUrl);
    }

    setGalleryMedia((items) => items.filter((media) => media.id !== id));
    if (item?.media?.id === coverMediaId) {
      setCoverMediaId(null);
    }
  }

  async function uploadGalleryMedia(files: FileList | null) {
    if (!files?.length) return;

    const selectedFiles = Array.from(files).filter(
      (file) => file.type.startsWith('image/') || file.type.startsWith('video/'),
    );
    if (!selectedFiles.length) return;

    const startIndex = galleryMedia.length;
    const queuedItems = selectedFiles.map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setGalleryMedia((items) => [
      ...items,
      ...queuedItems.map(({ id, file, previewUrl }) => ({
        id,
        name: file.name,
        previewUrl,
        remoteUrl: null,
        fileType: file.type,
        media: null,
        status: 'uploading' as const,
      })),
    ]);
    setActiveMediaIndex(startIndex);

    for (const item of queuedItems) {
      try {
        const media = await uploadMediaFile(item.file);
        const remoteUrl = getBestMediaUrl(media);
        updateGalleryMedia(item.id, {
          media,
          remoteUrl,
          status: 'ready',
        });
        if (media.media_type === 'image') {
          setCoverMediaId((current) => current ?? media.id);
        }
        setSavedMessage(text.mediaUploaded);
      } catch (error) {
        updateGalleryMedia(item.id, {
          status: 'failed',
          error: getApiErrorMessage(error),
        });
      }
    }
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

  function renderSaveButtons(compact = false) {
    return (
      <div className={cn('flex items-center gap-3', compact ? 'justify-end' : '')}>
        <button
          type="button"
          onClick={() => handleSubmit('draft')}
          disabled={!canSubmit() || createMutation.isPending}
          className="inline-flex h-11 items-center rounded-full border border-[#d7cbe7] bg-white/76 px-5 text-sm font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="mr-2 h-4 w-4" aria-hidden="true" />
          {text.saveDraft}
        </button>
        <button
          type="button"
          onClick={() => handleSubmit('published')}
          disabled={!canSubmit() || createMutation.isPending}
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

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-[#514164]">Category</span>
          <div className="relative">
            <select
              value={categoryId ?? ''}
              onChange={(event) =>
                setCategoryId(event.target.value ? Number(event.target.value) : null)
              }
              className="h-12 w-full appearance-none rounded-[8px] border border-[#ddd4e7] bg-white/76 px-4 text-sm text-[#403849] outline-none focus:border-[#a88bd1]"
            >
              <option value="">None</option>
              {(categoriesQuery.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-3.5 h-5 w-5 text-[#8a8493]"
              aria-hidden="true"
            />
          </div>
        </label>

        <div>
          <div className="mb-2 text-sm font-medium text-[#514164]">Tags</div>
          {tagsQuery.isLoading ? (
            <LoadingState label="Loading tags" />
          ) : tagsQuery.isError ? (
            <ErrorState
              title="Tags are unavailable"
              message={getApiErrorMessage(tagsQuery.error)}
            />
          ) : tagsQuery.data?.length ? (
            <div className="flex flex-wrap gap-2">
              {tagsQuery.data.map((tag) => {
                const selected = tagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs transition',
                      selected
                        ? 'border-[#bba8d9] bg-[#eee7f8] text-[#7352bb]'
                        : 'border-[#ded4ea] bg-white/60 text-[#6d647a] hover:border-[#c3b1de]',
                    )}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm leading-6 text-[#8a8493]">No tags available.</p>
          )}
          {selectedTags.length ? (
            <p className="mt-3 text-xs text-[#8a8493]">
              Selected: {selectedTags.map((tag) => tag.name).join(', ')}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  function renderAccountPanel() {
    return (
      <section className="glint-panel rounded-[8px] p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eee7f8] text-[#7352bb]">
            <UserRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[#2f2938]">Account</h2>
            <p className="text-sm text-[#8a8493]">
              {isSignedIn ? currentUserQuery.data?.email : 'Required for posting.'}
            </p>
          </div>
        </div>

        {isSignedIn ? (
          <div>
            <p className="text-sm font-medium text-[#514164]">
              Signed in as {currentUserQuery.data?.username}
            </p>
            <button
              type="button"
              onClick={signOut}
              className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-full border border-[#d7cbe7] bg-white/70 text-sm font-medium text-[#5d4d76] transition hover:border-[#bba8d9]"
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
          <form onSubmit={submitAuth} className="space-y-3">
            <div className="grid grid-cols-2 gap-2 rounded-[8px] bg-white/55 p-1">
              {(['register', 'sign-in'] as AuthMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => changeAuthMode(mode)}
                  className={cn(
                    'h-9 rounded-[7px] text-xs font-medium transition',
                    authMode === mode
                      ? 'bg-[#7d5cc6] text-white'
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
              className="h-10 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-3 text-sm outline-none focus:border-[#a88bd1]"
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
                className="h-10 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-3 text-sm outline-none focus:border-[#a88bd1]"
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
              className="h-10 w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-3 text-sm outline-none focus:border-[#a88bd1]"
              placeholder="Password"
              autoComplete={authMode === 'sign-in' ? 'current-password' : 'new-password'}
              minLength={authMode === 'register' ? 10 : undefined}
              required
            />
            {authMode === 'register' ? (
              <p className="text-xs leading-5 text-[#8a8493]">
                Use at least 10 characters. Avoid common or numeric-only passwords.
              </p>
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
              <p className="text-xs text-[#8a8493]">Checking session...</p>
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
          isNight ? 'border-white/12 bg-[#15111f]/72' : '',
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
                      ? 'text-white/72 hover:bg-white/10 hover:text-white'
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

  function renderCreationChoices() {
    return (
      <div className="grid grid-cols-2 gap-6">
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
          <div className="relative h-56 bg-[#f8f5fb]">
            <div
              className="absolute inset-0 opacity-80"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, rgba(255,255,255,0.5), rgba(125,92,198,0.14)), url(' +
                  templateImage +
                  ')',
                backgroundPosition: 'center',
                backgroundSize: 'cover',
              }}
            />
            <div className="absolute inset-7 rounded-[8px] border border-[#ddd4e7] bg-white/82 p-5 shadow-sm">
              <div className="mb-4 h-4 w-32 rounded-full bg-[#ded1f7]" />
              <div className="space-y-3">
                <div className="h-3 rounded-full bg-[#ece6f4]" />
                <div className="h-3 w-4/5 rounded-full bg-[#ece6f4]" />
                <div className="h-3 w-11/12 rounded-full bg-[#ece6f4]" />
                <div className="h-28 rounded-[8px] bg-[#f1edf6]" />
              </div>
            </div>
            <span className="absolute bottom-5 left-5 flex h-14 w-14 items-center justify-center rounded-full bg-white/86 text-[#7352bb] shadow-sm">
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
          <div className="mt-5 grid grid-cols-3 gap-3">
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

    return (
      <article
        key={post.id}
        className={cn(
          'grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-4 rounded-[8px] border p-3',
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
            onClick={() => setSavedMessage(text.editPending)}
            className="inline-flex h-9 items-center rounded-full border border-[#d7cbe7] bg-white/70 px-3 text-xs font-medium text-[#5d4d76] transition hover:border-[#bba8d9]"
          >
            <PencilLine className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {text.edit}
          </button>
          <button
            type="button"
            onClick={() => archiveMutation.mutate(post.slug)}
            disabled={!canArchive || archiveMutation.isPending}
            className="inline-flex h-9 items-center rounded-full border border-[#d7cbe7] bg-white/70 px-3 text-xs font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Archive className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {text.archive}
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
            'mt-6 flex min-h-[420px] flex-col items-center justify-center rounded-[8px] border border-dashed px-10 text-center',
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

  if (composeMode === 'choose') {
    return (
      <main
        className={cn(
          'mx-auto grid min-w-[1024px] max-w-[1740px] grid-cols-[280px_minmax(0,1fr)] gap-7 px-8 py-10',
          isNight ? 'text-white' : '',
        )}
        style={pageStyle}
      >
        <aside className="sticky top-28 flex min-h-[calc(100vh-8rem)] flex-col gap-5 self-start">
          {renderWorkspaceMenu()}
          <div className="mt-auto">{renderAccountPanel()}</div>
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
          'mx-auto grid min-w-[1024px] max-w-[1800px] grid-cols-[minmax(0,1fr)_430px] gap-7 px-8 py-8',
          isNight ? 'text-white' : '',
        )}
        style={pageStyle}
      >
        <section className="min-w-0">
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

          {renderStatusMessages()}

          <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-7">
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
                      accept="image/*,video/*"
                      multiple
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onChange={(event) => {
                        uploadGalleryMedia(event.currentTarget.files);
                        event.currentTarget.value = '';
                      }}
                      disabled={!isSignedIn}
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
                      accept="image/*,video/*"
                      multiple
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onChange={(event) => {
                        uploadGalleryMedia(event.currentTarget.files);
                        event.currentTarget.value = '';
                      }}
                      disabled={!isSignedIn}
                    />
                  </label>
                </div>
                {galleryMedia.length ? (
                  <div className="grid grid-cols-3 gap-3">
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
                    <div className="grid grid-cols-3 gap-2">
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

  return (
    <main
      className={cn(
        'mx-auto grid min-w-[1024px] max-w-[1840px] grid-cols-[minmax(0,1fr)_370px] gap-7 px-8 py-8',
        isNight ? 'text-white' : '',
      )}
      style={pageStyle}
    >
      <section className="min-w-0">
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
          {renderSaveButtons(true)}
        </div>

        {renderStatusMessages()}

        <div className="glint-panel rounded-[8px] p-7">
          <div className="mb-6 flex items-center justify-between rounded-[8px] border border-[#e7e0ef] bg-white/66 p-2">
            <div className="flex items-center gap-1">
              {['H1', 'H2', 'B', 'I', 'Link', 'List', 'Quote', 'Code'].map((item) => (
                <button
                  key={item}
                  type="button"
                  className="h-9 rounded-[7px] px-3 text-xs font-medium text-[#625a70] transition hover:bg-[#eee7f8] hover:text-[#7352bb]"
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {mediaFormats.slice(0, 2).map((item) => (
                <label
                  key={item}
                  className="relative inline-flex h-9 cursor-pointer items-center rounded-full border border-[#d7cbe7] bg-white px-3 text-xs font-medium text-[#5d4d76]"
                >
                  {item === 'Image' ? (
                    <ImageIcon className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Video className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {item}
                  <input
                    type="file"
                    accept={item === 'Image' ? 'image/*' : 'video/*'}
                    multiple
                    className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={(event) => {
                      uploadGalleryMedia(event.currentTarget.files);
                      event.currentTarget.value = '';
                    }}
                    disabled={!isSignedIn}
                  />
                </label>
              ))}
            </div>
          </div>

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
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={22}
              className="glint-scrollbar mt-8 w-full resize-y rounded-[8px] border border-transparent bg-white/50 p-6 text-lg leading-9 text-[#3f3949] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#d8cde6] focus:bg-white/76"
              placeholder={'Start writing in Markdown...\n\n## A heading can build the table of contents\n\nYour story begins here.'}
            />
          </div>
        </div>
      </section>

      <aside className="space-y-5">
        <section className="glint-panel rounded-[8px] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#2f2938]">Preview</h2>
              <p className="text-sm text-[#8a8493]">Document outline and cover</p>
            </div>
            <button
              type="button"
              onClick={() => handleSubmit('draft')}
              disabled={!canSubmit() || createMutation.isPending}
              className="h-9 rounded-full border border-[#d7cbe7] bg-white/70 px-4 text-xs font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {text.saveDraft}
            </button>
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

          <div className="mt-5 border-t border-[#e7e0ef] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#514164]">Cover</h3>
              <label className="relative inline-flex h-8 cursor-pointer items-center rounded-full border border-[#d7cbe7] bg-white px-3 text-xs font-medium text-[#5d4d76]">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  onChange={(event) => {
                    uploadGalleryMedia(event.currentTarget.files);
                    event.currentTarget.value = '';
                  }}
                  disabled={!isSignedIn}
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
              <div className="flex h-44 items-center justify-center rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 text-sm text-[#8a8493]">
                No cover selected
              </div>
            )}
            {readyImageMedia.length ? (
              <div className="mt-3 grid grid-cols-4 gap-2">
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
                      'h-14 overflow-hidden rounded-[8px] border',
                      item.media?.id === coverMediaId
                        ? 'border-[#9f7ed2] ring-2 ring-[#decff4]'
                        : 'border-[#e5ddec]',
                    )}
                  >
                    <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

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
                    onClick={() => insertMediaMarkdown(item)}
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
        {renderAssistPanel()}
        {renderHistoryPanel()}
      </aside>
    </main>
  );
}
