<template>
  <TurnstileGate @verified="handleGateVerified" />

  <div v-if="gatePassed" class="portal-page">
    <!-- Reading Progress Hairline -->
    <div class="scroll-progress" :style="{ transform: `scaleX(${scrollProgress})` }" aria-hidden="true"></div>

    <!-- Toast Notification -->
    <transition name="toast-pop">
      <div v-if="toast.visible" class="portal-toast" :class="toast.type" role="status">
        {{ toast.text }}
      </div>
    </transition>

    <!-- Subtle Nocturne Ambient Backdrop -->
    <div class="portal-backdrop" aria-hidden="true">
      <div class="nebula nebula-gold"></div>
      <div class="nebula nebula-rose"></div>
      <div class="film-grain"></div>
    </div>

    <!-- Quiet Sticky Nocturne Navigation -->
    <header class="portal-nav" :class="{ scrolled: isScrolled }">
      <div class="nav-inner">
        <a href="#top" class="brand" @click.prevent="scrollTo('top')">
          <span class="brand-mark">
            <img src="@/assets/logo.png" alt="LoveLounge Logo" />
          </span>
          <span class="brand-text">
            <strong>{{ siteInfo.name }}</strong>
            <small>恋与酒歌</small>
          </span>
        </a>

        <nav class="nav-links" aria-label="主导航">
          <a
            v-for="nav in navItems"
            :key="nav.id"
            :href="`#${nav.id}`"
            :class="{ active: activeSection === nav.id }"
            @click.prevent="scrollTo(nav.id)"
          >
            {{ nav.label }}
          </a>
        </nav>

        <div class="nav-actions">
          <button
            v-if="siteInfo.allowPublicCardSubmit"
            type="button"
            class="nav-compose-link"
            @click="composerOpen = true"
          >
            写一封信
          </button>

          <button type="button" class="nav-matcher-cta" @click="matcherOpen = true">
            今晚喝什么
          </button>

          <button
            type="button"
            class="mobile-menu-btn"
            aria-label="切换导航菜单"
            :aria-expanded="mobileMenuOpen"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <svg viewBox="0 0 24 24" class="ico-lg" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Nav -->
      <transition name="slide-down">
        <div v-if="mobileMenuOpen" class="mobile-nav">
          <a
            v-for="nav in navItems"
            :key="nav.id"
            :href="`#${nav.id}`"
            :class="{ active: activeSection === nav.id }"
            @click.prevent="scrollTo(nav.id)"
          >
            {{ nav.label }}
          </a>
          <button
            type="button"
            class="mobile-matcher-btn"
            @click="mobileMenuOpen = false; matcherOpen = true"
          >
            今晚喝什么 · 微醺情绪匹配
          </button>
          <button
            v-if="siteInfo.allowPublicCardSubmit"
            type="button"
            class="mobile-compose-btn"
            @click="mobileMenuOpen = false; composerOpen = true"
          >
            ✦ 投递一封星空信笺
          </button>
        </div>
      </transition>
    </header>

    <main id="top" class="portal-main">
      <!-- Graceful Load Error Banner -->
      <div v-if="loadError" class="load-error-banner" role="alert">
        <span>星河连接暂时波动：{{ loadError }}</span>
        <button type="button" class="retry-btn" @click="fetchPortal">重新点亮星河</button>
      </div>

      <PortalHeroSection
        :site-description="siteInfo.description"
        :stats="stats"
        :featured-card="featuredCard"
        :featured-cocktail="featuredCocktail"
        @scroll-to-galaxy="scrollTo('galaxy')"
        @draw-serendipity="drawSerendipity"
        @open-card="openCardDetail"
        @open-cocktail="openCocktailDetail"
      />

      <!-- Section 01: 3D Celestial Observatory -->
      <section id="galaxy" ref="galaxySectionRef" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span>01 · CELESTIAL OBSERVATORY</span>
            </div>
            <h2>3D 爱情星河</h2>
          </div>
          <p>每一封恋爱卡片与每一杯深夜特调，都是悬于夜空中的一颗星宿。轻触节点，揭开深宵的浪漫故事。</p>
        </div>

        <PublicGalaxyCanvas
          v-if="galaxyMountReady"
          :love-cards="loveCards"
          :cocktails="cocktails"
          :loading="loading"
          @select-card="openCardDetail"
          @select-cocktail="openCocktailDetail"
        />
        <div
          v-else
          class="galaxy-lazy-placeholder"
          role="button"
          tabindex="0"
          @click="galaxyMountReady = true"
          @keydown.enter.prevent="galaxyMountReady = true"
          @keydown.space.prevent="galaxyMountReady = true"
        >
          <span class="lazy-compass">✦</span>
          <p>星河观测台待命 · 轻触或下滑加载 3D 星图</p>
        </div>
      </section>

      <PortalCardsSection
        v-model:card-sort="cardSort"
        :love-cards="loveCards"
        :loading="loading"
        :allow-public-card-submit="siteInfo.allowPublicCardSubmit"
        :liked-card-ids="likedCardIds"
        @open-composer="composerOpen = true"
        @open-card="openCardDetail"
        @like-card="handleLikeCard"
      />

      <PortalCocktailsSection
        v-model:selected-base-id="selectedBaseId"
        :cocktails="cocktails"
        :bases="bases"
        :loading="loading"
        :liked-cocktail-ids="likedCocktailIds"
        @open-matcher="matcherOpen = true"
        @open-cocktail="openCocktailDetail"
        @like-cocktail="handleLikeCocktail"
      />

      <PortalSpiritsSection
        :bases="bases"
        :cocktails="cocktails"
        @select-spirit="selectSpiritAndScroll"
      />
    </main>

    <!-- Minimal Salon Footer -->
    <footer class="portal-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="brand-row">
            <img src="@/assets/logo.png" alt="LoveLounge" />
            <div>
              <strong>{{ siteInfo.name }} · 恋与酒歌</strong>
              <span class="footer-edition">NOCTURNE EDITORIAL SALON · EDITION NO. 02</span>
            </div>
          </div>
          <p>“在深宵的静默中，将心事交付星汉与冰块。”随时分享给想念的人。</p>
        </div>

        <div class="footer-links">
          <a v-for="nav in navItems" :key="nav.id" :href="`#${nav.id}`" @click.prevent="scrollTo(nav.id)">
            {{ nav.label }}
          </a>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 LoveLounge Salon · 恋与酒歌 · Nocturne Editorial Salon</span>
      </div>
    </footer>

    <!-- Bespoke Glass Modal: Love Card Stationery Sheet -->
    <CardDetailModal
      :card="activeCard"
      :liked="Boolean(activeCard && likedCardIds.has(activeCard.id))"
      :exporting-poster="exportingPoster"
      @close="closeModals"
      @jump-cocktail="jumpToCocktailById"
      @download-poster="handleDownloadCardPoster"
      @copy-share="(id) => copyShareLink('card', id)"
      @copy-quote="copyCardQuote"
      @like="handleLikeCard"
    />

    <!-- Bespoke Glass Modal: Bartender's Tasting Sheet -->
    <CocktailDetailModal
      :cocktail="activeCocktail"
      :liked="Boolean(activeCocktail && likedCocktailIds.has(activeCocktail.id))"
      :exporting-poster="exportingPoster"
      @close="closeModals"
      @open-poster="openPosterPreview"
      @jump-card="jumpToCardById"
      @download-poster="handleDownloadCocktailPoster"
      @copy-share="(id) => copyShareLink('cocktail', id)"
      @like="handleLikeCocktail"
    />

    <!-- Guest Love Letter Composer -->
    <SubmitLetterModal
      v-if="composerOpen"
      :open="composerOpen"
      :auto-approve="siteInfo.publicCardAutoApprove"
      :turnstile-enabled="turnstileEnabled"
      :turnstile-sitekey="turnstileSitekey"
      @close="composerOpen = false"
      @submitted="handleLetterSubmitted"
    />

    <!-- Fullscreen 3:4 Cocktail Poster Lightbox -->
    <PosterLightboxModal :poster="posterPreview" @close="posterPreview = null" />

    <!-- Interactive Midnight Sommelier Mood Matcher -->
    <MoodMatcherModal
      v-if="matcherOpen"
      :open="matcherOpen"
      @close="matcherOpen = false"
      @open-cocktail="handleMatcherOpenCocktail"
      @open-card="handleMatcherOpenCard"
      @download-cocktail-poster="handleDownloadCocktailPoster"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import PortalHeroSection from '@/components/PortalHeroSection.vue'
import PortalCardsSection from '@/components/PortalCardsSection.vue'
import PortalCocktailsSection from '@/components/PortalCocktailsSection.vue'
import PortalSpiritsSection from '@/components/PortalSpiritsSection.vue'
import CardDetailModal from '@/components/CardDetailModal.vue'
import CocktailDetailModal from '@/components/CocktailDetailModal.vue'
import PosterLightboxModal from '@/components/PosterLightboxModal.vue'
import TurnstileGate from '@/components/TurnstileGate.vue'

const PublicGalaxyCanvas = defineAsyncComponent(() => import('@/components/PublicGalaxyCanvas.vue'))
const SubmitLetterModal = defineAsyncComponent(() => import('@/components/SubmitLetterModal.vue'))
const MoodMatcherModal = defineAsyncComponent(() => import('@/components/MoodMatcherModal.vue'))
import {
  getPortalOverview,
  likePublicCocktail,
  likePublicLoveCard,
  recordPublicCocktailView,
  recordPublicLoveCardView,
  resolveAssetUrl,
  type CocktailBase,
  type PortalSiteInfo,
  type PortalStats,
  type PublicCocktailCreation,
  type PublicLoveCard,
  type PublicLoveCardSubmitResponse
} from '@/api/portal'

const navItems = [
  { id: 'galaxy', label: '星河漫游' },
  { id: 'cards', label: '恋爱卡片墙' },
  { id: 'cocktails', label: '微醺酒单' },
  { id: 'spirits', label: '基酒图鉴' }
] as const

const gatePassed = ref(false)
const turnstileEnabled = ref(false)
const turnstileSitekey = ref((import.meta.env.VITE_TURNSTILE_SITEKEY || '').trim())
const loading = ref(true)
const loadError = ref('')
const isScrolled = ref(false)
const scrollProgress = ref(0)
const activeSection = ref<string>('galaxy')
const mobileMenuOpen = ref(false)
const composerOpen = ref(false)
const matcherOpen = ref(false)
const exportingPoster = ref(false)
const galaxySectionRef = ref<HTMLElement | null>(null)
const galaxyMountReady = ref(false)
const likingCardIds = new Set<number>()
const likingCocktailIds = new Set<number>()
let galaxyObserver: IntersectionObserver | null = null
let scrollRafId: number | null = null

const toast = reactive({
  visible: false,
  text: '',
  type: 'success' as 'success' | 'warn'
})
let toastTimer: number | undefined

function showToast(text: string, type: 'success' | 'warn' = 'success') {
  toast.text = text
  toast.type = type
  toast.visible = true
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.visible = false
  }, 2600)
}

const siteInfo = ref<PortalSiteInfo>({
  name: 'LoveLounge',
  description: '恋与酒歌 - 浪漫星空下的文字与微醺特调空间。',
  allowPublicCardSubmit: true,
  publicCardAutoApprove: true
})

const stats = ref<PortalStats>({
  loveCardCount: 0,
  cocktailCount: 0,
  totalLikes: 0,
  totalViews: 0,
  baseCount: 0
})

const loveCards = ref<PublicLoveCard[]>([])
const cocktails = ref<PublicCocktailCreation[]>([])
const bases = ref<CocktailBase[]>([])

// Shared Filter States coordinated across sections
const cardSort = ref<'likes' | 'latest'>('likes')
const selectedBaseId = ref<number>(0)

const LIKED_CARDS_KEY = 'll_public_liked_cards'
const LIKED_COCKTAILS_KEY = 'll_public_liked_cocktails'

function loadIdSet(storageKey: string): Set<number> {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.map(Number) : [])
  } catch {
    return new Set()
  }
}

function saveIdSet(storageKey: string, ids: Set<number>) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(ids)))
  } catch {
    // Ignore private mode errors
  }
}

const likedCardIds = ref<Set<number>>(loadIdSet(LIKED_CARDS_KEY))
const likedCocktailIds = ref<Set<number>>(loadIdSet(LIKED_COCKTAILS_KEY))

const activeCard = ref<PublicLoveCard | null>(null)
const activeCocktail = ref<PublicCocktailCreation | null>(null)
const posterPreview = ref<{ url: string; title: string; filename: string } | null>(null)

const featuredCard = computed(() => loveCards.value[0] || null)
const featuredCocktail = computed(() => cocktails.value[0] || null)

function syncShareQuery(kind: 'card' | 'cocktail' | null, id?: number) {
  const url = new URL(window.location.href)
  url.searchParams.delete('card')
  url.searchParams.delete('cocktail')
  if (kind && id) {
    url.searchParams.set(kind, String(id))
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
}

function drawSerendipity() {
  const pool: Array<{ kind: 'card'; item: PublicLoveCard } | { kind: 'cocktail'; item: PublicCocktailCreation }> = [
    ...loveCards.value.map((item) => ({ kind: 'card' as const, item })),
    ...cocktails.value.map((item) => ({ kind: 'cocktail' as const, item }))
  ]
  if (pool.length === 0) {
    showToast('星河正在加载中，请稍候片刻', 'warn')
    return
  }
  const pick = pool[Math.floor(Math.random() * pool.length)]
  if (pick.kind === 'card') {
    openCardDetail(pick.item)
    showToast('星河为你拾起一封随机信笺 ✦')
  } else {
    openCocktailDetail(pick.item)
    showToast(`今晚的盲盒微醺特调：${pick.item.name} ✦`)
  }
}

function handleLetterSubmitted(res: PublicLoveCardSubmitResponse) {
  composerOpen.value = false
  if (res.published && res.card) {
    loveCards.value = [res.card, ...loveCards.value]
    stats.value.loveCardCount += 1
    cardSort.value = 'latest'
    showToast('你的星空信笺已点亮并飞入星河 ♥')
    scrollTo('cards')
  } else {
    showToast('信笺已封缄送达，等待策展人审核后点亮星河 ✦')
  }
}

async function copyShareLink(kind: 'card' | 'cocktail', id: number) {
  const url = new URL(window.location.href)
  url.searchParams.delete('card')
  url.searchParams.delete('cocktail')
  url.searchParams.set(kind, String(id))
  try {
    await navigator.clipboard.writeText(url.toString())
    showToast('已复制专属直达链接，发给想念的人吧 ✦')
  } catch {
    showToast('复制失败，请直接复制浏览器地址栏', 'warn')
  }
}

function scrollTo(id: string) {
  mobileMenuOpen.value = false
  if (id === 'galaxy') {
    galaxyMountReady.value = true
  }
  if (id === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function selectSpiritAndScroll(baseId: number) {
  selectedBaseId.value = baseId
  scrollTo('cocktails')
}

function openCardDetail(card: PublicLoveCard) {
  activeCocktail.value = null
  activeCard.value = card
  syncShareQuery('card', card.id)
  card.viewCount += 1
  stats.value.totalViews += 1
  recordPublicLoveCardView(card.id)
}

function openCocktailDetail(drink: PublicCocktailCreation) {
  activeCard.value = null
  posterPreview.value = null
  activeCocktail.value = drink
  syncShareQuery('cocktail', drink.id)
  drink.viewCount += 1
  stats.value.totalViews += 1
  recordPublicCocktailView(drink.id)
}

function openPosterPreview(drink: PublicCocktailCreation) {
  const url = resolveAssetUrl(drink.imageUrl)
  if (!url) return
  posterPreview.value = {
    url,
    title: drink.name,
    filename: `lovelounge-cocktail-${drink.id}-poster.jpg`
  }
}

function closeModals() {
  posterPreview.value = null
  activeCard.value = null
  activeCocktail.value = null
  composerOpen.value = false
  matcherOpen.value = false
  syncShareQuery(null)
}

function jumpToCardById(cardId: number) {
  const target = loveCards.value.find((c) => c.id === cardId)
  if (target) {
    openCardDetail(target)
  } else {
    showToast('未在当前公开列表中找到该信笺', 'warn')
  }
}

function jumpToCocktailById(cocktailId: number) {
  const target = cocktails.value.find((c) => c.id === cocktailId)
  if (target) {
    openCocktailDetail(target)
  } else {
    showToast('未在当前公开酒单中找到该特调', 'warn')
  }
}

function handleMatcherOpenCocktail(drink: PublicCocktailCreation) {
  matcherOpen.value = false
  const local = cocktails.value.find((c) => c.id === drink.id) || drink
  openCocktailDetail(local)
}

function handleMatcherOpenCard(card: PublicLoveCard) {
  matcherOpen.value = false
  const local = loveCards.value.find((c) => c.id === card.id) || card
  openCardDetail(local)
}

async function handleDownloadCardPoster(card: PublicLoveCard) {
  if (exportingPoster.value) return
  exportingPoster.value = true
  try {
    const { downloadLoveCardPoster } = await import('@/utils/poster')
    await downloadLoveCardPoster(card, siteInfo.value.name)
    showToast('丝绒明信片海报已保存为 PNG ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '海报保存失败', 'warn')
  } finally {
    exportingPoster.value = false
  }
}

async function handleDownloadCocktailPoster(drink: PublicCocktailCreation) {
  if (exportingPoster.value) return
  exportingPoster.value = true
  try {
    const { downloadCocktailPoster } = await import('@/utils/poster')
    await downloadCocktailPoster(drink, siteInfo.value.name, resolveAssetUrl(drink.imageUrl))
    showToast('微醺酒单海报已保存为 PNG ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '海报保存失败', 'warn')
  } finally {
    exportingPoster.value = false
  }
}

async function handleLikeCard(card: PublicLoveCard) {
  if (likingCardIds.has(card.id)) return
  likingCardIds.add(card.id)
  try {
    const res = await likePublicLoveCard(card.id)
    const nextLikes = res.likeCount ?? card.likeCount + 1
    const delta = Math.max(0, nextLikes - card.likeCount)
    card.likeCount = nextLikes
    stats.value.totalLikes += delta
    const nextSet = new Set(likedCardIds.value)
    nextSet.add(card.id)
    likedCardIds.value = nextSet
    saveIdSet(LIKED_CARDS_KEY, nextSet)
    showToast('已送出一颗心动 ♥')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '点赞失败，请稍后重试', 'warn')
  } finally {
    likingCardIds.delete(card.id)
  }
}

async function handleLikeCocktail(drink: PublicCocktailCreation) {
  if (likingCocktailIds.has(drink.id)) return
  likingCocktailIds.add(drink.id)
  try {
    const res = await likePublicCocktail(drink.id)
    const nextLikes = res.likeCount ?? drink.likeCount + 1
    const delta = Math.max(0, nextLikes - drink.likeCount)
    drink.likeCount = nextLikes
    stats.value.totalLikes += delta
    const nextSet = new Set(likedCocktailIds.value)
    nextSet.add(drink.id)
    likedCocktailIds.value = nextSet
    saveIdSet(LIKED_COCKTAILS_KEY, nextSet)
    showToast('已为这杯特调点赞 ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '点赞失败，请稍后重试', 'warn')
  } finally {
    likingCocktailIds.delete(drink.id)
  }
}

async function copyCardQuote(card: PublicLoveCard) {
  const text = `${card.recipientName ? `To ${card.recipientName}：` : ''}${card.content} —— ${card.senderName}`
  try {
    await navigator.clipboard.writeText(text)
    showToast('已复制浪漫寄语到剪贴板')
  } catch {
    showToast('复制失败，请手动选中复制', 'warn')
  }
}

async function fetchPortal() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await getPortalOverview()
    siteInfo.value = {
      ...data.site,
      allowPublicCardSubmit: data.site.allowPublicCardSubmit ?? true,
      publicCardAutoApprove: data.site.publicCardAutoApprove ?? true
    }
    stats.value = data.stats
    loveCards.value = data.loveCards || []
    cocktails.value = data.cocktails || []
    bases.value = data.bases || []

    // Auto-open deep-linked ?card=ID or ?cocktail=ID
    const params = new URLSearchParams(window.location.search)
    const cardId = Number(params.get('card'))
    const cocktailId = Number(params.get('cocktail'))
    if (cardId) {
      const target = loveCards.value.find((c) => c.id === cardId)
      if (target) openCardDetail(target)
    } else if (cocktailId) {
      const target = cocktails.value.find((c) => c.id === cocktailId)
      if (target) openCocktailDetail(target)
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '加载门户数据失败'
    loadError.value = msg
    showToast(msg, 'warn')
  } finally {
    loading.value = false
  }
}

function updateScrollMetrics() {
  scrollRafId = null
  const y = window.scrollY
  isScrolled.value = y > 24
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  scrollProgress.value = Math.min(1, Math.max(0, y / maxScroll))

  // Scroll-spy active section
  for (const item of [...navItems].reverse()) {
    const el = document.getElementById(item.id)
    if (el && el.getBoundingClientRect().top <= 160) {
      activeSection.value = item.id
      break
    }
  }
}

function handleScroll() {
  if (scrollRafId !== null) return
  scrollRafId = window.requestAnimationFrame(updateScrollMetrics)
}

watch(galaxySectionRef, (el) => {
  if (!el || galaxyMountReady.value) return
  if (!('IntersectionObserver' in window)) {
    galaxyMountReady.value = true
    return
  }
  galaxyObserver?.disconnect()
  galaxyObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        galaxyMountReady.value = true
        galaxyObserver?.disconnect()
        galaxyObserver = null
      }
    },
    { rootMargin: '240px 0px' }
  )
  galaxyObserver.observe(el)
})

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (posterPreview.value) {
      posterPreview.value = null
      return
    }
    closeModals()
  }
}

function handleGateVerified(payload: { enabled: boolean; sitekey: string }) {
  turnstileEnabled.value = payload.enabled
  if (payload.sitekey) {
    turnstileSitekey.value = payload.sitekey
  }
  if (!gatePassed.value) {
    gatePassed.value = true
    fetchPortal()
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.clearTimeout(toastTimer)
  if (scrollRafId !== null) {
    window.cancelAnimationFrame(scrollRafId)
    scrollRafId = null
  }
  galaxyObserver?.disconnect()
  galaxyObserver = null
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style lang="scss" scoped>
@use '@/styles/tokens' as *;

.portal-page {
  position: relative;
  min-height: 100vh;
  background: $canvas;
  color: $ivory;
  overflow-x: hidden;
}

.scroll-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  transform-origin: left center;
  background: linear-gradient(90deg, $gold, $rose);
  z-index: 150;
  pointer-events: none;
}

.portal-toast {
  position: fixed;
  top: 88px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 300;
  padding: 10px 22px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: $ivory;
  background: rgba(20, 18, 16, 0.96);
  backdrop-filter: blur(14px);
  border: 1px solid rgba($gold, 0.48);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65);

  &.warn {
    border-color: rgba($rose, 0.65);
    color: #f6c9d3;
  }
}

.toast-pop-enter-active,
.toast-pop-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-pop-enter-from,
.toast-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -10px);
}

.portal-backdrop {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;

  .nebula {
    position: absolute;
    border-radius: 50%;
    filter: blur(140px);
  }

  .nebula-gold {
    width: 560px;
    height: 560px;
    top: -160px;
    right: -60px;
    background: radial-gradient(circle, rgba($gold, 0.08) 0%, transparent 72%);
  }

  .nebula-rose {
    width: 440px;
    height: 440px;
    top: 42%;
    left: -160px;
    background: radial-gradient(circle, rgba($rose, 0.06) 0%, transparent 72%);
  }

  .film-grain {
    position: absolute;
    inset: 0;
    opacity: 0.028;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  }
}

.portal-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: rgba(12, 11, 10, 0.84);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid $border;
  transition: background 0.24s ease, border-color 0.24s ease;

  &.scrolled {
    background: rgba(12, 11, 10, 0.94);
    border-bottom-color: rgba($gold, 0.2);
  }
}

.nav-inner {
  max-width: 1280px;
  margin: 0 auto;
  height: 76px;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: $ivory;

  .brand-mark {
    width: 38px;
    height: 38px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: $surface;
    border: 1px solid rgba($gold, 0.3);
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;

    strong {
      font-family: $serif;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: 0.4px;
      color: $ivory;
    }

    small {
      font-family: $serif;
      font-size: 11px;
      color: $dim;
      letter-spacing: 0.2em;
      margin-top: 2px;
    }
  }
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 34px;

  a {
    padding: 6px 0;
    color: $muted;
    font-size: 12.5px;
    letter-spacing: 0.1em;
    border-bottom: 1px solid transparent;
    transition: color 0.2s ease, border-color 0.2s ease;

    &:hover {
      color: $gold;
    }

    &.active {
      color: $gold;
      font-weight: 500;
      border-bottom-color: $gold;
    }
  }
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.nav-compose-link {
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: $muted;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: $ivory;
  }
}

.nav-matcher-cta {
  padding: 9px 18px;
  border-radius: 6px;
  border: none;
  background: $gold;
  color: $on-primary;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.2s ease;

  &:hover {
    background: $gold-hover;
    transform: translateY(-1px);
  }
}

.mobile-menu-btn {
  display: none;
  width: 38px;
  height: 38px;
  border-radius: 8px;
  border: 1px solid $border;
  background: $surface;
  color: $ivory;
  cursor: pointer;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  padding: 14px 24px 22px;
  background: $surface;
  border-bottom: 1px solid $border;
  gap: 12px;

  a {
    color: $muted;
    font-size: 14.5px;
    padding: 6px 0;

    &.active {
      color: $gold;
    }
  }
}

.mobile-matcher-btn {
  margin-top: 6px;
  padding: 10px 14px;
  border-radius: 8px;
  border: none;
  background: $gold;
  color: $on-primary;
  font-size: 13.5px;
  font-weight: 600;
  text-align: center;
  cursor: pointer;
}

.mobile-compose-btn {
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid rgba($gold, 0.42);
  background: transparent;
  color: $gold;
  font-size: 13.5px;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
}

.portal-main {
  position: relative;
  z-index: 1;
  padding-top: 76px;
}

.load-error-banner {
  max-width: 1280px;
  margin: 20px auto 0;
  padding: 14px 24px;
  border-radius: 10px;
  background: rgba($rose, 0.12);
  border: 1px solid rgba($rose, 0.42);
  color: #f6c9d3;
  font-size: 13.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  .retry-btn {
    padding: 7px 16px;
    border-radius: 6px;
    border: 1px solid rgba($gold, 0.5);
    background: $elevated;
    color: $gold;
    font-size: 12.5px;
    cursor: pointer;
  }
}

.portal-footer {
  position: relative;
  z-index: 1;
  background: $canvas;
}

.footer-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 48px 32px 32px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
}

.footer-brand {
  max-width: 460px;

  .brand-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;

    img {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      object-fit: cover;
      border: 1px solid rgba($gold, 0.3);
      display: block;
    }

    strong {
      display: block;
      font-family: $serif;
      font-size: 16px;
      color: $ivory;
    }

    .footer-edition {
      display: block;
      font-family: $mono;
      font-size: 10px;
      letter-spacing: 0.14em;
      color: $dim;
    }
  }

  p {
    margin: 0;
    font-family: $serif;
    font-style: italic;
    font-size: 13px;
    line-height: 1.7;
    color: $dim;
  }
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 28px;

  a {
    font-family: $mono;
    font-size: 12px;
    color: $dim;
    transition: color 0.2s ease;

    &:hover {
      color: $gold;
    }
  }
}

.footer-bottom {
  max-width: 1280px;
  margin: 0 auto;
  padding: 18px 32px 32px;
  border-top: 1px solid $border;
  font-family: $mono;
  font-size: 11px;
  color: $dim;
  text-align: center;
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.galaxy-lazy-placeholder {
  height: 540px;
  border-radius: 16px;
  border: 1px solid $border;
  background: radial-gradient(circle at 50% 45%, #191512 0%, #0c0b0a 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  cursor: pointer;

  .lazy-compass {
    font-size: 28px;
    color: $gold;
    opacity: 0.8;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: $muted;
  }
}

@media (max-width: 768px) {
  .nav-inner {
    padding: 0 18px;
  }

  .nav-links,
  .nav-compose-link,
  .nav-matcher-cta {
    display: none;
  }

  .mobile-menu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}
</style>
