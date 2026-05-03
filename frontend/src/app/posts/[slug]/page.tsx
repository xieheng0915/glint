import { PostDetailPage } from '@/components/pages/PostDetailPage';

type PostPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function Page({ params }: PostPageProps) {
  const { slug } = await params;
  return <PostDetailPage slug={slug} />;
}
