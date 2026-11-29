<template>
  <transition name="modal-fade">
    <div
      v-if="open"
      class="matcher-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="今晚喝什么微醺情绪匹配"
      @click.self="$emit('close')"
    >
      <div class="matcher-panel">
        <button type="button" class="matcher-close" aria-label="关闭" @click="$emit('close')">×</button>

        <div class="matcher-head">
          <div class="eyebrow">
            <span class="dot"></span>
            <span>MIDNIGHT SOMMELIER · 免登录互动调制</span>
          </div>
          <h2>今晚喝什么 · 微醺情绪匹配</h2>
          <p>选择此刻的心情与风味偏好，星空调酒师为你匹配今晚最合拍的一杯特调与一封相伴信笺。</p>
        </div>

        <div class="matcher-selectors">
          <div class="selector-group">
            <span class="group-label">01 · 此刻心情</span>
            <div class="option-grid">
              <button
                v-for="item in moodOptions"
                :key="item.value"
                type="button"
                class="opt-card"
                :class="{ active: mood === item.value }"
                @click="mood = item.value"
              >
                <strong>{{ item.label }}</strong>
                <small>{{ item.hint }}</small>
              </button>
            </div>
          </div>

          <div class="selector-group">
            <span class="group-label">02 · 偏爱风味</span>
            <div class="option-grid">
              <button
                v-for="item in flavorOptions"
                :key="item.value"
                type="button"
                class="opt-card"
                :class="{ active: flavor === item.value }"
                @click="flavor = item.value"
              >
                <strong>{{ item.label }}</strong>
                <small>{{ item.hint }}</small>
              </button>
            </div>
          </div>

          <div class="selector-group">
            <span class="group-label">03 · 酒精度倾向</span>
            <div class="strength-row">
              <button
                v-for="item in strengthOptions"
                :key="item.value"
                type="button"
                class="strength-pill"
                :class="{ active: strength === item.value }"
                @click="strength = item.value"
              >
                {{ item.label }}
              </button>
            </div>
          </div>

          <div class="matcher-cta-row">
            <button type="button" class="btn-match" :disabled="matching" @click="runMatch">
              <span>{{ matching ? '调酒师摇壶中...' : '为今晚调制推荐 ✦' }}</span>
            </button>
          </div>
        </div>

        <!-- Match Result -->
        <transition name="result-rise">
          <div v-if="result && result.cocktail" class="match-result">
            <div class="result-banner">
              <span class="score-pill">契合度 {{ result.matchScore }}%</span>
              <span class="source-pill">
                {{ result.aiPowered ? '✦ AI 调酒师实时微醺评语' : '✦ 首席调酒师手记' }}
              </span>
            </div>

            <blockquote class="bartender-whisper">“{{ result.bartenderNote }}”</blockquote>

            <div class="result-cards">
              <!-- Matched Cocktail -->
              <div class="result-drink" :style="{ '--drink-accent': result.cocktail.baseColor || '#E6B87D' }">
                <div class="drink-art">
                  <img
                    v-if="result.cocktail.imageUrl"
                    :src="resolveAssetUrl(result.cocktail.imageUrl)"
                    :alt="result.cocktail.name"
                  />
                  <div v-else class="drink-glass-wrap">
                    <CocktailGlassArt
                      :base-en="result.cocktail.baseNameEn"
                      :color="result.cocktail.baseColor"
                      :uid="`matcher-${result.cocktail.id}`"
                    />
                  </div>
                </div>
                <div class="drink-meta">
                  <span class="mini-eyebrow">TONIGHT'S POUR · 今晚特调</span>
                  <h3>{{ result.cocktail.name }}</h3>
                  <p class="base-line">
                    {{ result.cocktail.baseName }} · {{ result.cocktail.alcoholContent }}% ABV
                  </p>
                  <p class="desc-line">{{ result.cocktail.description }}</p>
                  <div class="result-actions">
                    <button
                      type="button"
                      class="res-btn primary"
                      @click="$emit('open-cocktail', result.cocktail)"
                    >
                      查看配方手记
                    </button>
                    <button
                      type="button"
                      class="res-btn"
                      @click="$emit('download-cocktail-poster', result.cocktail)"
                    >
                      保存海报
                    </button>
                  </div>
                </div>
              </div>

              <!-- Companion Love Card -->
              <div
                v-if="result.loveCard"
                class="result-letter"
                :style="{ '--card-accent': result.loveCard.backgroundColor || '#E86A92' }"
              >
                <span class="mini-eyebrow">COMPANION LETTER · 相伴信笺</span>
                <h4>DEAR · {{ result.loveCard.recipientName || '远方的你' }}</h4>
                <p class="letter-quote">“{{ result.loveCard.content }}”</p>
                <div class="letter-foot">
                  <span>—— {{ result.loveCard.senderName }}</span>
                  <button
                    type="button"
                    class="res-btn"
                    @click="$emit('open-card', result.loveCard)"
                  >
                    展信细读 →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </transition>

        <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import CocktailGlassArt from '@/components/CocktailGlassArt.vue'
import {
  matchPublicMood,
  resolveAssetUrl,
  type FlavorType,
  type MoodMatchResponse,
  type MoodType,
  type PublicCocktailCreation,
  type PublicLoveCard,
  type StrengthType
} from '@/api/portal'

defineProps<{ open: boolean }>()

defineEmits<{
  (e: 'close'): void
  (e: 'open-cocktail', drink: PublicCocktailCreation): void
  (e: 'open-card', card: PublicLoveCard): void
  (e: 'download-cocktail-poster', drink: PublicCocktailCreation): void
}>()

const moodOptions: Array<{ value: MoodType; label: string; hint: string }> = [
  { value: 'romantic', label: '心动微甜', hint: '适合分享悸动与约会' },
  { value: 'healing', label: '深夜治愈', hint: '柔和安神，抚平疲惫' },
  { value: 'passionate', label: '热烈微醺', hint: '明亮果香与盛夏余晖' },
  { value: 'nostalgic', label: '慵懒怀旧', hint: '琥珀灯光下的旧梦' }
]

const flavorOptions: Array<{ value: FlavorType; label: string; hint: string }> = [
  { value: 'citrus', label: '清爽柑橘', hint: '青柠 / 柠檬 / 橙香' },
  { value: 'fruity', label: '花果微甜', hint: '蔓越莓 / 菠萝 / 石榴' },
  { value: 'sparkling', label: '气泡轻盈', hint: '苏打 / 汤力 / 姜汁汽水' },
  { value: 'rich', label: '醇厚微烈', hint: '陈酿威士忌 / 白兰地' }
]

const strengthOptions: Array<{ value: StrengthType; label: string }> = [
  { value: 'light', label: '轻柔微醺 · 易入口' },
  { value: 'balanced', label: '恰到好处 · 经典平衡' },
  { value: 'strong', label: '浓郁烈性 · 慢品回甘' }
]

const mood = ref<MoodType>('romantic')
const flavor = ref<FlavorType>('citrus')
const strength = ref<StrengthType>('balanced')
const matching = ref(false)
const errorMsg = ref('')
const result = ref<MoodMatchResponse | null>(null)

async function runMatch() {
  matching.value = true
  errorMsg.value = ''
  try {
    result.value = await matchPublicMood({
      mood: mood.value,
      flavor: flavor.value,
      strength: strength.value
    })
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '匹配失败，请稍后重试'
  } finally {
    matching.value = false
  }
}
</script>

<style lang="scss" scoped>
$serif: 'Noto Serif SC', 'Songti SC', Georgia, serif;
$rose: #e86a92;
$champagne: #e6b87d;
$ivory: #f5efe6;
$muted: #a69eb5;

.matcher-backdrop {
  position: fixed;
  inset: 0;
  z-index: 265;
  background: rgba(5, 4, 10, 0.82);
  backdrop-filter: blur(16px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.matcher-panel {
  position: relative;
  width: 100%;
  max-width: 880px;
  max-height: 92vh;
  overflow-y: auto;
  padding: 32px;
  border-radius: 26px;
  background: linear-gradient(160deg, rgba(22, 18, 34, 0.98), rgba(11, 10, 19, 0.99));
  border: 1px solid rgba($champagne, 0.28);
  box-shadow: 0 36px 90px rgba(0, 0, 0, 0.72);
}

.matcher-close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba($champagne, 0.24);
  background: rgba(255, 255, 255, 0.04);
  color: $ivory;
  font-size: 20px;
  cursor: pointer;

  &:hover {
    border-color: rgba($champagne, 0.6);
    background: rgba($champagne, 0.14);
  }
}

.matcher-head {
  margin-bottom: 22px;

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    letter-spacing: 1.6px;
    color: $champagne;
    margin-bottom: 8px;

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: $champagne;
      box-shadow: 0 0 10px $champagne;
    }
  }

  h2 {
    margin: 0 0 6px;
    font-family: $serif;
    font-size: 26px;
    color: $ivory;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: $muted;
  }
}

.matcher-selectors {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.selector-group {
  .group-label {
    display: block;
    font-size: 12px;
    letter-spacing: 1px;
    color: rgba($champagne, 0.85);
    margin-bottom: 8px;
  }
}

.option-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.opt-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid rgba($champagne, 0.16);
  background: rgba(255, 255, 255, 0.025);
  color: $ivory;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;

  strong {
    font-size: 13.5px;
    font-weight: 600;
  }

  small {
    font-size: 11.5px;
    color: $muted;
  }

  &:hover {
    border-color: rgba($champagne, 0.45);
  }

  &.active {
    background: linear-gradient(135deg, rgba($rose, 0.2), rgba($champagne, 0.14));
    border-color: rgba($champagne, 0.65);
    box-shadow: 0 8px 22px rgba($rose, 0.16);
  }
}

.strength-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.strength-pill {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.18);
  background: rgba(255, 255, 255, 0.025);
  color: $muted;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    color: $ivory;
    border-color: rgba($champagne, 0.45);
  }

  &.active {
    background: rgba($champagne, 0.16);
    border-color: rgba($champagne, 0.65);
    color: $ivory;
  }
}

.matcher-cta-row {
  display: flex;
  justify-content: center;
  margin-top: 6px;
}

.btn-match {
  padding: 12px 32px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, $rose, #c85c87 55%, $champagne);
  color: #fff;
  font-size: 14.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 14px 32px rgba($rose, 0.32);
  transition: transform 0.2s ease, opacity 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.6;
    cursor: wait;
  }
}

.match-result {
  margin-top: 24px;
  padding-top: 22px;
  border-top: 1px solid rgba($champagne, 0.16);
}

.result-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;

  .score-pill {
    padding: 4px 12px;
    border-radius: 999px;
    background: rgba($rose, 0.22);
    border: 1px solid rgba($rose, 0.55);
    color: #ffd5e3;
    font-size: 12.5px;
    font-weight: 600;
  }

  .source-pill {
    font-size: 12px;
    color: $champagne;
  }
}

.bartender-whisper {
  margin: 0 0 18px;
  padding: 14px 18px;
  border-radius: 14px;
  background: rgba($champagne, 0.07);
  border-left: 3px solid $champagne;
  font-family: $serif;
  font-size: 15px;
  line-height: 1.8;
  color: $ivory;
}

.result-cards {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 16px;
}

.result-drink {
  display: flex;
  gap: 16px;
  padding: 18px;
  border-radius: 18px;
  background: linear-gradient(155deg, rgba(28, 22, 42, 0.94), rgba(14, 12, 24, 0.98));
  border: 1px solid rgba($champagne, 0.24);

  .drink-art {
    width: 96px;
    height: 112px;
    flex-shrink: 0;
    border-radius: 14px;
    overflow: hidden;
    background: radial-gradient(circle, color-mix(in srgb, var(--drink-accent) 28%, transparent), rgba(9, 8, 15, 0.9));
    display: flex;
    align-items: center;
    justify-content: center;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .drink-glass-wrap {
      width: 82px;
      height: 82px;
    }
  }

  .drink-meta {
    flex: 1;
    min-width: 0;

    h3 {
      margin: 4px 0 4px;
      font-family: $serif;
      font-size: 20px;
      color: $ivory;
    }

    .base-line {
      margin: 0 0 8px;
      font-size: 12px;
      color: $champagne;
    }

    .desc-line {
      margin: 0 0 12px;
      font-size: 12.5px;
      line-height: 1.65;
      color: $muted;
    }
  }
}

.result-letter {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px;
  border-radius: 18px;
  background:
    radial-gradient(circle at top right, color-mix(in srgb, var(--card-accent) 26%, transparent), transparent 65%),
    linear-gradient(155deg, rgba(28, 22, 42, 0.94), rgba(14, 12, 24, 0.98));
  border: 1px solid rgba($champagne, 0.24);

  h4 {
    margin: 4px 0 8px;
    font-size: 12.5px;
    letter-spacing: 1px;
    color: $champagne;
  }

  .letter-quote {
    margin: 0 0 14px;
    font-family: $serif;
    font-size: 14.5px;
    line-height: 1.8;
    color: $ivory;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .letter-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;
    color: $muted;
  }
}

.mini-eyebrow {
  font-size: 10px;
  letter-spacing: 1.4px;
  color: rgba($champagne, 0.8);
}

.result-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.res-btn {
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.26);
  background: rgba(255, 255, 255, 0.04);
  color: $ivory;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba($champagne, 0.6);
    background: rgba($champagne, 0.14);
  }

  &.primary {
    border-color: rgba($rose, 0.6);
    background: rgba($rose, 0.22);
    color: #fff;

    &:hover {
      background: rgba($rose, 0.34);
    }
  }
}

.error-text {
  margin: 12px 0 0;
  text-align: center;
  color: #fda4af;
  font-size: 13px;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.22s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.result-rise-enter-active {
  transition: opacity 0.26s ease, transform 0.26s ease;
}
.result-rise-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 760px) {
  .matcher-panel {
    padding: 22px 18px;
  }

  .option-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .result-cards {
    grid-template-columns: 1fr;
  }

  .result-drink {
    flex-direction: column;
  }
}
</style>
