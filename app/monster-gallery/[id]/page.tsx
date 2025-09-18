import { redirect } from 'next/navigation';

export default async function MonsterGalleryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/gallery/${id}`);
}
