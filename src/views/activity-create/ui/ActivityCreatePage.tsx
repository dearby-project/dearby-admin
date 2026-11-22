'use client';

import { useActivityCreatePage } from '../model/useActivityCreatePage';
import { ActivityCreateView } from './ActivityCreateView';

/** 활동 추가(/activities/new): 프로그램을 먼저 고르러 가지 않고 한 화면에서 시리즈(새로 만들기 포함)와 활동을 함께 정한다 */
export function ActivityCreatePage() {
  const model = useActivityCreatePage();
  return (
    <ActivityCreateView choice={model.choice} onCreated={model.toActivity} />
  );
}
