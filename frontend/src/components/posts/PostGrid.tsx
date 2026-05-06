import { PostCard } from '@/components/posts/PostCard';
import { EmptyState } from '@/components/ui/StatusState';
import type { PostCard as PostCardType } from '@/lib/api';

type PostGridProps = {
  posts: PostCardType[];
  tone?: 'day' | 'night';
  variant?: 'default' | 'coverOnly';
};

export function PostGrid({ posts, tone = 'day', variant = 'default' }: PostGridProps) {
  if (!posts.length) {
    return (
      <EmptyState
        title="No published posts yet"
        message="Published posts will appear here when the API returns them."
      />
    );
  }

  return (
    <div
      className={
        variant === 'coverOnly'
          ? 'w-full columns-[clamp(8.5rem,12vw,10.75rem)] gap-[clamp(0.75rem,1.3vw,1rem)]'
          : 'grid w-full items-start gap-[clamp(1rem,1.8vw,1.5rem)] [grid-template-columns:repeat(auto-fit,minmax(clamp(12rem,18vw,16rem),1fr))]'
      }
    >
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          tone={tone}
          variant={variant}
          className={variant === 'coverOnly' ? 'mb-[clamp(0.75rem,1.3vw,1rem)] break-inside-avoid' : undefined}
        />
      ))}
    </div>
  );
}
