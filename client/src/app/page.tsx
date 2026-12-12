import { LandingPageChrome } from '@/components/landing/LandingPageChrome'
import { SpaceHeroSection } from '@/components/landing/SpaceHeroSection'
import { LandingFeaturesSection } from '@/components/landing/LandingFeaturesSection'
import { LandingSkySitesSection } from '@/components/landing/LandingSkySitesSection'
import { SpaceLpPreviewSection } from '@/components/landing/SpaceLpPreviewSection'
import { CoursesSection } from '@/components/landing/CoursesSection'
import { LandingAudienceSection } from '@/components/landing/LandingAudienceSection'
import { CTASection } from '@/components/landing/CTASection'
import { LandingFooter } from '@/components/landing/LandingFooter'
import { LandingMotionConfig } from '@/components/landing/LandingMotionConfig'
import { fetchPublicCoursesServer, fetchLearningPathModulesServer } from '@/lib/server/coursesServer'
import { FEATURE_COURSES } from '@/lib/featureFlags'

export default async function HomePage() {
  const [courses, modules] = await Promise.all([
    // Khóa học đang tạm tắt — khỏi gọi API.
    FEATURE_COURSES ? fetchPublicCoursesServer() : Promise.resolve([]),
    fetchLearningPathModulesServer(),
  ])
  return (
    <main className="min-h-screen space-premium relative isolate" style={{ background: 'var(--sp-bg)' }}>
      <LandingMotionConfig>
      <LandingPageChrome />
      <SpaceHeroSection />
      <LandingFeaturesSection />
      <LandingSkySitesSection />
      {modules.length > 0 ? <SpaceLpPreviewSection modules={modules} /> : null}
      {courses.length > 0 ? (
        <div id="courses" className="relative bg-ds-base border-t border-white/[0.06]">
          <CoursesSection courses={courses} loading={false} />
        </div>
      ) : null}
      <LandingAudienceSection />
      <CTASection />
      <LandingFooter />
      </LandingMotionConfig>
    </main>
  )
}
