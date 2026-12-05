<template>
  <div
    v-if="widgetVisible"
    ref="widgetElement"
    class="group fixed right-[max(1.15rem,env(safe-area-inset-right))] bottom-[max(1.05rem,env(safe-area-inset-bottom))] z-[1100] flex h-36 w-24 items-end justify-center overflow-visible cursor-grab touch-none select-none opacity-90 transition-opacity duration-[180ms] ease-out hover:opacity-100 focus-within:opacity-100 max-[860px]:hidden motion-reduce:transition-none"
    :class="{ 'cursor-grabbing opacity-80': dragging, 'opacity-100': bubbleVisible }"
    :style="widgetStyle"
    @pointerdown="startDrag"
    @mouseenter="handlePointerEnter"
    @mouseleave="handlePointerLeave"
  >
    <button
      class="feedback-widget-close group-hover:opacity-100 group-focus-within:opacity-100"
      type="button"
      :aria-label="$t('translationFeedback.widgetClose')"
      :title="$t('translationFeedback.widgetClose')"
      @pointerdown.stop
      @click.stop="dismissWidget"
    >
      <Icon icon="lucide:x" aria-hidden="true" />
    </button>

    <TranslationFeedbackWidgetBubble :text="bubbleText" :visible="bubbleVisible" />

    <button
      class="feedback-flat-control grid h-full w-full cursor-[inherit] items-end justify-items-center border-0 bg-transparent p-0 text-inherit focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--info-1)] focus-visible:outline-offset-3"
      type="button"
      :aria-label="$t('translationFeedback.widgetLabel')"
      aria-describedby="translation-feedback-widget-bubble"
      @click="openPage"
      @focus="handleFocus"
      @blur="handlePointerLeave"
    >
      <MinecraftPlayerModel
        :activity="activity"
        :duration="ACTIVITY_DURATION[activity]"
        :activity-revision="activityRevision"
        :speaking="bubbleVisible"
      />
    </button>
  </div>

  <button
    v-else-if="visible"
    class="feedback-widget-restore max-[860px]:hidden"
    type="button"
    :aria-label="$t('translationFeedback.widgetRestore')"
    @click="restoreWidget"
  >
    <Icon icon="lucide:rotate-ccw" aria-hidden="true" />
    {{ $t('translationFeedback.widgetRestore') }}
  </button>
</template>

<script setup lang="ts">
import {
  defaultWindow,
  useDocumentVisibility,
  useEventListener,
  useMediaQuery,
  useMounted,
  useStorage,
  useTimeoutFn,
  whenever,
} from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import MinecraftPlayerModel from '@/components/MinecraftPlayerModel.vue'
import TranslationFeedbackWidgetBubble from '@/components/TranslationFeedbackWidgetBubble.vue'
import { getTranslationFeedbackWidgetCopy } from '@/locales/translationFeedbackWidget'
import { isAprilFoolsSkippedPath } from '@/utils/aprilFools'

const DRAG_THRESHOLD = 5
const MIN_VIEWPORT_MARGIN = 8
const IDLE_DELAY = 8_000
const ACTIVITY_THROTTLE = 400
const EVENT_COOLDOWN = 1_200
const SCROLL_THROTTLE = 360
const SCROLL_SETTLE_DELAY = 320
const DISMISSED_STORAGE_KEY = 'vmct.translation-feedback-widget.dismissed'

type WidgetActivity = 'idle' | 'wave' | 'walk' | 'jump' | 'cheer' | 'point'
const ACTIVITY_DURATION: Record<WidgetActivity, number> = {
  idle: 0,
  wave: 1_350,
  walk: 2_600,
  jump: 1_200,
  cheer: 1_200,
  point: 1_500,
}

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const isMobile = useMediaQuery('(max-width: 860px)')
const dismissed = useStorage<string | null>(DISMISSED_STORAGE_KEY, null, undefined, {
  initOnMounted: true,
  writeDefaults: false,
  listenToStorageChanges: false,
  onError: () => {},
})
const mounted = useMounted()
const isFeedbackPage = computed(() => route.path === '/translation-feedback')
const visible = computed(
  () =>
    mounted.value &&
    !isMobile.value &&
    !isAprilFoolsSkippedPath(route.path) &&
    !isFeedbackPage.value,
)
const widgetVisible = computed(() => visible.value && dismissed.value !== '1')
const widgetElement = ref<HTMLElement | null>(null)
const dragging = ref(false)
const suppressClick = ref(false)
const bubbleVisible = ref(false)
const bubbleText = ref('')
const activity = ref<WidgetActivity>('idle')
const activityRevision = ref(0)
const messageCount = ref(0)
const position = ref<{ x: number; y: number } | null>(null)
const widgetCopy = computed(() => getTranslationFeedbackWidgetCopy(locale.value))
const widgetMessages = computed(() => widgetCopy.value.messages.filter(Boolean))
const idleActivities = ['walk', 'jump', 'point', 'cheer'] as const
let idleActivityIndex = 0

let lastActivityAt = 0
let lastEventAt = 0
let lastScrollAt = 0

const dragState = {
  offsetX: 0,
  offsetY: 0,
  startX: 0,
  startY: 0,
}
const pointerId = ref<number | null>(null)
const dragTarget = computed(() => (pointerId.value === null ? undefined : defaultWindow))

let bubbleDuration = 4200
const bubbleTimer = useTimeoutFn(
  () => (bubbleVisible.value = false),
  () => bubbleDuration,
  {
    immediate: false,
  },
)
const idleTimer = useTimeoutFn(playIdleActivity, IDLE_DELAY, { immediate: false })
const activityTimer = useTimeoutFn(
  () => {
    activity.value = 'idle'
    activityRevision.value += 1
  },
  () => ACTIVITY_DURATION[activity.value],
  { immediate: false },
)
const scrollTimer = useTimeoutFn(
  () => {
    lastScrollAt = 0
    resetIdleTimer()
  },
  SCROLL_SETTLE_DELAY,
  { immediate: false },
)
const clickTimer = useTimeoutFn(() => (suppressClick.value = false), 0, { immediate: false })

const widgetStyle = computed(() => {
  if (!position.value) return undefined

  return { left: `${position.value.x}px`, right: 'auto', top: `${position.value.y}px` }
})

useEventListener('resize', keepWidgetInViewport)
useEventListener(defaultWindow, ['pointermove', 'pointerdown', 'keydown'], handleUserActivity, {
  passive: true,
})
useEventListener('scroll', handleScroll, { passive: true })
useEventListener('online', () => triggerEvent('cheer', true), { passive: true })
useEventListener(dragTarget, 'pointermove', moveDrag, { passive: false })
useEventListener(dragTarget, ['pointerup', 'pointercancel'], endDrag)
const documentVisibility = useDocumentVisibility()
whenever(
  () => documentVisibility.value === 'visible',
  () => triggerEvent('wave', true),
)

watch(widgetVisible, (isVisible) => {
  if (isVisible) {
    showBubble()
    resetIdleTimer()
    return
  }

  bubbleVisible.value = false
  clearTimers()
  activity.value = 'idle'
  cancelDrag()
})

watch(
  () => route.path,
  (path, previousPath) => {
    if (path === '/translation-feedback' || previousPath === '/translation-feedback') {
      return
    }

    triggerEvent('wave', true)
  },
)

function showBubble(nextActivity: WidgetActivity | null = 'wave') {
  const configuredMessages = widgetMessages.value
  if (messageCount.value === 0) {
    bubbleText.value = widgetCopy.value.first
  } else {
    const randomIndex = configuredMessages.length
      ? Math.floor(Math.random() * configuredMessages.length)
      : -1
    bubbleText.value = configuredMessages[randomIndex] || t('translationFeedback.widgetLabel')
  }

  messageCount.value += 1
  bubbleVisible.value = true
  hideBubbleAfter(4200)

  if (nextActivity) setActivity(nextActivity)
}

function hideBubbleAfter(duration: number) {
  bubbleDuration = duration
  bubbleTimer.start()
}

function handlePointerEnter() {
  if (dragging.value) return
  showBubble()
  resetIdleTimer()
}

function handlePointerLeave() {
  hideBubbleAfter(1600)
  resetIdleTimer()
}

function handleFocus() {
  showBubble('cheer')
  resetIdleTimer()
}

function handleUserActivity() {
  if (!widgetVisible.value) return

  const now = Date.now()
  if (now - lastActivityAt < ACTIVITY_THROTTLE) return

  lastActivityAt = now
  resetIdleTimer()
}

function handleScroll() {
  if (!widgetVisible.value) return
  handleUserActivity()
  const now = Date.now()

  if (now - lastScrollAt >= SCROLL_THROTTLE) {
    lastScrollAt = now
    triggerEvent('walk')
  }

  scrollTimer.start()
}

function triggerEvent(nextActivity: WidgetActivity, withBubble = false) {
  if (!widgetVisible.value || dragging.value) return

  const now = Date.now()
  if (now - lastEventAt < EVENT_COOLDOWN) return

  lastEventAt = now
  if (withBubble) showBubble(nextActivity)
  else setActivity(nextActivity)
  resetIdleTimer()
}

function resetIdleTimer() {
  if (widgetVisible.value) idleTimer.start()
  else idleTimer.stop()
}

function playIdleActivity() {
  const nextActivity = idleActivities[idleActivityIndex]
  idleActivityIndex = (idleActivityIndex + 1) % idleActivities.length
  showBubble(nextActivity)
  resetIdleTimer()
}

function setActivity(nextActivity: WidgetActivity) {
  activity.value = nextActivity
  activityRevision.value += 1
  activityTimer.start()
}

function clearTimers() {
  bubbleTimer.stop()
  idleTimer.stop()
  activityTimer.stop()
  scrollTimer.stop()
  lastScrollAt = 0
}

function dismissWidget() {
  dismissed.value = '1'
}

function restoreWidget() {
  dismissed.value = null
}

function openPage() {
  if (suppressClick.value) {
    suppressClick.value = false
    return
  }

  void router.push('/translation-feedback')
}

function startDrag(event: PointerEvent) {
  if (event.button !== 0 || event.isPrimary === false) return

  const element = widgetElement.value
  if (!element) return

  const bounds = element.getBoundingClientRect()
  pointerId.value = event.pointerId
  dragState.offsetX = event.clientX - bounds.left
  dragState.offsetY = event.clientY - bounds.top
  dragState.startX = event.clientX
  dragState.startY = event.clientY
}

function moveDrag(event: PointerEvent) {
  if (event.pointerId !== pointerId.value) return

  if (!dragging.value) {
    const distance = Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY)
    if (distance < DRAG_THRESHOLD) return

    const element = widgetElement.value
    if (!element) return

    const bounds = element.getBoundingClientRect()
    position.value = { x: bounds.left, y: bounds.top }
    dragging.value = true
    suppressClick.value = true
    bubbleVisible.value = false
  }

  const element = widgetElement.value
  if (!element) return

  event.preventDefault()
  const bounds = element.getBoundingClientRect()
  position.value = {
    x: clamp(
      event.clientX - dragState.offsetX,
      MIN_VIEWPORT_MARGIN,
      window.innerWidth - bounds.width - MIN_VIEWPORT_MARGIN,
    ),
    y: clamp(
      event.clientY - dragState.offsetY,
      MIN_VIEWPORT_MARGIN,
      window.innerHeight - bounds.height - MIN_VIEWPORT_MARGIN,
    ),
  }
}

function endDrag(event: PointerEvent) {
  if (event.pointerId !== pointerId.value) return

  pointerId.value = null
  if (dragging.value) {
    dragging.value = false
    triggerEvent('cheer')
    clickTimer.start()
  } else {
    suppressClick.value = false
  }
}

function cancelDrag() {
  pointerId.value = null
  clickTimer.stop()
  dragging.value = false
  suppressClick.value = false
}

function keepWidgetInViewport() {
  if (!position.value || !widgetElement.value) return

  const bounds = widgetElement.value.getBoundingClientRect()
  position.value = {
    x: clamp(
      position.value.x,
      MIN_VIEWPORT_MARGIN,
      window.innerWidth - bounds.width - MIN_VIEWPORT_MARGIN,
    ),
    y: clamp(
      position.value.y,
      MIN_VIEWPORT_MARGIN,
      window.innerHeight - bounds.height - MIN_VIEWPORT_MARGIN,
    ),
  }
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum))
}
</script>
