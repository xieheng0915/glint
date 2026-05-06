import { NewPostPage } from '@/components/pages/NewPostPage';

type EditPostPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function Page({ params }: EditPostPageProps) {
  const { slug } = await params;
  return <NewPostPage editSlug={slug} />;
}
