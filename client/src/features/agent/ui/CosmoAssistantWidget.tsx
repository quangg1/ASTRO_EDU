'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCosmoVisibilityStore } from '../cosmoVisibility'
import clsx from 'clsx'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTutorContextStore } from '@/features/courses/public'
import { useAuthStore } from '@/features/auth/public'
import { postAgentMessage } from '../api/agentApi'
import {
  AgentChips,
  AgentSuggestionsRail,
  buildSessionContext,
  useAgentPageContext,
} from '@/features/agent/public'
import { inferSessionContextFromPath } from '@/features/agent/lib/inferSessionContextFromPath'
import { useAgentPageContextStore } from '@/features/agent/stores/useAgentPageContextStore'
import { useCosmoAssistantChat } from '@/features/agent/hooks/useCosmoAssistantChat'
import { depthLabelVi } from '@/data/learningPathCurriculum'
import { CosmoChatHistoryPanel } from '@/features/agent/ui/CosmoChatHistoryPanel'
import type { OpenCosmoAssistantDetail } from '@/features/agent/lib/openCosmoAssistant'
import type { SessionContext } from '@/features/agent/types'
import { isAgentQuizLocked } from '@/features/agent/lib/agentQuizLock'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { SearchParamsSuspense } from '@/components/layout/SearchParamsSuspense'
import { AssistantMarkdown } from './AssistantMarkdown'
import { COSMO_DOCK_RAIL_WIDTH, COSMO_ROBOT_SIZE, CosmoRobot } from './CosmoRobot'
import { useCosmoRobotMood } from '../hooks/useCosmoRobotMood'
import { COSMO_WELCOME_CUE } from '../lib/cosmoRobotMood'

function routeLabel(pathname: string): string | undefined {
  if (!pathname || pathname === '/') return 'Trang chủ'
  if (pathname.startsWith('/courses/')) return 'Trang khóa học'
  if (pathname.startsWith('/courses')) return 'Danh sách khóa học'
  if (pathname.startsWith('/explore')) return 'Khám phá'
  if (pathname.startsWith('/tutorial/')) return 'Bài học lộ trình'
  if (pathname.startsWith('/dashboard')) return 'Dashboard'
  if (pathname.startsWith('/my-courses')) return 'Khóa học của tôi'
  if (pathname.startsWith('/studio')) return 'Studio'
  if (pathname.startsWith('/calendar')) return 'Lịch Thiên Văn'
  return undefined
}

function contextTag(sessionContext: SessionContext): string | null {
  if (sessionContext.surface === 'learning_path' && sessionContext.lessonTitle) {
    return `🤖 Đang trợ lý cho bài: ${sessionContext.lessonTitle}`
  }
  if (sessionContext.surface === 'explore') {
    if (sessionContext.planet === 'sky' && sessionContext.skyContext?.pinnedTargetLabel) {
      return `🤖 La bàn · ${sessionContext.skyContext.pinnedTargetLabel}`
    }
    if (sessionContext.planet === 'earth') {
      const ma =
        sessionContext.narrativeBeatTimeMa ??
        sessionContext.stageTimeMa
      const beat = sessionContext.narrativeBeatName
      const fossil = sessionContext.focusedFossilName
      const site = sessionContext.selectedSite?.nameVi
      if (ma != null) {
        let tag = `🤖 Khám phá · Trái Đất ${ma} Ma`
        if (beat) tag += ` · ${beat}`
        if (fossil) tag += ` · ${fossil}`
        else if (site) tag += ` · ${site}`
        return tag
      }
    }
    return '🤖 Khám phá · ngữ cảnh hiện tại'
  }
  if (sessionContext.surface === 'course' && sessionContext.lessonTitle) {
    return `🤖 Khóa học · ${sessionContext.lessonTitle}`
  }
  if (sessionContext.surface === 'calendar') {
    if (sessionContext.calendarEventTitle) {
      return `🤖 Lịch · ${sessionContext.calendarEventTitle}`
    }
    return '🤖 Lịch Thiên Văn'
  }
  return null
}

function CosmoAssistantInner() {
  const pathname = usePathname()
  const router = useRouter()
  const { user } = useAuthStore()
  const pageAgentReact = useAgentPageContext()
  const pageAgentStore = useAgentPageContextStore((s) => s.pageContext)
  const pageAgent = pageAgentStore ?? pageAgentReact
  const { mode, course, requestAgentOpen, setRequestAgentOpen } = useTutorContextStore()
  const [open, setOpen] = useState(false)
  // Hướng dẫn / story tour / sổ thám hiểm đang mở → tạm ẩn robot (khung chat đang mở thì giữ nguyên).
  const hiddenByOverlay = useCosmoVisibilityStore((s) => s.hiddenBy.length > 0)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, px: 0, py: 0 })
  const [mounted, setMounted] = useState(false)
  const [guestLoading, setGuestLoading] = useState(false)
  const [guestMessages, setGuestMessages] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; content: string }>
  >([])
  const [guestInput, setGuestInput] = useState('')
  const [guestError, setGuestError] = useState<string | null>(null)
  const [attachmentImage, setAttachmentImage] = useState<{ base64: string; type: string } | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const listEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isCourseMode = mode === 'course' && course
  const sessionContext = useMemo(() => {
    if (pageAgent?.sessionContext) return pageAgent.sessionContext
    const inferred = inferSessionContextFromPath(pathname || '')
    if (inferred) return inferred
    const path = pathname || '/'
    if (path.startsWith('/studio')) {
      const inferredStudio = inferSessionContextFromPath(path)
      if (inferredStudio) return inferredStudio
    }
    return buildSessionContext({
      pathname: path,
      surface: isCourseMode ? 'course' : 'general',
      courseSlug: course?.courseSlug,
      routeLabel: routeLabel(path),
    })
  }, [pageAgent?.sessionContext, pathname, isCourseMode, course?.courseSlug])

  const chat = useCosmoAssistantChat({
    sessionContext,
    learnerSnapshot: pageAgent?.learnerSnapshot,
    onSuggestDepth: pageAgent?.onSuggestDepth,
  })

  const tag = contextTag(sessionContext)
  const quizLocked = isAgentQuizLocked(sessionContext)
  const isContextual = chat.isContextual
  const canUseAI = !!user && !quizLocked
  // Điện thoại: robot 112 px đè lên chữ bài học / thanh thời gian → thu nhỏ khi chat đang đóng.
  const [narrowScreen, setNarrowScreen] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const sync = () => setNarrowScreen(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const messages = canUseAI ? chat.messages : guestMessages
  const input = canUseAI ? chat.input : guestInput
  const setInput = canUseAI ? chat.setInput : setGuestInput
  const loading = canUseAI ? chat.loading : guestLoading
  const error = canUseAI ? chat.error : guestError
  // Chat stream: `loading` tắt khi có token đầu tiên; tin assistant mang `streaming: true` tới khi xong.
  const streaming = messages.some(
    (m) =>
      m.role === 'assistant' &&
      'streaming' in m &&
      (m as { streaming?: boolean }).streaming === true &&
      m.content.length > 0,
  )
  const robot = useCosmoRobotMood({
    waiting: loading && !streaming,
    streaming,
    error,
    typing: open && input.trim().length > 0,
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (requestAgentOpen) {
      setOpen(true)
      setRequestAgentOpen(false)
    }
  }, [requestAgentOpen, setRequestAgentOpen])

  useEffect(() => {
    if (quizLocked && open) setOpen(false)
  }, [quizLocked, open])

  useEffect(() => {
    const onOpen = (e: Event) => {
      if (isAgentQuizLocked(sessionContext)) return
      const detail = (e as CustomEvent<OpenCosmoAssistantDetail>).detail
      setOpen(true)
      if (detail?.prompt) {
        if (user) chat.setInput(detail.prompt)
        else setGuestInput(detail.prompt)
      }
    }
    window.addEventListener('galaxies:agent-open', onOpen)
    return () => window.removeEventListener('galaxies:agent-open', onOpen)
  }, [user, chat.setInput, sessionContext])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const onDragStart = (e: React.MouseEvent) => {
    setDragging(true)
    dragStart.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }
    e.preventDefault()
  }

  useEffect(() => {
    if (!dragging) return
    const onMove = (e: MouseEvent) => {
      setPos({
        x: dragStart.current.px + (e.clientX - dragStart.current.x),
        y: dragStart.current.py + (e.clientY - dragStart.current.y),
      })
    }
    const onUp = () => setDragging(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [dragging])

  const closePanel = useCallback(() => {
    setOpen(false)
    setHistoryOpen(false)
  }, [])

  const applyImageFromFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/)
      const base64 = match ? match[2] : dataUrl
      const type = file.type || 'image/jpeg'
      setAttachmentImage({ base64, type })
    }
    reader.readAsDataURL(file)
  }, [])

  const onAttachImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    applyImageFromFile(file)
    e.target.value = ''
  }

  const handlePasteImage = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const cd = e.clipboardData
    if (!cd) return
    for (let i = 0; i < cd.items.length; i++) {
      const item = cd.items[i]
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          e.preventDefault()
          applyImageFromFile(file)
          return
        }
      }
    }
  }

  const sendGuest = async () => {
    const text = guestInput.trim()
    if (!text || guestLoading) return
    robot.reactToUserMessage(text)
    setGuestInput('')
    setGuestError(null)
    const userMsg = { id: `u-${Date.now()}`, role: 'user' as const, content: text }
    const next = [...guestMessages, userMsg]
    setGuestMessages(next)
    setGuestLoading(true)
    try {
      // Khách đi cùng pipeline của API (phiên demo, RAG, hạn mức riêng) thay vì gọi thẳng dịch vụ Python.
      const res = await postAgentMessage({
        messages: next.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        sessionContext,
        stream: false,
      })
      if (!res.success) {
        setGuestError(res.error || 'Lỗi kết nối')
        return
      }
      setGuestMessages((m) => [
        ...m,
        { id: `a-${Date.now()}`, role: 'assistant', content: res.message?.content ?? '' },
      ])
    } catch {
      setGuestError('Trợ lý AI tạm thời không khả dụng.')
    } finally {
      setGuestLoading(false)
    }
  }

  const handleSend = () => {
    if (!canUseAI) {
      void sendGuest()
      return
    }
    const text = chat.input.trim()
    if (!text && !attachmentImage) return
    if (text) robot.reactToUserMessage(text)
    const snap = attachmentImage
      ? { base64: attachmentImage.base64, mediaType: attachmentImage.type }
      : undefined
    if (snap) setAttachmentImage(null)
    void chat.send(chat.input, { image: snap })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const isEmptyChat = messages.length === 0 && !loading
  const showHero = open && isEmptyChat
  const showDock = open && !isEmptyChat

  const welcomeMessage = useMemo(() => {
    if (!canUseAI) {
      return 'Mình là Cosmo — trợ lý thiên văn. Bạn hỏi thử vài câu ngay được; đăng nhập để hỏi nhiều hơn và lưu hội thoại.'
    }
    if (sessionContext.coachTrigger === 'quiz_failed') {
      return 'Bạn vừa chưa đạt quiz ôn — hỏi mình theo hướng gợi mở, mình sẽ giúp!'
    }
    if (isContextual) {
      return 'Hỏi mình về nội dung đang xem — mình đã nạp ngữ cảnh trang này rồi!'
    }
    return 'Chào bạn! Hỏi về Trái Đất, hóa thạch, thiên văn hoặc nhờ mở Khám phá.'
  }, [canUseAI, sessionContext.coachTrigger, isContextual])

  const promptChips =
    chat.fallbackChips.length > 0
      ? chat.fallbackChips
      : chat.defaultSuggestions.map((s) => ({ label: s, action: 'prompt' as const }))

  const { cueMood } = robot
  useEffect(() => {
    if (!showHero) return
    const t = window.setTimeout(() => cueMood(COSMO_WELCOME_CUE), 500)
    return () => window.clearTimeout(t)
  }, [showHero, cueMood])

  const panelHeight = isContextual
    ? 'h-[min(640px,72vh)]'
    : 'h-[min(680px,calc(100vh-5rem))]'

  const panelShellClass =
    'flex w-full flex-col overflow-hidden rounded-2xl animate-slide-up-fade pointer-events-auto shrink-0'

  const inputBar = (
    <div className="relative z-10 shrink-0 border-t border-cyan-400/15 bg-[rgba(6,22,42,0.98)] p-3">
      {canUseAI && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onAttachImage}
          aria-label="Đính kèm ảnh"
        />
      )}
      {canUseAI && attachmentImage && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-ds-border bg-ds-surface/50 p-1.5 pr-2">
          <img
            src={`data:${attachmentImage.type};base64,${attachmentImage.base64}`}
            alt=""
            className="h-11 w-11 shrink-0 rounded-lg object-cover"
          />
          <span className="flex-1 truncate text-xs text-ds-muted">Ảnh đính kèm</span>
          <button
            type="button"
            onClick={() => setAttachmentImage(null)}
            className="shrink-0 px-1 text-lg leading-none text-ds-muted hover:text-white"
            aria-label="Bỏ ảnh"
          >
            ×
          </button>
        </div>
      )}
      <div className="flex items-end gap-2 rounded-xl border border-cyan-400/20 bg-ds-surface/70 focus-within:border-cyan-400/40">
        {canUseAI && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="m-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ds-muted transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Đính kèm ảnh"
            disabled={loading}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
              />
            </svg>
          </button>
        )}
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={canUseAI ? handlePasteImage : undefined}
          rows={2}
          placeholder={
            canUseAI
              ? attachmentImage
                ? 'Hỏi về ảnh này…'
                : 'Hỏi CosmoLearn AI…'
              : 'Hỏi thử Cosmo một câu…'
          }
          className="max-h-28 min-h-[44px] flex-1 resize-none bg-transparent px-1 py-2.5 text-sm text-white placeholder:text-ds-subtle focus:outline-none"
          disabled={loading}
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={loading || (!input.trim() && !attachmentImage)}
          className="m-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cyan-400 transition-all hover:bg-cyan-400/15 hover:text-ds-text disabled:cursor-not-allowed disabled:opacity-35"
          aria-label="Gửi"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </div>
  )

  const fab = quizLocked || (hiddenByOverlay && !open) ? null : (
    <div className="cosmo-assistant-portal pointer-events-none fixed inset-0 z-[1001]">
      <div
        className={clsx(
          'pointer-events-auto fixed z-[1002] flex flex-col items-end',
          'right-0 pr-[env(safe-area-inset-right,0px)]',
          'bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] md:bottom-[env(safe-area-inset-bottom,0px)]',
        )}
        data-ai-tutor-fab
        data-cosmo-assistant-fab
        data-explore-tour="cosmo-fab"
      >
        {!open && (
          <CosmoRobot
            interactive
            state={robot.state}
            onClick={() => setOpen(true)}
            size={narrowScreen ? 64 : COSMO_ROBOT_SIZE.peek}
            title={tag ?? 'Mở CosmoLearn AI'}
            className="mb-1 mr-1 animate-slide-up-fade md:mb-2 md:mr-2"
          />
        )}

        {open && (
          <div
            data-ai-tutor-panel
            data-cosmo-assistant-panel
            className={clsx(panelShellClass, panelHeight, 'relative')}
            style={{
              width: 'min(560px, calc(100vw - 16px - env(safe-area-inset-right, 0px)))',
              minHeight: isContextual ? 'min(480px, 62vh)' : 'min(520px, 68vh)',
              maxHeight:
                'min(720px, calc(100vh - 3.5rem - env(safe-area-inset-bottom, 0px)))',
              transform: pos.x || pos.y ? `translate(${pos.x}px, ${pos.y}px)` : undefined,
              background:
                'linear-gradient(180deg, rgba(10, 25, 47, 0.97) 0%, rgba(6, 22, 42, 0.98) 100%)',
              boxShadow: '0 0 0 1px rgba(6, 182, 212, 0.25), 0 24px 48px rgba(0,0,0,0.5)',
            }}
            role="dialog"
            aria-label="CosmoLearn AI"
          >
          <div
            className="flex shrink-0 cursor-grab items-center justify-between border-b border-cyan-400/20 px-4 py-3 active:cursor-grabbing select-none"
            onMouseDown={onDragStart}
          >
            <div className="min-w-0 flex-1 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-ds-accent">CosmoLearn AI</span>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] text-cyan-200/80">
                  Cosmo
                </span>
              </div>
              {tag ? (
                <p className="mt-1 truncate text-[11px] text-ds-text/85">{tag}</p>
              ) : (
                <p className="mt-0.5 text-[11px] text-ds-subtle">Chế độ tổng quan</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {canUseAI && (
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ds-muted transition-colors hover:bg-white/10 hover:text-cyan-200"
                  aria-label="Lịch sử chat"
                  title="Lịch sử chat"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.75}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ds-muted transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Đóng"
              >
                ×
              </button>
            </div>
          </div>

          {canUseAI && (
            <CosmoChatHistoryPanel
              open={historyOpen}
              onClose={() => setHistoryOpen(false)}
              activeSessionId={chat.sessionId}
              onNewChat={() => chat.startNewConversation()}
              onSelectSession={async (sessionId) => {
                const ok = await chat.loadHistorySession(sessionId)
                if (!ok) chat.setError('Không mở được cuộc trò chuyện này.')
              }}
            />
          )}

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {showHero ? (
              <>
              <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
                <div className="flex min-h-full flex-col items-center justify-start px-4 pb-6 pt-5">
                  <CosmoRobot
                    state={robot.state}
                    size={COSMO_ROBOT_SIZE.hero}
                    gaze="down"
                    decorative={false}
                    className="shrink-0"
                  />
                  <div
                    className="relative mt-4 w-full max-w-[92%] rounded-2xl rounded-bl-sm border border-cyan-400/30 bg-gradient-to-br from-cyan-500/15 to-cyan-900/10 px-4 py-3 text-center text-sm leading-relaxed text-cyan-50/95 shadow-[0_0_24px_rgba(6,182,212,0.12)]"
                    role="status"
                  >
                    <span className="absolute -top-2 left-8 h-3 w-3 rotate-45 border-l border-t border-cyan-400/30 bg-cyan-500/15" />
                    {welcomeMessage}
                  </div>

                  {!canUseAI && (
                    <Link
                      href={`/login?redirect=${encodeURIComponent(pathname || '/')}`}
                      className="mt-3 inline-block text-xs font-medium text-cyan-300 underline-offset-2 hover:underline"
                    >
                      Đăng nhập để hỏi nhiều hơn
                    </Link>
                  )}

                  {canUseAI && sessionContext.surface === 'learning_path' && sessionContext.lessonTitle && (
                    <button
                      type="button"
                      onClick={() => chat.explainActiveSection()}
                      className="mt-4 w-full max-w-[92%] rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2.5 text-left text-xs text-ds-text hover:bg-ds-accent/15"
                    >
                      {sessionContext.activeSectionTitle
                        ? `📖 Giải thích mục đang đọc: “${sessionContext.activeSectionTitle}”`
                        : `📖 Giải thích bài “${sessionContext.lessonTitle}”`}
                    </button>
                  )}

                  {canUseAI && promptChips.length > 0 && (
                    <AgentChips
                      variant="prominent"
                      chips={promptChips}
                      onChip={(c) => {
                        if (c.action === 'prompt') chat.setInput(c.label)
                        else chat.handleChip(c)
                      }}
                      className="mt-5 px-1"
                    />
                  )}
                </div>
              </div>
                {inputBar}
              </>
            ) : (
              <div className="flex min-h-0 flex-1 overflow-hidden">
                {showDock && (
                  <aside
                    className="relative z-0 flex shrink-0 flex-col items-center justify-end overflow-hidden border-r border-cyan-400/15 bg-gradient-to-b from-cyan-950/40 to-transparent pb-2 pt-2"
                    style={{ width: COSMO_DOCK_RAIL_WIDTH }}
                    aria-hidden
                  >
                    <CosmoRobot
                      state={robot.state}
                      size={COSMO_ROBOT_SIZE.dock}
                      gaze="right"
                      className="shrink-0"
                    />
                  </aside>
                )}
                <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col">
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <div className="space-y-3 p-3 sm:p-4">
                {!canUseAI && (
                  <p className="px-2 pb-1 text-center text-[11px] text-gray-400">
                    Bản dùng thử — vài câu hỏi miễn phí.{' '}
                    <Link href={`/login?redirect=${encodeURIComponent(pathname || '/')}`} className="text-cyan-300 hover:underline">
                      Đăng nhập
                    </Link>{' '}
                    để hỏi nhiều hơn và lưu hội thoại.
                  </p>
                )}

                {canUseAI && chat.depthBanner && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                    <p>{chat.depthBanner.reason}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="rounded-lg bg-amber-500/25 px-2 py-1 hover:bg-amber-500/40"
                        onClick={() => {
                          void chat.postDepthPreference(chat.depthBanner!.depth)
                          chat.onSuggestDepth?.(chat.depthBanner!.depth, chat.depthBanner!.reason)
                          chat.setDepthBanner(null)
                        }}
                      >
                        Chuyển sang {depthLabelVi(chat.depthBanner.depth)}
                      </button>
                      <button
                        type="button"
                        className="rounded-lg px-2 py-1 text-amber-200/70 hover:text-amber-100"
                        onClick={() => chat.setDepthBanner(null)}
                      >
                        Giữ mức hiện tại
                      </button>
                    </div>
                  </div>
                )}

                {canUseAI &&
                  sessionContext.surface === 'learning_path' &&
                  sessionContext.lessonTitle &&
                  !showHero && (
                    <button
                      type="button"
                      onClick={() => chat.explainActiveSection()}
                      className="w-full rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-left text-xs text-ds-text hover:bg-ds-accent/15"
                    >
                      {sessionContext.activeSectionTitle
                        ? `📖 Giải thích mục đang đọc: “${sessionContext.activeSectionTitle}”`
                        : `📖 Giải thích bài “${sessionContext.lessonTitle}”`}
                    </button>
                  )}

                {messages.map((m) => {
              const assistantActions =
                m.role === 'assistant' &&
                'actions' in m &&
                Array.isArray(m.actions) &&
                m.actions.length > 0
                  ? m.actions
                  : null
              return (
              <div key={m.id} className={clsx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div
                  className={clsx(
                    'rounded-2xl text-sm',
                    m.role === 'user' ? 'max-w-[88%]' : 'max-w-[min(100%,42rem)] w-full',
                    m.role === 'user'
                      ? 'border border-cyan-400/30 bg-cyan-500/25 px-3 py-2.5 text-cyan-50'
                      : 'border border-ds-border bg-white/5 px-4 py-3.5 text-gray-100',
                  )}
                >
                  {m.role === 'assistant' ? (
                    <AssistantMarkdown
                      source={
                        m.content ||
                        ('streaming' in m && (m as { streaming?: boolean }).streaming ? '…' : '')
                      }
                    />
                  ) : (
                    <>
                      {m.role === 'user' &&
                        'imageAttachment' in m &&
                        m.imageAttachment &&
                        typeof m.imageAttachment === 'object' &&
                        'mediaType' in m.imageAttachment &&
                        'base64' in m.imageAttachment && (
                          <div className="mb-2 overflow-hidden rounded-xl border border-ds-border bg-ds-surface/60">
                            <img
                              src={`data:${String(m.imageAttachment.mediaType)};base64,${String(m.imageAttachment.base64)}`}
                              alt=""
                              className="max-h-40 w-full object-contain"
                            />
                          </div>
                        )}
                      {m.content}
                    </>
                  )}
                  {m.role === 'assistant' &&
                  !('streaming' in m && (m as { streaming?: boolean }).streaming) &&
                  m.content ? (
                    <div className="mt-2 flex items-center gap-1.5 opacity-70 hover:opacity-100">
                      <button
                        type="button"
                        title="Hữu ích"
                        className="p-1 rounded-md hover:bg-emerald-500/20 text-ds-muted hover:text-emerald-300"
                        onClick={() => void chat.submitFeedback(m.id, 1)}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        title="Chưa hữu ích"
                        className="p-1 rounded-md hover:bg-rose-500/20 text-ds-muted hover:text-rose-300"
                        onClick={() => void chat.submitFeedback(m.id, -1)}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ) : null}
                  {m.role === 'assistant' && 'sources' in m && Array.isArray(m.sources) && m.sources.length ? (
                    <details className="mt-2 rounded-lg border border-white/10 bg-black/20 px-2.5 py-1.5 text-xs text-ds-muted">
                      <summary className="cursor-pointer select-none text-ds-subtle hover:text-ds-text">
                        Nguồn tham khảo ({m.sources.length})
                      </summary>
                      <ol className="mt-1.5 space-y-1">
                        {m.sources.map((s) => (
                          <li key={s.n} className="flex gap-1.5">
                            <span className="font-mono text-ds-accent">[{s.n}]</span>
                            {s.href ? (
                              <a
                                href={s.href}
                                className="min-w-0 truncate text-ds-text hover:underline"
                                title={s.section ? `${s.title} › ${s.section}` : s.title}
                              >
                                {s.title}
                                {s.section ? <span className="text-ds-subtle"> › {s.section}</span> : null}
                              </a>
                            ) : (
                              <span className="min-w-0 truncate text-ds-text">
                                {s.title}
                                {s.section ? <span className="text-ds-subtle"> › {s.section}</span> : null}
                              </span>
                            )}
                          </li>
                        ))}
                      </ol>
                    </details>
                  ) : null}
                  {assistantActions ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {assistantActions.map((a, i) => (
                        <button
                          key={i}
                          type="button"
                          className="rounded-lg border border-cyan-400/35 bg-ds-accent/15 px-2 py-1 text-xs text-ds-text hover:opacity-90/35"
                          onClick={() => chat.runAction(a, closePanel)}
                        >
                          {a.type === 'go_to_explore'
                            ? `Khám phá ${a.stageTime} Ma`
                            : a.type === 'focus_showcase_entity'
                              ? `Xem ${a.entityName || a.entityId.replace(/^planet-|^moon-|^sc-/, '').replace(/-/g, ' ')}`
                            : a.type === 'open_lesson'
                              ? `Mở bài: ${a.lessonSlug}`
                              : a.type}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            )})}

                      {loading &&
                        !messages.some(
                          (m) =>
                            m.role === 'assistant' &&
                            'streaming' in m &&
                            (m as { streaming?: boolean }).streaming &&
                            m.content.length > 0,
                        ) && (
                          <p className="animate-pulse text-xs text-ds-subtle">Đang suy nghĩ…</p>
                        )}
                      {error && <p className="text-xs text-red-300">{error}</p>}
                      {canUseAI && chat.dailyQuestionsRemaining != null && !error ? (
                        <p className="text-[11px] text-ds-subtle">
                          {chat.dailyQuestionsRemaining > 0
                            ? `Còn ${chat.dailyQuestionsRemaining} câu hỏi hôm nay`
                            : 'Đã hết lượt hỏi hôm nay — làm mới lúc 0h'}
                        </p>
                      ) : null}
                      <div ref={listEndRef} />
                    </div>
                  </div>

                  {canUseAI &&
                    (chat.relatedLessons.length > 0 ||
                      chat.communityThreads.length > 0 ||
                      chat.fallbackChips.length > 0) && (
                      <AgentSuggestionsRail
                        lessonChips={chat.relatedLessons.map((l) => ({
                          label: l.title,
                          action: 'open_lp_lesson',
                          lessonId: l.lessonId,
                          moduleId: l.moduleId,
                          nodeId: l.nodeId,
                        }))}
                        communityChips={chat.communityThreads.map((t) => ({
                          label: t.title.length > 42 ? `${t.title.slice(0, 42)}…` : t.title,
                          action: 'community_thread',
                          href: t.href,
                        }))}
                        fallbackChips={chat.fallbackChips}
                        onChip={(c) => {
                          if (c.action === 'prompt') {
                            chat.setInput(c.label)
                            return
                          }
                          if (c.action === 'community_thread' && c.href) {
                            router.push(c.href)
                            closePanel()
                            return
                          }
                          if (c.action === 'open_lp_lesson') {
                            chat.navigateLpLesson(c, closePanel)
                            return
                          }
                          chat.handleChip(c)
                        }}
                      />
                    )}
                  {inputBar}
                </div>
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  )

  if (!mounted || typeof document === 'undefined') return null
  if (!fab) return null
  return createPortal(fab, document.body)
}

export function CosmoAssistantWidget() {
  return (
    <SearchParamsSuspense fallback={null}>
      <CosmoAssistantInner />
    </SearchParamsSuspense>
  )
}
