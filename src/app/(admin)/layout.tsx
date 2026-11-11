import type { ReactNode } from 'react';
import { AdminGate } from '@/features/auth';
import { AdminShell } from '@/widgets/admin-shell';

// 운영자 화면은 모두 이 묶음 아래에 둔다. 운영자 판정(AdminGate)이 끝나야 메뉴와 화면을 그린다
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminGate>
      <AdminShell>{children}</AdminShell>
    </AdminGate>
  );
}
