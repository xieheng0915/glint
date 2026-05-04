'use client';

import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  GripVertical,
  Hash,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Play,
  Plus,
  Quote,
  Save,
  Send,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  clearAuthTokens,
  createPost,
  deleteGeneration,
  generateContent,
  getApiErrorMessage,
  getBestMediaUrl,
  getCategories,
  getCurrentUser,
  getGenerationHistory,
  getStoredAccessToken,
  getTags,
  loginUser,
  registerUser,
  uploadMediaFile,
  type GenerateContentMode,
  type GenerateContentTone,
  type MediaAsset,
} from '@/lib/api';
import { formatDate } from '@/lib/format';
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
const textTools = [
  { label: 'Text', icon: FileText },
  { label: 'Image', icon: ImageIcon },
  { label: 'Video', icon: Video },
  { label: 'Quote', icon: Quote },
  { label: 'Tag', icon: Hash },
];

type AuthMode = 'sign-in' | 'register';
type ComposeMode = 'choose' | 'media' | 'text';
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

export function NewPostPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [composeMode, setComposeMode] = useState<ComposeMode>('choose');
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

  const selectedTags = useMemo(
    () => (tagsQuery.data ?? []).filter((tag) => tagIds.includes(tag.id)),
    [tagIds, tagsQuery.data],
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
    onSuccess: (post, status) => {
      setSavedMessage(status === 'published' ? 'Published.' : 'Draft saved.');
      queryClient.invalidateQueries({ queryKey: ['posts'] });

      if (status === 'published' && 'slug' in post) {
        router.push(`/posts/${post.slug}`);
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
    },
  });

  function toggleTag(id: number) {
    setTagIds((current) =>
      current.includes(id) ? current.filter((tagId) => tagId !== id) : [...current, id],
    );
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
    setSavedMessage('Signed out.');
    queryClient.removeQueries({ queryKey: ['current-user'] });
    queryClient.removeQueries({ queryKey: ['generation-history'] });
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
        setSavedMessage('Media uploaded.');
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
              setSavedMessage('Cover selected.');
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
          Save draft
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
          Publish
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
            Sign in before uploading media, generating drafts, or saving posts.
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

  if (composeMode === 'choose') {
    return (
      <main className="mx-auto grid min-w-[1024px] max-w-[1600px] grid-cols-[minmax(0,1fr)_380px] gap-8 px-8 py-10">
        <section className="glint-panel overflow-hidden rounded-[8px] p-10">
          <div className="max-w-3xl">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              Create
            </p>
            <h1 className="mt-3 text-5xl font-semibold tracking-normal text-[#2f2938]">
              Start a new post
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#746f7d]">
              Choose the canvas first. Media posts are built around image or video
              sequencing. Long-form posts open a focused Markdown desk.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-6">
            <button
              type="button"
              onClick={() => setComposeMode('media')}
              className="group min-h-[420px] overflow-hidden rounded-[8px] border border-[#e5ddec] bg-white/70 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#bba8d9] hover:shadow-[0_24px_50px_rgba(125,92,198,0.18)]"
            >
              <div className="relative h-56 bg-[#efe8f8]">
                <div
                  className="absolute inset-0 opacity-95"
                  style={{
                    backgroundImage:
                      'linear-gradient(135deg, rgba(125,92,198,0.24), rgba(255,255,255,0.2)), url(/images/mainpage-fuji-sakura.png)',
                    backgroundPosition: 'left bottom',
                    backgroundSize: '980px auto',
                  }}
                />
                <span className="absolute bottom-5 left-5 flex h-14 w-14 items-center justify-center rounded-full bg-white/86 text-[#7352bb] shadow-sm">
                  <ImageIcon className="h-7 w-7" aria-hidden="true" />
                </span>
              </div>
              <div className="p-6">
                <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
                  Media post
                </p>
                <h2 className="mt-2 text-3xl font-semibold text-[#2f2938]">
                  发布图文视频
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#746f7d]">
                  Upload multiple images or videos, review them with previous and next
                  controls, then publish with title, tags, category, cover, and notes.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setComposeMode('text')}
              className="group min-h-[420px] overflow-hidden rounded-[8px] border border-[#e5ddec] bg-white/70 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#bba8d9] hover:shadow-[0_24px_50px_rgba(125,92,198,0.18)]"
            >
              <div className="relative h-56 bg-[#f8f5fb]">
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
                  Long-form
                </p>
                <h2 className="mt-2 text-3xl font-semibold text-[#2f2938]">
                  长文创作
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#746f7d]">
                  Open a Markdown writing desk with document structure, cover, table of
                  contents, and AI writing history ready beside the editor.
                </p>
              </div>
            </button>
          </div>
        </section>

        <aside className="space-y-5">
          {renderAccountPanel()}
          {renderAssistPanel()}
        </aside>
      </main>
    );
  }

  if (composeMode === 'media') {
    return (
      <main className="mx-auto grid min-w-[1024px] max-w-[1800px] grid-cols-[minmax(0,1fr)_430px] gap-7 px-8 py-8">
        <section className="min-w-0">
          <div className="mb-5 flex items-center justify-between gap-5">
            <div>
              <button
                type="button"
                onClick={() => setComposeMode('choose')}
                className="mb-4 text-sm font-medium text-[#7352bb]"
              >
                Back to post type
              </button>
              <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
                Media
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-normal text-[#2f2938]">
                发布随笔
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
                            setSavedMessage('Cover selected.');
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
    <main className="mx-auto grid min-w-[1024px] max-w-[1840px] grid-cols-[96px_minmax(0,1fr)_370px] gap-7 px-8 py-8">
      <aside className="sticky top-28 h-[calc(100vh-8.5rem)]">
        <div className="glint-panel flex h-full flex-col items-center justify-between rounded-[8px] py-5">
          <div className="space-y-4">
            {textTools.map((item, index) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.label === 'Image' || item.label === 'Video') {
                    setComposeMode('media');
                  }
                }}
                className={cn(
                  'flex h-14 w-14 items-center justify-center rounded-[8px] transition',
                  index === 0
                    ? 'bg-[#eee7f8] text-[#7352bb]'
                    : 'text-[#60586e] hover:bg-white/80',
                )}
                aria-label={item.label}
              >
                <item.icon className="h-6 w-6" aria-hidden="true" />
              </button>
            ))}
          </div>
          {savedMessage ? (
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef8f1] text-[#4f9865]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </aside>

      <section className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-5">
          <div>
            <button
              type="button"
              onClick={() => setComposeMode('choose')}
              className="mb-4 text-sm font-medium text-[#7352bb]"
            >
              Back to post type
            </button>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
              Write
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-normal text-[#2f2938]">
              长文创作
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
              className="glint-scrollbar mt-8 w-full resize-y rounded-[8px] border border-transparent bg-white/50 p-6 font-serif text-lg leading-9 text-[#3f3949] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#d8cde6] focus:bg-white/76"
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
              Save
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
                      setSavedMessage('Cover selected.');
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
