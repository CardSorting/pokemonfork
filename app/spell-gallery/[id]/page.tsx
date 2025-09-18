import { redirect } from 'next/navigation';

export default async function SpellGalleryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/mtg-gallery/${id}`);
}
