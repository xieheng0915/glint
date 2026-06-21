'use client';

import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  MessageCircle,
  Send,
  Share2,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  createComment,
  getApiErrorMessage,
  getCurrentUser,
  getPost,
  getPostComments,
  getStoredAccessToken,
  getUserProfile,
  togglePostBookmark,
  togglePostLike,
  toggleUserFollow,
} from '@/lib/api';
import { compactNumber, formatDate } from '@/lib/format';
import { brandFont, useLanguage } from '@/lib/language';
import { cn } from '@/lib/utils';

type PostDetailPageProps = {
  slug: string;
};

type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; alt: string; url: string; size?: LongformMediaSize }
  | { type: 'video'; label: string; url: string; size?: LongformMediaSize };

type LongformMediaSize = 'small' | 'medium' | 'large' | 'original';

type LongformBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; depth: number; title: string }
  | { type: 'quote'; text: string }
  | { type: 'image'; alt: string; url: string; size?: LongformMediaSize }
  | { type: 'video'; label: string; url: string; size?: LongformMediaSize };

type DetailMediaItem = {
  type: 'image' | 'video';
  label: string;
  url: string;
};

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

function isVideoUrl(url: string) {
  return /\.(mp4|mov|m4v|webm|avi|mkv|ogv|mpeg|mpg|3gp|3g2)(?:[?#].*)?$/i.test(url);
}

function inferMediaIdFromUrl(url: string) {
  return (
    url.match(mediaVariantIdPattern)?.[1] ??
    url.match(uploadedMediaIdPattern)?.[1] ??
    null
  );
}

function getPersistedComposeMode(content: string) {
  for (const line of content.split('\n')) {
    const match = line.match(composeModeMarkerPattern);
    if (match) return match[1].toLowerCase() as 'media' | 'text';
  }

  return null;
}

function parseMediaSize(attributeText: string | undefined) {
  const size = attributeText?.match(/(?:^|\s)size=(small|medium|large|original)(?:\s|$)/)?.[1];
  return size as LongformMediaSize | undefined;
}

function hasMediaType(attributeText: string | undefined, type: 'video') {
  return new RegExp(`(?:^|\\s)type=${type}(?:\\s|$)`).test(attributeText ?? '');
}

function isLongformContent(content: string) {
  const persistedMode = getPersistedComposeMode(content);
  if (persistedMode) return persistedMode === 'text';

  return (
    /^#{1,6}\s+\S/m.test(content) ||
    /^>\s+\S/m.test(content) ||
    /```/.test(content)
  );
}

function parsePostContent(content: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const textBuffer: string[] = [];
  const composeMode = getPersistedComposeMode(content);

  function flushText() {
    const text = textBuffer.join('\n').trim();
    if (text) {
      blocks.push({ type: 'text', text });
    }
    textBuffer.length = 0;
  }

  for (const line of content.split('\n')) {
    if (composeModeMarkerPattern.test(line)) {
      continue;
    }

    const match = line.trim().match(mediaMarkdownPattern);
    if (!match) {
      textBuffer.push(line);
      continue;
    }

    const isImage = Boolean(match[1]);
    const label = match[2] || 'media';
    const url = match[3];
    const size = parseMediaSize(match[4]);
    const isVideo = isVideoUrl(url) || hasMediaType(match[4], 'video');

    if (isImage) {
      flushText();
      blocks.push({ type: 'image', alt: label, url, size });
      continue;
    }

    if (isVideo || composeMode === 'media') {
      flushText();
      blocks.push({ type: 'video', label, url, size });
      continue;
    }

    textBuffer.push(line);
  }

  flushText();
  return blocks;
}

function parseLongformContent(content: string): LongformBlock[] {
  const blocks: LongformBlock[] = [];
  const paragraphBuffer: string[] = [];

  function flushParagraph() {
    const text = paragraphBuffer.join('\n').trim();
    if (text) blocks.push({ type: 'paragraph', text });
    paragraphBuffer.length = 0;
  }

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();

    if (composeModeMarkerPattern.test(line)) continue;
    if (!line) {
      flushParagraph();
      continue;
    }

    const mediaMatch = line.match(mediaMarkdownPattern);
    if (mediaMatch) {
      const isImage = Boolean(mediaMatch[1]);
      const label = mediaMatch[2] || 'media';
      const url = mediaMatch[3];
      const size = parseMediaSize(mediaMatch[4]);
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

    paragraphBuffer.push(rawLine);
  }

  flushParagraph();
  return blocks;
}

function getPostMediaItems(
  coverImage: string | null,
  title: string,
  blocks: ContentBlock[],
) {
  const seenMedia = new Set<string>();
  const items: DetailMediaItem[] = [];

  function addItem(item: DetailMediaItem) {
    if (!item.url) return;

    const mediaId = inferMediaIdFromUrl(item.url);
    const dedupeKey = mediaId ? `media:${mediaId}` : `url:${item.url}`;
    if (seenMedia.has(dedupeKey)) return;

    seenMedia.add(dedupeKey);
    items.push(item);
  }

  if (coverImage) {
    addItem({ type: 'image', label: title, url: coverImage });
  }

  blocks.forEach((block) => {
    if (block.type === 'image') {
      addItem({ type: 'image', label: block.alt || title, url: block.url });
      return;
    }
    if (block.type === 'video') {
      addItem({ type: 'video', label: block.label || title, url: block.url });
    }
  });

  return items;
}

function longformMediaWidthClass(size: LongformMediaSize | undefined) {
  if (size === 'small') return 'max-w-[420px]';
  if (size === 'medium') return 'max-w-[620px]';
  if (size === 'original') return 'max-w-none';
  return 'max-w-full';
}

export function PostDetailPage({ slug }: PostDetailPageProps) {
  const queryClient = useQueryClient();
  const { language, theme } = useLanguage();
  const isNight = theme === 'night';
  const [commentText, setCommentText] = useState('');
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [actionBarHidden, setActionBarHidden] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const pageStyle = {
    backgroundColor: isNight ? '#0f0b17' : undefined,
    backgroundImage: isNight
      ? 'linear-gradient(90deg, rgba(13, 10, 21, 0.98), rgba(18, 13, 27, 0.96))'
      : undefined,
    fontFamily: language === 'zh' ? brandFont : undefined,
  };

  const postQuery = useQuery({
    queryKey: ['post', slug],
    queryFn: () => getPost(slug),
  });

  useEffect(() => {
    setHasToken(Boolean(getStoredAccessToken()));
  }, []);

  const currentUserQuery = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    enabled: hasToken,
  });

  const commentsQuery = useQuery({
    queryKey: ['post-comments', slug],
    queryFn: () => getPostComments(slug),
    enabled: Boolean(postQuery.data),
  });

  useEffect(() => {
    if (postQuery.data?.status !== 'published') return;
    queryClient.invalidateQueries({ queryKey: ['posts'] });
  }, [postQuery.data?.status, postQuery.data?.view_count, queryClient]);

  const authorProfileQuery = useQuery({
    queryKey: ['user-profile', postQuery.data?.author.username],
    queryFn: () => getUserProfile(postQuery.data?.author.username ?? ''),
    enabled: Boolean(postQuery.data?.author.username),
  });

  const likeMutation = useMutation({
    mutationFn: () => togglePostLike(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', slug] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: () => togglePostBookmark(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', slug] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const followMutation = useMutation({
    mutationFn: () => toggleUserFollow(postQuery.data?.author.username ?? ''),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['user-profile', postQuery.data?.author.username],
      });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: () => createComment(slug, { content: commentText }),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['post-comments', slug] });
    },
  });

  if (postQuery.isLoading) {
    return (
      <main
        className={cn(
          'mx-auto min-h-[calc(100vh-5rem)] xl:min-w-[1024px] max-w-[1500px] px-4 py-6 md:px-8 md:py-10',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        <LoadingState label="Loading post" />
      </main>
    );
  }

  if (postQuery.isError || !postQuery.data) {
    return (
      <main
        className={cn(
          'mx-auto min-h-[calc(100vh-5rem)] xl:min-w-[1024px] max-w-[1500px] px-4 py-6 md:px-8 md:py-10',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        <ErrorState message={getApiErrorMessage(postQuery.error)} />
      </main>
    );
  }

  const post = postQuery.data;
  const currentUser = currentUserQuery.data;
  const comments = commentsQuery.data?.results ?? [];
  const authorProfile = authorProfileQuery.data;
  const isFollowingAuthor = Boolean(authorProfile?.is_following);
  const isOwnPost = Boolean(currentUser?.id && currentUser.id === post.author.id);
  const isBookmarked = Boolean(post.bookmarked_by_me);
  const bookmarkCount = post.bookmark_count ?? 0;
  const contentBlocks = parsePostContent(post.content);
  const longformBlocks = parseLongformContent(post.content);
  const isLongformPost = isLongformContent(post.content);
  const contentMediaUrls = new Set(
    contentBlocks
      .filter((block) => block.type === 'image' || block.type === 'video')
      .map((block) => block.url),
  );
  const longformCoverImage =
    post.cover_image && (post.cover_media_id || !contentMediaUrls.has(post.cover_image))
      ? post.cover_image
      : null;
  const mediaPostCoverImage = post.cover_media_type === 'video' ? null : post.cover_image;
  const mediaItems = isLongformPost
    ? getPostMediaItems(longformCoverImage, post.title, [])
    : getPostMediaItems(mediaPostCoverImage, post.title, contentBlocks);
  const clampedActiveIndex = Math.min(
    activeMediaIndex,
    Math.max(mediaItems.length - 1, 0),
  );
  const activeMedia = mediaItems[clampedActiveIndex] ?? null;
  const otherMediaItems = mediaItems
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => index !== clampedActiveIndex);
  const textBlocks = contentBlocks.filter((block) => block.type === 'text');
  const longformHeadings = longformBlocks.filter(
    (block): block is Extract<LongformBlock, { type: 'heading' }> =>
      block.type === 'heading',
  );
  const readingMinutes = Math.max(
    1,
    Math.ceil(
      longformBlocks
        .map((block) =>
          block.type === 'paragraph' || block.type === 'quote'
            ? block.text
            : block.type === 'heading'
              ? block.title
              : '',
        )
        .join('')
        .length / 500,
    ),
  );

  function showPreviousMedia() {
    if (mediaItems.length <= 1) return;
    setActiveMediaIndex((index) =>
      index <= 0 ? mediaItems.length - 1 : index - 1,
    );
  }

  function showNextMedia() {
    if (mediaItems.length <= 1) return;
    setActiveMediaIndex((index) =>
      index >= mediaItems.length - 1 ? 0 : index + 1,
    );
  }

  if (isLongformPost) {
    const sideMedia = mediaItems.find((item) => item.type === 'image') ?? mediaItems[0];

    return (
      <main
        className={cn(
          'mx-auto grid min-h-[calc(100vh-5rem)] xl:min-w-[1320px] max-w-[1700px] grid-cols-1 xl:grid-cols-[320px_minmax(0,700px)_320px] gap-6 lg:gap-16 px-4 py-6 md:px-10 md:py-11',
          isNight ? 'glint-night-page text-white' : '',
        )}
        style={pageStyle}
      >
        <aside
          className={cn(
            'fixed left-2 top-1/2 z-40 -translate-y-1/2 items-center justify-center xl:sticky xl:left-auto xl:top-36 xl:translate-y-0 xl:h-[calc(100vh-9rem)]',
            actionBarHidden ? 'hidden xl:flex' : 'flex',
          )}
        >
          <div
            className={cn(
              'flex w-[56px] xl:w-[68px] flex-col items-center gap-4 xl:gap-5 rounded-[8px] border py-4 xl:py-6 shadow-[0_22px_64px_rgba(68,54,86,0.12)]',
              isNight
                ? 'border-white/[0.12] bg-[#15111f]/92 text-white/74'
                : 'border-[#e9e2ef] bg-white/88 text-[#6f6878]',
            )}
          >
            <button
              type="button"
              onClick={() => likeMutation.mutate()}
              disabled={likeMutation.isPending}
              className="flex flex-col items-center gap-1 transition hover:text-[#cc6d86]"
            >
              <Heart
                className={cn('h-6 w-6', post.liked_by_me ? 'fill-current text-[#cc6d86]' : 'text-[#e5768b]')}
                aria-hidden="true"
              />
              <span className="text-xs">{compactNumber(post.like_count)}</span>
            </button>
            <button
              type="button"
              onClick={() => bookmarkMutation.mutate()}
              disabled={bookmarkMutation.isPending}
              className="flex flex-col items-center gap-1 text-[#a995cc] transition hover:text-[#7d5cc6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Star
                className={cn('h-6 w-6', isBookmarked ? 'fill-current text-[#a995cc]' : '')}
                aria-hidden="true"
              />
              <span className="text-xs">{compactNumber(bookmarkCount)}</span>
            </button>
            <span className="flex flex-col items-center gap-1">
              <Eye className="h-6 w-6" aria-hidden="true" />
              <span className="text-xs">{compactNumber(post.view_count)}</span>
            </span>
            <span className="flex flex-col items-center gap-1">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
              <span className="text-xs">{compactNumber(comments.length)}</span>
            </span>
            <button type="button" className="flex flex-col items-center gap-1 transition hover:text-[#7352bb]">
              <Share2 className="h-6 w-6" aria-hidden="true" />
              <span className="text-xs">分享</span>
            </button>
            <button
              type="button"
              onClick={() => setActionBarHidden(true)}
              className={cn(
                'mt-1 flex flex-col items-center gap-1 border-t pt-3 transition hover:text-[#7352bb] xl:hidden',
                isNight ? 'border-white/[0.12]' : 'border-[#e9e2ef]',
              )}
              aria-label="隐藏操作栏"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs">隐藏</span>
            </button>
          </div>
        </aside>

        {actionBarHidden ? (
          <button
            type="button"
            onClick={() => setActionBarHidden(false)}
            className={cn(
              'fixed left-0 top-1/2 z-40 flex h-12 w-7 -translate-y-1/2 items-center justify-center rounded-r-full border shadow-[0_16px_40px_rgba(68,54,86,0.14)] transition xl:hidden',
              isNight
                ? 'border-white/[0.14] bg-[#191325]/90 text-white hover:bg-[#241b38]'
                : 'border-[#dfd5ea] bg-white/90 text-[#514164] hover:bg-white',
            )}
            aria-label="显示操作栏"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}

        <article className="min-w-0 pb-20">
          <header className="pt-5">
            <h1
              className={cn(
                'text-[52px] font-semibold leading-tight tracking-normal',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
              style={language === 'zh' ? { fontFamily: brandFont } : undefined}
            >
              {post.title}
            </h1>

            <div
              className={cn(
                'mt-8 flex flex-wrap items-center gap-4 text-sm',
                isNight ? 'text-white/68' : 'text-[#7b7385]',
              )}
            >
              <Avatar alt={post.author.username} src={post.author.avatar} />
              <span className={cn('font-semibold', isNight ? 'text-white' : 'text-[#332b3d]')}>
                {post.author.username}
              </span>
              {!isOwnPost ? (
                <button
                  type="button"
                  onClick={() => followMutation.mutate()}
                  disabled={followMutation.isPending}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60',
                    isFollowingAuthor
                      ? isNight
                        ? 'border-white/20 bg-white/10 text-white/72 hover:bg-white/[0.16]'
                        : 'border-[#ded4ea] bg-white/70 text-[#6f6878] hover:bg-[#f6f1fb]'
                      : isNight
                        ? 'border-white/20 bg-white/14 text-white hover:bg-white/[0.20]'
                        : 'border-[#cdbde3] bg-[#eee7f8] text-[#7352bb] hover:bg-[#e3d7f4]',
                  )}
                >
                  {isFollowingAuthor ? '已关注' : '关注'}
                </button>
              ) : null}
              <span>{formatDate(post.published_at)}</span>
              <span>·</span>
              <span>{readingMinutes} 分钟阅读</span>
              {post.tags.slice(0, 3).map((tag) => (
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
              <button
                type="button"
                onClick={() => likeMutation.mutate()}
                disabled={likeMutation.isPending}
                className="inline-flex items-center gap-2 transition hover:text-[#cc6d86]"
              >
                <Heart
                  className={cn(
                    'h-5 w-5 text-[#e5768b]',
                    post.liked_by_me ? 'fill-current' : '',
                  )}
                  aria-hidden="true"
                />
                {compactNumber(post.like_count)}
              </button>
              <button
                type="button"
                onClick={() => bookmarkMutation.mutate()}
                disabled={bookmarkMutation.isPending}
                className="inline-flex items-center gap-2 transition hover:text-[#7d5cc6] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Star
                  className={cn('h-5 w-5', isBookmarked ? 'fill-current text-[#a995cc]' : '')}
                  aria-hidden="true"
                />
                {compactNumber(bookmarkCount)}
              </button>
              <span className="inline-flex items-center gap-2">
                <Eye className="h-5 w-5" aria-hidden="true" />
                {compactNumber(post.view_count)}
              </span>
              <span className="h-5 w-px bg-current opacity-20" />
              <button type="button" className="inline-flex items-center gap-2 transition hover:text-[#7352bb]">
                <Share2 className="h-5 w-5" aria-hidden="true" />
                分享
              </button>
              <button type="button" className="ml-auto inline-flex items-center">
                ...
              </button>
            </div>
          </header>

          <div
            className={cn(
              'mt-8 space-y-7 text-[18px] leading-9',
              isNight ? 'text-white/82' : 'text-[#4f4858]',
            )}
          >
            {longformBlocks.length ? (
              longformBlocks.map((block, index) => {
                if (block.type === 'heading') {
                  const Heading = block.depth === 1 ? 'h2' : block.depth === 2 ? 'h3' : 'h4';
                  return (
                    <Heading
                      key={`heading-${index}`}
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
                      key={`quote-${index}`}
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

                if (block.type === 'image') {
                  return (
                    <figure
                      key={`image-${index}`}
                      className={cn('mx-auto', longformMediaWidthClass(block.size))}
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
                      key={`video-${index}`}
                      className={cn('mx-auto', longformMediaWidthClass(block.size))}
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
                  <p key={`paragraph-${index}`} className="whitespace-pre-wrap">
                    {block.text}
                  </p>
                );
              })
            ) : (
              <p>{post.excerpt || '暂无正文内容。'}</p>
            )}
          </div>

          <section
            className={cn(
              'mt-14 border-t pt-8',
              isNight ? 'border-white/[0.12]' : 'border-[#e5ddec]',
            )}
          >
            <h2
              className={cn(
                'inline-flex items-center gap-2 text-xl font-semibold',
                isNight ? 'text-white' : 'text-[#2f2938]',
              )}
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              评论 ({compactNumber(comments.length)})
            </h2>

            <div
              className={cn(
                'mt-6 flex items-center gap-3 rounded-full border p-2',
                isNight
                  ? 'border-white/[0.12] bg-white/[0.08]'
                  : 'border-[#ddd4e7] bg-white/[0.72]',
              )}
            >
              <Avatar alt="Current user" src={null} size="sm" />
              <input
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                className={cn(
                  'min-w-0 flex-1 bg-transparent px-2 text-sm outline-none',
                  isNight
                    ? 'text-white placeholder:text-white/40'
                    : 'text-[#30283a] placeholder:text-[#aaa2b5]',
                )}
                placeholder="说点什么..."
              />
              <button
                type="button"
                onClick={() => commentMutation.mutate()}
                disabled={!commentText.trim() || commentMutation.isPending}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7d5cc6] text-white transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Send comment"
              >
                {commentMutation.isPending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {commentsQuery.isLoading ? (
              <div className="mt-5">
                <LoadingState label="Loading comments" />
              </div>
            ) : comments.length ? (
              <div className="mt-6 space-y-4">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={cn(
                      'rounded-[8px] border p-4',
                      isNight
                        ? 'border-white/[0.12] bg-white/[0.08]'
                        : 'border-[#e8e0ef] bg-white/70',
                    )}
                  >
                    <p className={cn('text-sm font-medium', isNight ? 'text-white' : 'text-[#30283a]')}>
                      {comment.author.username}
                    </p>
                    <p className={cn('mt-2 text-sm leading-6', isNight ? 'text-white/74' : 'text-[#504958]')}>
                      {comment.content}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        </article>

        <aside className="xl:sticky top-32 xl:h-[calc(100vh-7rem)] xl:min-h-[620px]">
          <div className="flex h-full flex-col gap-8">
            <div
              className={cn(
                'flex min-h-[360px] items-center justify-center overflow-hidden rounded-[8px]',
                isNight ? 'bg-white/[0.04]' : 'bg-transparent',
              )}
            >
              {sideMedia ? (
                sideMedia.type === 'video' ? (
                  <video src={sideMedia.url} className="h-full w-full object-cover" muted />
                ) : (
                  <img
                    src={sideMedia.url}
                    alt={sideMedia.label}
                    className="max-h-[360px] w-full object-contain opacity-90"
                  />
                )
              ) : (
                <div
                  className={cn(
                    'px-8 text-center text-sm leading-6',
                    isNight ? 'text-white/50' : 'text-[#8a8493]',
                  )}
                >
                  光影流年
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
                目录
              </h2>
              {longformHeadings.length ? (
                <div className="mt-5 space-y-4">
                  {longformHeadings.slice(0, 5).map((heading, index) => (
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
      </main>
    );
  }

  return (
    <main
      className={cn(
        'mx-auto grid min-h-[calc(100vh-5rem)] xl:min-w-[1024px] max-w-[1880px] grid-cols-1 xl:grid-cols-[minmax(96px,12vw)_minmax(480px,1fr)_230px_84px_430px] gap-4 md:gap-6 px-4 py-6 md:px-6 md:py-8',
        isNight ? 'glint-night-page text-white' : '',
      )}
      style={pageStyle}
    >
      <aside className="xl:sticky top-28 flex xl:h-[calc(100vh-8rem)] xl:min-h-[640px] flex-col items-center">
        <div className="hidden flex-1 items-center xl:flex">
          {mediaItems.length > 1 ? (
            <button
              type="button"
              onClick={showPreviousMedia}
              className={cn(
                'flex h-14 w-14 items-center justify-center rounded-full border shadow-[0_16px_40px_rgba(68,54,86,0.14)] transition',
                isNight
                  ? 'border-white/[0.14] bg-[#191325]/90 text-white hover:bg-[#241b38]'
                  : 'border-[#dfd5ea] bg-white/[0.88] text-[#514164] hover:bg-white',
              )}
              aria-label="Previous media"
            >
              <ChevronLeft className="h-7 w-7" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => bookmarkMutation.mutate()}
          disabled={bookmarkMutation.isPending}
          className={cn(
            'mb-4 inline-flex h-12 items-center rounded-full border px-5 text-sm font-medium shadow-sm transition',
            isNight
              ? 'border-white/[0.15] bg-[#191325]/90 text-white hover:bg-[#241b38]'
              : 'border-[#dfd5ea] bg-white/90 text-[#514164] hover:bg-white',
            bookmarkMutation.isPending ? 'cursor-not-allowed opacity-60' : '',
          )}
        >
          <Bookmark
            className={cn('mr-2 h-5 w-5', isBookmarked ? 'fill-current text-[#a995cc]' : '')}
            aria-hidden="true"
          />
          {isBookmarked ? '已收藏' : '收藏'}
        </button>
      </aside>

      <section className="xl:sticky top-28 h-[60vh] xl:h-[calc(100vh-8rem)] min-h-[360px] xl:min-h-[640px]">
        <div
          className="relative flex h-full items-center justify-center overflow-visible rounded-[8px]"
        >
          {activeMedia ? (
            activeMedia.type === 'video' ? (
              <video
                src={activeMedia.url}
                controls
                className="h-full w-full rounded-[8px] bg-black object-contain shadow-[0_30px_80px_rgba(68,54,86,0.15)]"
              />
            ) : (
              <img
                src={activeMedia.url}
                alt={activeMedia.label}
                className="h-full w-full rounded-[8px] object-contain shadow-[0_30px_80px_rgba(68,54,86,0.15)]"
              />
            )
          ) : (
            <div
              className={cn(
                'flex h-full w-full items-center justify-center rounded-[8px] border px-10 text-center text-sm',
                isNight
                  ? 'border-white/[0.12] bg-[#15111f] text-white/60'
                  : 'border-[#e9e2ef] bg-white/[0.68] text-[#8a8493]',
              )}
            >
              No media on this post.
            </div>
          )}

          {mediaItems.length > 1 ? (
            <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/[0.18] px-3 py-2 backdrop-blur">
              {mediaItems.map((item, index) => (
                <button
                  key={`${item.url}-dot-${index}`}
                  type="button"
                  onClick={() => setActiveMediaIndex(index)}
                  className={cn(
                    'h-2.5 w-2.5 rounded-full border border-white transition',
                    index === clampedActiveIndex ? 'bg-white' : 'bg-white/20',
                  )}
                  aria-label={`Show media ${index + 1}`}
                />
              ))}
            </div>
          ) : null}
        </div>

      </section>

      <aside className="xl:sticky top-28 h-auto xl:h-[calc(100vh-8rem)] xl:min-h-[640px] overflow-visible xl:overflow-hidden">
        <div className="glint-scrollbar h-full space-y-5 overflow-visible pr-1 xl:overflow-auto">
          {otherMediaItems.length ? (
            otherMediaItems.map(({ item, index }) => (
              <button
                key={`${item.url}-${index}`}
                type="button"
                onClick={() => setActiveMediaIndex(index)}
                className={cn(
                  'group relative h-[190px] w-full overflow-hidden rounded-[8px] border text-left shadow-[0_14px_38px_rgba(68,54,86,0.12)] transition hover:-translate-y-0.5',
                  isNight
                    ? 'border-white/[0.12] bg-[#15111f]'
                    : 'border-[#e9e2ef] bg-white/[0.72]',
                )}
              >
                {item.type === 'video' ? (
                  <>
                    <video src={item.url} className="h-full w-full object-cover" muted />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/70 bg-black/[0.18]">
                        <ChevronRight className="h-7 w-7" aria-hidden="true" />
                      </span>
                    </span>
                  </>
                ) : (
                  <img src={item.url} alt={item.label} className="h-full w-full object-cover" />
                )}
                <span className="absolute bottom-3 right-3 rounded-full bg-black/[0.35] px-2.5 py-1 text-xs font-medium text-white">
                  {index + 1}/{mediaItems.length}
                </span>
              </button>
            ))
          ) : (
            <div
              className={cn(
                'flex h-full items-center justify-center rounded-[8px] border border-dashed px-6 text-center text-sm',
                isNight
                  ? 'border-white/[0.15] bg-white/[0.08] text-white/60'
                  : 'border-[#d9cdec] bg-white/[0.55] text-[#8a8493]',
              )}
            >
              没有其他图片
            </div>
          )}
        </div>
      </aside>

      <aside className="hidden xl:sticky top-28 xl:flex h-[calc(100vh-8rem)] min-h-[640px] items-center justify-center">
        {mediaItems.length > 1 ? (
          <button
            type="button"
            onClick={showNextMedia}
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-full border shadow-[0_16px_40px_rgba(68,54,86,0.14)] transition',
              isNight
                ? 'border-white/[0.14] bg-[#191325]/90 text-white hover:bg-[#241b38]'
                : 'border-[#dfd5ea] bg-white/[0.88] text-[#514164] hover:bg-white',
            )}
            aria-label="Next media"
          >
            <ChevronRight className="h-7 w-7" aria-hidden="true" />
          </button>
        ) : null}
      </aside>

      <aside
        className={cn(
          'xl:sticky top-28 h-auto xl:h-[calc(100vh-8rem)] xl:min-h-[640px] overflow-visible xl:overflow-hidden rounded-[8px] border shadow-[0_28px_80px_rgba(68,54,86,0.11)]',
          isNight
            ? 'border-white/[0.12] bg-[#15111f]/95 text-white'
            : 'border-[#e9e2ef] bg-white/[0.85]',
        )}
      >
        <div className="glint-scrollbar flex h-full flex-col overflow-visible xl:overflow-auto px-4 py-6 md:px-10 md:py-9">
          <h1
            className={cn(
              'text-[34px] font-semibold leading-tight tracking-normal',
              isNight ? 'text-white' : 'text-[#2f2938]',
            )}
          >
            {post.title}
          </h1>

          <div className="mt-7 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar alt={post.author.username} src={post.author.avatar} />
              <div className="min-w-0">
                <p
                  className={cn(
                    'truncate text-sm font-semibold',
                    isNight ? 'text-white' : 'text-[#332b3d]',
                  )}
                >
                  {post.author.username}
                </p>
                <p
                  className={cn(
                    'mt-1 text-xs',
                    isNight ? 'text-white/[0.62]' : 'text-[#8a8493]',
                  )}
                >
                  {formatDate(post.published_at)}
                </p>
              </div>
            </div>
            {!isOwnPost ? (
              <button
                type="button"
                onClick={() => followMutation.mutate()}
                disabled={followMutation.isPending}
                className={cn(
                  'h-9 rounded-full border px-4 text-sm font-medium transition',
                  isFollowingAuthor
                    ? isNight
                      ? 'border-white/20 bg-white/10 text-white/72 hover:bg-white/[0.16]'
                      : 'border-[#ded4ea] bg-white/70 text-[#6f6878] hover:bg-[#f6f1fb]'
                    : isNight
                      ? 'border-white/20 bg-white/14 text-white hover:bg-white/[0.20]'
                      : 'border-[#cdbde3] bg-white/70 text-[#7352bb] hover:bg-[#eee7f8]',
                  followMutation.isPending ? 'cursor-not-allowed opacity-60' : '',
                )}
              >
                {isFollowingAuthor ? '已关注' : '关注'}
              </button>
            ) : null}
          </div>

          <div
            className={cn(
              'mt-7 grid grid-cols-3 border-y py-6 text-sm',
              isNight
                ? 'border-white/[0.12] text-white/[0.72]'
                : 'border-[#e5ddec] text-[#7b7385]',
            )}
          >
            <button
              type="button"
              onClick={() => likeMutation.mutate()}
              disabled={likeMutation.isPending}
              className="inline-flex items-center gap-2 text-left transition hover:text-[#cc6d86] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Heart
                className={cn(
                  'h-6 w-6',
                  post.liked_by_me ? 'fill-current text-[#cc6d86]' : '',
                )}
                aria-hidden="true"
              />
              {compactNumber(post.like_count)}
            </button>
            <button
              type="button"
              onClick={() => bookmarkMutation.mutate()}
              disabled={bookmarkMutation.isPending}
              className="inline-flex items-center justify-center gap-2 transition hover:text-[#7d5cc6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Star
                className={cn('h-6 w-6', isBookmarked ? 'fill-current text-[#a995cc]' : '')}
                aria-hidden="true"
              />
              {compactNumber(bookmarkCount)}
            </button>
            <span className="inline-flex items-center justify-end gap-2">
              <Eye className="h-6 w-6" aria-hidden="true" />
              {compactNumber(post.view_count)}
            </span>
          </div>

          {post.tags.length ? (
            <div className="mt-6 flex flex-wrap gap-3">
              {post.tags.map((tag, index) => (
                <span
                  key={tag.id}
                  className={cn(
                    'rounded-[8px] px-3 py-1.5 text-sm font-medium',
                    index % 3 === 0
                      ? 'bg-[#eee7f8] text-[#7352bb]'
                      : index % 3 === 1
                        ? 'bg-[#f8e8ef] text-[#b65a78]'
                        : 'bg-[#e8f2ff] text-[#4f7fb8]',
                  )}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          ) : null}

          <div
            className={cn(
              'mt-7 space-y-5 whitespace-pre-wrap text-base leading-8',
              isNight ? 'text-white/[0.82]' : 'text-[#625a70]',
            )}
          >
            {textBlocks.length ? (
              textBlocks.map((block, index) => (
                <p key={`text-${index}`}>{block.text}</p>
              ))
            ) : post.excerpt ? (
              <p>{post.excerpt}</p>
            ) : (
              <p className={isNight ? 'text-white/[0.54]' : 'text-[#8a8493]'}>
                暂无正文内容。
              </p>
            )}
          </div>

          <section
            className={cn(
              'mt-9 border-t pt-7',
              isNight ? 'border-white/[0.12]' : 'border-[#e5ddec]',
            )}
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2
                className={cn(
                  'inline-flex items-center gap-2 text-lg font-semibold',
                  isNight ? 'text-white' : 'text-[#2f2938]',
                )}
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                评论 ({compactNumber(comments.length)})
              </h2>
              <button
                type="button"
                className={cn(
                  'inline-flex items-center gap-2 text-sm transition',
                  isNight
                    ? 'text-white/[0.62] hover:text-white'
                    : 'text-[#8a8493] hover:text-[#6d4db6]',
                )}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                分享
              </button>
            </div>

            {commentsQuery.isLoading ? (
              <LoadingState label="Loading comments" />
            ) : commentsQuery.isError ? (
              <ErrorState
                title="Comments are unavailable"
                message={getApiErrorMessage(commentsQuery.error)}
              />
            ) : comments.length ? (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={cn(
                      'rounded-[8px] border p-4',
                      isNight
                        ? 'border-white/[0.12] bg-white/[0.08]'
                        : 'border-[#e8e0ef] bg-white/70',
                    )}
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <Avatar
                        alt={comment.author.username}
                        src={comment.author.avatar}
                        size="sm"
                      />
                      <div>
                        <p
                          className={cn(
                            'text-sm font-medium',
                            isNight ? 'text-white' : 'text-[#30283a]',
                          )}
                        >
                          {comment.author.username}
                        </p>
                        <p
                          className={cn(
                            'text-xs',
                            isNight ? 'text-white/50' : 'text-[#8a8493]',
                          )}
                        >
                          {formatDate(comment.created_at)}
                        </p>
                      </div>
                    </div>
                    <p
                      className={cn(
                        'text-sm leading-6',
                        isNight ? 'text-white/[0.76]' : 'text-[#504958]',
                      )}
                    >
                      {comment.content}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p
                className={cn(
                  'rounded-[8px] border border-dashed p-4 text-sm',
                  isNight
                    ? 'border-white/[0.12] text-white/[0.58]'
                    : 'border-[#d9cdec] text-[#8a8493]',
                )}
              >
                还没有评论。
              </p>
            )}

            <div
              className={cn(
                'mt-6 flex items-center gap-3 rounded-full border p-2',
                isNight
                  ? 'border-white/[0.12] bg-white/[0.08]'
                  : 'border-[#ddd4e7] bg-white/[0.72]',
              )}
            >
              <Avatar alt="Current user" src={null} size="sm" />
              <input
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                className={cn(
                  'min-w-0 flex-1 bg-transparent px-2 text-sm outline-none',
                  isNight
                    ? 'text-white placeholder:text-white/40'
                    : 'text-[#30283a] placeholder:text-[#aaa2b5]',
                )}
                placeholder="说点什么..."
              />
              <button
                type="button"
                onClick={() => commentMutation.mutate()}
                disabled={!commentText.trim() || commentMutation.isPending}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7d5cc6] text-white transition hover:bg-[#6d4db6] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Send comment"
              >
                {commentMutation.isPending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {commentMutation.isError ? (
              <p className="mt-3 text-sm text-[#a45568]">
                {getApiErrorMessage(commentMutation.error)}
              </p>
            ) : null}
          </section>
        </div>
      </aside>
    </main>
  );
}
