'use client';

import {
  Bot,
  CheckCircle2,
  ChevronDown,
  FileText,
  Image,
  Loader2,
  LogOut,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
  UserRound,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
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
type AuthMode = 'sign-in' | 'register';
type UploadedImage = {
  id: string;
  name: string;
  previewUrl: string;
  remoteUrl: string | null;
  media: MediaAsset | null;
  status: 'uploading' | 'ready' | 'failed';
  error?: string;
};

export function NewPostPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<UploadedImage[]>([]);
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

  const uploadMutation = useMutation({
    mutationFn: uploadMediaFile,
    onSuccess: (media: MediaAsset) => {
      setCoverMediaId(media.id);
      const nextPreview = getBestMediaUrl(media);
      setCoverPreview((current) =>
        nextPreview && (nextPreview.startsWith('http') || nextPreview.startsWith('/'))
          ? nextPreview
          : current,
      );
      setSavedMessage('Cover uploaded.');
    },
  });

  const createMutation = useMutation({
    mutationFn: (status: 'draft' | 'published') =>
      createPost({
        title,
        content,
        excerpt: excerpt || undefined,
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
        language: 'en',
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

  function markdownAltText(filename: string) {
    return filename
      .replace(/\.[^.]+$/, '')
      .replace(/[[\]]/g, '')
      .trim() || 'uploaded image';
  }

  function appendImageMarkdown(name: string, url: string) {
    const markdown = `![${markdownAltText(name)}](${url})`;
    setContent((current) => (current ? `${current}\n\n${markdown}` : markdown));
  }

  function updateGalleryImage(id: string, patch: Partial<UploadedImage>) {
    setGalleryImages((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  async function uploadGalleryImages(files: FileList | null) {
    if (!files?.length) return;

    const selectedFiles = Array.from(files).filter((file) =>
      file.type.startsWith('image/'),
    );
    const queuedItems = selectedFiles.map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setGalleryImages((items) => [
      ...queuedItems.map(({ id, file, previewUrl }) => ({
        id,
        name: file.name,
        previewUrl,
        remoteUrl: null,
        media: null,
        status: 'uploading' as const,
      })),
      ...items,
    ]);

    for (const item of queuedItems) {
      try {
        const media = await uploadMediaFile(item.file);
        const remoteUrl = getBestMediaUrl(media);
        updateGalleryImage(item.id, {
          media,
          remoteUrl,
          status: 'ready',
        });
        if (remoteUrl) {
          appendImageMarkdown(item.file.name, remoteUrl);
        }
      } catch (error) {
        updateGalleryImage(item.id, {
          status: 'failed',
          error: getApiErrorMessage(error),
        });
      }
    }
  }

  function canSubmit() {
    return isSignedIn && title.trim().length > 0 && content.trim().length > 0;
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

  return (
    <main className="mx-auto grid min-w-[1024px] max-w-[1800px] grid-cols-[112px_minmax(0,1fr)_430px] gap-7 px-8 py-8">
      <aside className="sticky top-28 h-[calc(100vh-8.5rem)]">
        <div className="glint-panel flex h-full flex-col items-center justify-between rounded-[8px] py-5">
          <div className="space-y-4">
            {[
              { label: 'Text', icon: FileText },
              { label: 'Media', icon: Image },
              { label: 'AI', icon: Bot },
              { label: 'Add', icon: Plus },
            ].map((item, index) => (
              <button
                key={item.label}
                type="button"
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
        <div className="glint-panel rounded-[8px] p-8">
          <div className="mb-7 flex items-start justify-between gap-6">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#9b8ab9]">
                Write
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-normal text-[#2f2938]">
                Create a post
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => createMutation.mutate('draft')}
                disabled={!canSubmit() || createMutation.isPending}
                className="h-11 rounded-full border border-[#d7cbe7] bg-white/70 px-6 text-sm font-medium text-[#5d4d76] transition hover:border-[#bba8d9] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save draft
              </button>
              <button
                type="button"
                onClick={() => createMutation.mutate('published')}
                disabled={!canSubmit() || createMutation.isPending}
                className="inline-flex h-11 items-center rounded-full bg-[#7d5cc6] px-7 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(125,92,198,0.28)] transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Publish
              </button>
            </div>
          </div>

          {createMutation.isError ? (
            <div className="mb-6">
              <ErrorState
                title="Post could not be saved"
                message={getApiErrorMessage(createMutation.error)}
              />
            </div>
          ) : null}

          {savedMessage ? (
            <div className="mb-6 rounded-[8px] border border-[#dcebdc] bg-[#f7fff8] px-4 py-3 text-sm text-[#4f7a58]">
              {savedMessage}
            </div>
          ) : null}

          {!isSignedIn ? (
            <div className="mb-6 rounded-[8px] border border-[#ead8c1] bg-[#fffaf4] px-4 py-3 text-sm text-[#82623c]">
              Sign in before uploading media, generating drafts, or saving posts.
            </div>
          ) : null}

          <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-8">
            <div className="space-y-6">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">
                  Title
                </span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value.slice(0, 80))}
                  className="h-[52px] w-full rounded-[8px] border border-[#ddd4e7] bg-white/76 px-4 text-lg font-medium text-[#2f2938] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                  placeholder="Give this post a title"
                />
                <span className="mt-1 block text-right text-xs text-[#9a93a3]">
                  {title.length}/80
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">
                  Excerpt
                </span>
                <textarea
                  value={excerpt}
                  onChange={(event) => setExcerpt(event.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-[8px] border border-[#ddd4e7] bg-white/76 p-4 text-sm leading-6 text-[#403849] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                  placeholder="A short preview for the feed"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">
                  Markdown
                </span>
                <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={18}
                  className="glint-scrollbar w-full resize-y rounded-[8px] border border-[#ddd4e7] bg-white/76 p-5 font-serif text-lg leading-9 text-[#3f3949] outline-none transition placeholder:text-[#aaa2b5] focus:border-[#a88bd1]"
                  placeholder="Start writing..."
                />
              </label>
            </div>

            <div className="space-y-6">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">
                  Cover
                </span>
                <div className="relative overflow-hidden rounded-[8px] border border-dashed border-[#cdbde3] bg-white/60">
                  {coverPreview ? (
                    <img
                      src={coverPreview}
                      alt="Cover preview"
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-48 flex-col items-center justify-center px-6 text-center text-sm text-[#8a8493]">
                      <UploadCloud
                        className="mb-3 h-9 w-9 text-[#7d5cc6]"
                        aria-hidden="true"
                      />
                      Upload an image or video cover
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        setCoverPreview(URL.createObjectURL(file));
                        uploadMutation.mutate(file);
                      }
                      event.currentTarget.value = '';
                    }}
                    disabled={!isSignedIn || uploadMutation.isPending}
                    aria-label="Upload cover"
                  />
                </div>
                {uploadMutation.isPending ? (
                  <span className="mt-2 flex items-center text-xs text-[#8a8493]">
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    Uploading cover
                  </span>
                ) : null}
                {uploadMutation.isError ? (
                  <p className="mt-2 text-xs text-[#a45568]">
                    {getApiErrorMessage(uploadMutation.error)}
                  </p>
                ) : null}
                {coverMediaId ? (
                  <p className="mt-2 truncate text-xs text-[#8a8493]">
                    Media ID: {coverMediaId}
                  </p>
                ) : null}
              </label>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#514164]">
                    Content images
                  </span>
                  {galleryImages.length ? (
                    <span className="text-xs text-[#8a8493]">
                      {galleryImages.length} uploaded
                    </span>
                  ) : null}
                </div>
                <div className="relative rounded-[8px] border border-dashed border-[#cdbde3] bg-white/60 p-4">
                  <div className="flex items-center gap-3 text-sm text-[#8a8493]">
                    <UploadCloud className="h-5 w-5 text-[#7d5cc6]" aria-hidden="true" />
                    <span>Upload images into Markdown</span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={(event) => {
                      uploadGalleryImages(event.currentTarget.files);
                      event.currentTarget.value = '';
                    }}
                    disabled={!isSignedIn}
                    aria-label="Upload content images"
                  />
                </div>

                {galleryImages.length ? (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {galleryImages.map((item) => (
                      <div
                        key={item.id}
                        className="overflow-hidden rounded-[8px] border border-[#e4dbee] bg-white/70"
                      >
                        <div className="relative h-24 bg-[#f3eef8]">
                          <img
                            src={item.previewUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                          {item.status === 'uploading' ? (
                            <span className="absolute inset-0 flex items-center justify-center bg-white/65 text-[#7352bb]">
                              <Loader2
                                className="h-5 w-5 animate-spin"
                                aria-hidden="true"
                              />
                            </span>
                          ) : null}
                        </div>
                        <div className="space-y-2 p-2">
                          <p className="truncate text-xs text-[#514b5a]">
                            {item.name}
                          </p>
                          {item.status === 'failed' ? (
                            <p className="text-xs leading-5 text-[#a45568]">
                              {item.error}
                            </p>
                          ) : null}
                          {item.status === 'ready' && item.remoteUrl ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => appendImageMarkdown(item.name, item.remoteUrl!)}
                                className="h-8 rounded-full border border-[#d7cbe7] px-3 text-xs font-medium text-[#7352bb] transition hover:bg-[#eee7f8]"
                              >
                                Insert
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!item.media) return;
                                  setCoverMediaId(item.media.id);
                                  setCoverPreview(item.remoteUrl);
                                  setSavedMessage('Cover selected.');
                                }}
                                className="h-8 rounded-full border border-[#d7cbe7] px-3 text-xs font-medium text-[#5d4d76] transition hover:bg-white"
                              >
                                Cover
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#514164]">
                  Category
                </span>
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
                {categoriesQuery.isLoading ? (
                  <p className="mt-2 text-xs text-[#8a8493]">Loading categories</p>
                ) : null}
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
                  <p className="text-sm leading-6 text-[#8a8493]">
                    No tags available.
                  </p>
                )}
                {selectedTags.length ? (
                  <p className="mt-3 text-xs text-[#8a8493]">
                    Selected: {selectedTags.map((tag) => tag.name).join(', ')}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      <aside className="space-y-5">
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
                autoComplete={
                  authMode === 'sign-in' ? 'current-password' : 'new-password'
                }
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
            disabled={
              !isSignedIn ||
              !generationPrompt.trim() ||
              generationMutation.isPending
            }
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

        <section className="glint-panel rounded-[8px] p-6">
          <h2 className="text-lg font-semibold text-[#2f2938]">Generation history</h2>
          <div className="mt-4 max-h-[460px] space-y-3 overflow-auto pr-1 glint-scrollbar">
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
      </aside>
    </main>
  );
}
