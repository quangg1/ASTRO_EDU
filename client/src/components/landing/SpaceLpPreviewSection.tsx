'use client'

import { motion } from 'framer-motion'
import type { LearningModule } from '@/data/learningPathCurriculum'
import { SpaceMissionCard } from '@/components/space-premium'
import { useT } from '@/i18n/public'
import { SectionHeader } from '@/design-system'

const BADGE_KEYS = [
  'landing.lpBadgeBeginner',
  'landing.lpBadgeExplorer',
  'landing.lpBadgeResearcher',
  'landing.lpBadgeBeginner',
  'landing.lpBadgeExplorer',
  'landing.lpBadgeAdvanced',
] as const

export function SpaceLpPreviewSection({ modules }: { modules: LearningModule[] }) {
  const { t } = useT()
  const slice = modules.slice(0, 6)

  return (
    <section id="learning-preview" className="relative border-t border-white/[0.05] bg-ds-base py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <SectionHeader
          className="mb-14"
          eyebrow={t('landing.lpPreviewPath')}
          title={t('landing.lpPreviewChoose')}
          description={t('landing.lpPreviewDescAlt')}
        />

        <motion.div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-40px' }}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.08 } },
          }}
        >
          {slice.map((mod, i) => (
            <motion.div
              key={mod.id}
              variants={{
                hidden: { opacity: 0, y: 24 },
                show: { opacity: 1, y: 0, transition: { duration: 0.45 } },
              }}
            >
              <SpaceMissionCard
                title={mod.titleVi}
                metaPrimary={t('landing.lpPreviewTopics', { count: mod.nodes.length })}
                metaSecondary={t('landing.lpModuleOrder', { order: mod.order })}
                badge={t(BADGE_KEYS[i % BADGE_KEYS.length])}
                progressLabel={t('landing.lpPreviewEnter')}
                href={`/tutorial/${mod.id}`}
                moduleId={mod.id}
                emoji={mod.emoji}
                featured={i === 0}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
