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
    <div className="columns-3 gap-7 [column-fill:_balance] 2xl:columns-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} tone={tone} variant={variant} />
      ))}
    </div>
  );
}
