import { redirect } from 'next/navigation';

// 첫 화면은 아직 따로 없어 직무 분류로 보낸다
export default function Home() {
  redirect('/job-categories');
}
