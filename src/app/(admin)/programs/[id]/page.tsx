import type { Metadata } from 'next';
import { ProgramDetailPage } from '@/views/program-detail';

export const metadata: Metadata = { title: '프로그램 상세' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProgramDetailPage id={id} />;
}
