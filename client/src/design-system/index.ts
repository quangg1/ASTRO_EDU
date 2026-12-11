/**
 * Canonical entry point for the design system.
 *
 * Prefer `import { Button, Card, … } from '@/design-system'` over deep imports
 * so that future moves of primitive files stay invisible to consumers.
 */

export { Button, ButtonLink, buttonVariants } from './primitives/Button'
export type { ButtonProps, ButtonLinkProps, ButtonVariant, ButtonSize } from './primitives/Button'

export { Card } from './primitives/Card'
export type { CardProps, CardElevation } from './primitives/Card'

export { SectionHeader } from './primitives/SectionHeader'
export type { SectionHeaderProps } from './primitives/SectionHeader'

export { Skeleton, SkeletonText, SkeletonCard, SkeletonGrid } from './primitives/Skeleton'

export { EmptyState } from './primitives/EmptyState'
export type { EmptyStateProps, EmptyStateTone } from './primitives/EmptyState'

export { CosmicBackdrop } from './primitives/CosmicBackdrop'
export type { CosmicBackdropProps } from './primitives/CosmicBackdrop'

export { OrbitLoader } from './primitives/OrbitLoader'

export { Input, Textarea } from './primitives/Input'
export type { InputProps, TextareaProps } from './primitives/Input'

export { Badge } from './primitives/Badge'
export type { BadgeProps, BadgeTone } from './primitives/Badge'

export { Dialog, DialogFooter, DialogCloseButton } from './primitives/Dialog'
export type { DialogProps } from './primitives/Dialog'

export { Tabs, Tab, TabList, TabPanel } from './primitives/Tabs'
export type { TabProps } from './primitives/Tabs'

export { Tooltip } from './primitives/Tooltip'
export type { TooltipProps } from './primitives/Tooltip'

export { ToastProvider, useToast } from './primitives/Toast'

export { Select } from './primitives/Select'
export type { SelectProps } from './primitives/Select'

export {
  space,
  radius,
  duration,
  easing,
  type SpaceKey,
  type RadiusKey,
  type DurationKey,
  type EasingKey,
} from './tokens/primitive'
