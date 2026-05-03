'use client';

import {
  Eye,
  Heart,
  MessageCircle,
  Send,
  Share2,
  Star,
  Tags,
} from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StatusState';
import {
  createComment,
  getApiErrorMessage,
  getPost,
  getPostComments,
  togglePostLike,
} from '@/lib/api';
import { compactNumber, formatDate } from '@/lib/format';

type PostDetailPageProps = {
  slug: string;
};

export function PostDetailPage({ slug }: PostDetailPageProps) {
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState('');

  const postQuery = useQuery({
    queryKey: ['post', slug],
    queryFn: () => getPost(slug),
  });

  const commentsQuery = useQuery({
    queryKey: ['post-comments', slug],
    queryFn: () => getPostComments(slug),
    enabled: Boolean(postQuery.data),
  });

  const likeMutation = useMutation({
    mutationFn: () => togglePostLike(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', slug] });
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
      <main className="mx-auto min-w-[1024px] max-w-[1500px] px-8 py-10">
        <LoadingState label="Loading post" />
      </main>
    );
  }

  if (postQuery.isError || !postQuery.data) {
    return (
      <main className="mx-auto min-w-[1024px] max-w-[1500px] px-8 py-10">
        <ErrorState message={getApiErrorMessage(postQuery.error)} />
      </main>
    );
  }

  const post = postQuery.data;
  const comments = commentsQuery.data?.results ?? [];

  return (
    <main className="mx-auto grid min-w-[1024px] max-w-[1500px] grid-cols-[92px_minmax(0,760px)_300px] gap-12 px-8 py-11">
      <aside className="sticky top-32 h-fit">
        <div className="glint-panel flex flex-col items-center gap-5 rounded-[8px] px-4 py-6 text-sm text-[#7b7385]">
          <button
            type="button"
            onClick={() => likeMutation.mutate()}
            disabled={likeMutation.isPending}
            className="flex flex-col items-center gap-2 text-[#cc6d86] disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Like post"
          >
            <Heart
              className={post.liked_by_me ? 'h-6 w-6 fill-current' : 'h-6 w-6'}
              aria-hidden="true"
            />
            {compactNumber(post.like_count)}
          </button>
          <span className="flex flex-col items-center gap-2">
            <Star className="h-6 w-6 text-[#a68aca]" aria-hidden="true" />
            {post.category?.name ?? 'Post'}
          </span>
          <span className="flex flex-col items-center gap-2">
            <Eye className="h-6 w-6" aria-hidden="true" />
            {compactNumber(post.view_count)}
          </span>
          <span className="flex flex-col items-center gap-2">
            <MessageCircle className="h-6 w-6" aria-hidden="true" />
            {compactNumber(comments.length)}
          </span>
          <button
            type="button"
            className="flex flex-col items-center gap-2 transition hover:text-[#6d4db6]"
            aria-label="Share post"
          >
            <Share2 className="h-6 w-6" aria-hidden="true" />
            Share
          </button>
        </div>
      </aside>

      <article className="min-w-0">
        <header className="border-b border-[#e5ddec] pb-8">
          <h1 className="text-5xl font-semibold leading-tight tracking-normal text-[#2f2938]">
            {post.title}
          </h1>

          <div className="mt-7 flex flex-wrap items-center gap-5 text-sm text-[#777184]">
            <span className="flex items-center gap-3 font-medium text-[#332b3d]">
              <Avatar alt={post.author.username} src={post.author.avatar} />
              {post.author.username}
            </span>
            <span>{formatDate(post.published_at)}</span>
            <span>{post.status}</span>
            <span className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full bg-[#eee7f8] px-3 py-1 text-xs font-medium text-[#7352bb]"
                >
                  {tag.name}
                </span>
              ))}
            </span>
          </div>
        </header>

        {post.cover_image ? (
          <figure className="mt-9">
            <div
              className="overflow-hidden rounded-[8px] bg-[#eeeaf4] shadow-[0_18px_50px_rgba(68,54,86,0.14)]"
              style={{ aspectRatio: post.cover_aspect_ratio || 1.68 }}
            >
              <img
                src={post.cover_image}
                alt={post.title}
                className="h-full w-full object-cover"
              />
            </div>
            {post.excerpt ? (
              <figcaption className="mt-3 text-center text-sm text-[#8a8493]">
                {post.excerpt}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="prose prose-zinc mt-10 max-w-none whitespace-pre-wrap text-lg leading-9 text-[#3f3949]">
          {post.content}
        </div>

        <section className="mt-14 border-t border-[#e5ddec] pt-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[#2f2938]">
              Comments
            </h2>
            <span className="text-sm text-[#8a8493]">
              {compactNumber(comments.length)}
            </span>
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
                  className="rounded-[8px] border border-[#e8e0ef] bg-white/70 p-4"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <Avatar
                      alt={comment.author.username}
                      src={comment.author.avatar}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#30283a]">
                        {comment.author.username}
                      </p>
                      <p className="text-xs text-[#8a8493]">
                        {formatDate(comment.created_at)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-[#504958]">{comment.content}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No comments yet"
              message="Be the first to start the conversation."
            />
          )}

          <div className="mt-6 flex items-center gap-3 rounded-full border border-[#ddd4e7] bg-white/72 p-2">
            <Avatar alt="Current user" src={null} size="sm" />
            <input
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-[#aaa2b5]"
              placeholder="Write a comment"
            />
            <button
              type="button"
              onClick={() => commentMutation.mutate()}
              disabled={!commentText.trim() || commentMutation.isPending}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7d5cc6] text-white transition hover:bg-[#6d4db6]"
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
      </article>

      <aside className="sticky top-32 h-fit space-y-5">
        <div className="glint-panel rounded-[8px] p-6">
          <div className="flex items-center gap-3">
            <Avatar alt={post.author.username} src={post.author.avatar} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-[#2f2938]">
                {post.author.username}
              </p>
              <p className="mt-1 text-sm text-[#8a8493]">
                {post.author.is_verified ? 'Verified author' : 'Author'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="mt-5 h-10 w-full rounded-full border border-[#cdbde3] bg-white/70 text-sm font-medium text-[#7352bb] transition hover:bg-[#eee7f8]"
          >
            Follow
          </button>
        </div>

        <div className="glint-panel rounded-[8px] p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#514164]">
            <Tags className="h-4 w-4" aria-hidden="true" />
            Tags
          </div>
          {post.tags.length ? (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full border border-[#ded4ea] bg-white/60 px-3 py-1.5 text-xs text-[#6d647a]"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm leading-6 text-[#8a8493]">No tags on this post.</p>
          )}
        </div>
      </aside>
    </main>
  );
}
