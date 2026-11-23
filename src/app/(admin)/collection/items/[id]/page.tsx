import type { Metadata } from 'next';
import { CollectionItemPage } from '@/views/collection-item';

export const metadata: Metadata = { title: '수집 결과' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CollectionItemPage id={id} />;
}
