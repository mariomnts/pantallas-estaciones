<template>
  <section
    aria-labelledby="share-screen-title"
    class="share-panel rounded-xl border border-slate-700 bg-slate-800 p-3 sm:p-4"
  >
    <h2 id="share-screen-title" class="sr-only font-medium text-white md:not-sr-only md:mb-2">
      Compartir pantalla
    </h2>
    <div class="flex flex-wrap items-stretch gap-2">
      <input
        :value="url"
        readonly
        :disabled="disabled"
        aria-label="Enlace para compartir la pantalla"
        class="hidden min-h-11 min-w-0 flex-[1_1_15rem] rounded-lg border border-slate-600 bg-slate-700 px-3 text-sm text-slate-200 disabled:opacity-50 md:block"
      />
      <div
        class="share-actions grid min-w-0 flex-[1_1_auto] gap-2 xl:flex-none"
        :class="canShare ? 'grid-cols-3' : 'grid-cols-2'"
      >
        <button
          v-if="canShare"
          type="button"
          :disabled="disabled || sharing"
          @click="shareUrl"
          class="share-action share-action-secondary"
        >
          <ShareIcon />
          Compartir
        </button>
        <button
          type="button"
          @click="copyUrl"
          :disabled="disabled"
          class="copy-action share-action"
          :class="copied ? 'border-slate-300 bg-white text-dark-blue' : 'share-action-secondary'"
        >
          <CopyIcon v-if="!copied" aria-hidden="true" />
          <span v-else class="size-4"><CheckmarkIcon aria-hidden="true" /></span>
          {{ copied ? 'Copiado' : 'Copiar enlace' }}
        </button>
        <a
          :href="disabled ? undefined : url"
          target="_blank"
          rel="noopener noreferrer"
          @click="trackOpenUrl"
          :aria-disabled="disabled || undefined"
          class="share-action border-transparent bg-dark-green text-dark-blue hover:bg-light-green"
        >
          <ExternalLinkIcon aria-hidden="true" />
          Abrir pantalla
        </a>
      </div>
    </div>
    <p v-if="feedback" role="status" class="mt-2 text-xs text-orange-300">
      {{ feedback }}
    </p>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import CopyIcon from './icons/CopyIcon.vue'
import CheckmarkIcon from './icons/CheckmarkIcon.vue'
import ExternalLinkIcon from './icons/ExternalLinkIcon.vue'
import ShareIcon from './icons/ShareIcon.vue'

const props = defineProps({
  url: String,
  disabled: Boolean,
})

const copied = ref(false)
const sharing = ref(false)
const feedback = ref('')
const mounted = ref(false)
let resetTimer

const shareData = computed(() => ({ title: 'Pantalla de estación', url: props.url }))
const canShare = computed(() => {
  if (!mounted.value || typeof navigator.share !== 'function') return false
  return props.disabled || navigator.canShare?.(shareData.value) !== false
})

const resetFeedback = () => {
  clearTimeout(resetTimer)
  copied.value = false
  feedback.value = ''
}

watch(() => props.url, resetFeedback)
onMounted(() => {
  mounted.value = true
})
onUnmounted(() => clearTimeout(resetTimer))

const copyUrl = async () => {
  if (props.disabled) return

  const url = props.url
  resetFeedback()
  try {
    await navigator.clipboard.writeText(url)
    window?.gtag?.('event', 'url_copy_click')
    if (props.url !== url) return
    copied.value = true
    resetTimer = setTimeout(() => (copied.value = false), 2000)
  } catch {
    if (props.url === url) {
      feedback.value = 'No se ha podido copiar el enlace.'
    }
  }
}

const shareUrl = async () => {
  if (props.disabled || sharing.value || !canShare.value) return

  resetFeedback()
  const data = shareData.value
  sharing.value = true
  try {
    await navigator.share(data)
  } catch (error) {
    if (error?.name !== 'AbortError' && props.url === data.url) {
      feedback.value = 'No se ha podido abrir el menú de compartir.'
    }
  } finally {
    sharing.value = false
  }
}

const trackOpenUrl = () => {
  if (!props.disabled) window?.gtag?.('event', 'url_open_click')
}
</script>

<style scoped>
@reference "../assets/main.css";

.share-panel {
  container-type: inline-size;
}

.share-action {
  @apply flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1 text-center text-[0.8125rem] leading-tight font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-green disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:text-sm;
}

.share-action-secondary {
  @apply border-slate-500 bg-slate-700 text-white hover:bg-slate-600;
}

@media (width <= 450px) {
  .share-actions {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
  }

  .copy-action {
    display: none;
  }
}

@container (min-width: 29rem) {
  .share-action {
    @apply flex-row gap-1.5 px-3 whitespace-nowrap;
  }
}
</style>
