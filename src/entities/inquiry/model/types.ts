import type { ReviewStatus } from '@/shared/lib';

/** 지원팀 문의 하나(inquiry.md) */
export type Inquiry = {
  id: string;
  /** 로그인한 사용자가 보냈으면 그 사용자 id, 아니면 null */
  senderId: string | null;
  email: string;
  content: string;
  status: ReviewStatus;
  createdAt: string;
  reviewerId: string | null;
  reviewedAt: string | null;
};

export type InquiryPage = { items: Inquiry[]; totalCount: number };
