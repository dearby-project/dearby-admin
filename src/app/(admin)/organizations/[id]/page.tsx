import type { Metadata } from 'next';
import { OrganizationDetailPage } from '@/views/organization-detail';

export const metadata: Metadata = { title: '조직 상세' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrganizationDetailPage id={id} />;
}
