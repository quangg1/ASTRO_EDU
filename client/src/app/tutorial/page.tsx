import { LearningPathHub, TutorialJourneyGuide } from '@/features/learning-path/public'

export const metadata = {
  title: 'Lộ trình học',
  description: 'Lộ trình học thiên văn 6 module — từ quy mô vũ trụ đến vũ trụ học.',
}

export default function TutorialPage() {
  return (
    <div className="relative">
      {/* Chừa chỗ cho AppHeader cố định (3.5rem) — trước đây banner bị header che. */}
      <div className="relative z-20 mx-auto max-w-[1300px] px-4 pt-20 sm:px-8 sm:pt-24">
        <TutorialJourneyGuide />
      </div>
      <LearningPathHub />
    </div>
  )
}
