<template>
  <!-- Rocks Tumbler for Whiskey / Brandy -->
  <svg v-if="variant === 'rocks'" viewBox="0 0 120 120" class="glass-svg" aria-hidden="true">
    <defs>
      <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="color || '#D4A574'" stop-opacity="0.9" />
        <stop offset="100%" stop-color="#8B4513" stop-opacity="0.72" />
      </linearGradient>
    </defs>
    <path
      d="M32 32 L88 32 L82 94 Q81 98 76 98 L44 98 Q39 98 38 94 Z"
      fill="none"
      stroke="rgba(230,184,125,0.8)"
      stroke-width="2.1"
      stroke-linejoin="round"
    />
    <path d="M35 56 L85 56 L81 93 Q80 95 76 95 L44 95 Q40 95 39 93 Z" :fill="`url(#${gradId})`" />
    <rect
      x="48"
      y="61"
      width="22"
      height="20"
      rx="3"
      transform="rotate(-10 59 71)"
      fill="rgba(255,255,255,0.22)"
      stroke="rgba(255,255,255,0.45)"
      stroke-width="1.2"
    />
    <path d="M40 38 Q60 44 80 38" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="1.2" />
  </svg>

  <!-- Highball Glass for Rum / Tequila -->
  <svg v-else-if="variant === 'highball'" viewBox="0 0 120 120" class="glass-svg" aria-hidden="true">
    <defs>
      <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="color || '#FFE4B5'" stop-opacity="0.84" />
        <stop offset="100%" stop-color="#E86A92" stop-opacity="0.74" />
      </linearGradient>
    </defs>
    <line x1="74" y1="12" x2="60" y2="92" stroke="#E6B87D" stroke-width="2" stroke-linecap="round" />
    <circle cx="80" cy="28" r="10" fill="rgba(230,184,125,0.2)" stroke="#E6B87D" stroke-width="1.6" />
    <path
      d="M40 24 L80 24 L76 98 L44 98 Z"
      fill="none"
      stroke="rgba(230,184,125,0.8)"
      stroke-width="2.1"
      stroke-linejoin="round"
    />
    <path d="M42 40 L78 40 L75 96 L45 96 Z" :fill="`url(#${gradId})`" />
    <circle cx="54" cy="54" r="2.2" fill="rgba(255,255,255,0.75)" />
    <circle cx="65" cy="68" r="1.8" fill="rgba(255,255,255,0.65)" />
    <circle cx="57" cy="80" r="2.5" fill="rgba(255,255,255,0.55)" />
  </svg>

  <!-- Coupe / Martini Glass for Gin / Vodka / Default -->
  <svg v-else viewBox="0 0 120 120" class="glass-svg" aria-hidden="true">
    <defs>
      <linearGradient :id="gradId" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" :stop-color="color || '#A78BFA'" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#E86A92" stop-opacity="0.78" />
      </linearGradient>
    </defs>
    <path
      d="M24 28 L96 28 L63 65 L63 95 L82 95 L82 99 L38 99 L38 95 L57 95 L57 65 Z"
      fill="none"
      stroke="rgba(230,184,125,0.8)"
      stroke-width="2.1"
      stroke-linejoin="round"
    />
    <path d="M35 38 L85 38 L60 62 Z" :fill="`url(#${gradId})`" />
    <line x1="74" y1="15" x2="54" y2="54" stroke="#E6B87D" stroke-width="1.8" stroke-linecap="round" />
    <circle cx="71" cy="31" r="4.6" fill="#E86A92" />
    <circle cx="53" cy="46" r="1.8" fill="rgba(255,255,255,0.78)" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  baseEn?: string
  color?: string
  uid: string | number
}>()

const variant = computed<'rocks' | 'highball' | 'coupe'>(() => {
  const lower = (props.baseEn || '').toLowerCase()
  if (lower.includes('whiskey') || lower.includes('brandy')) return 'rocks'
  if (lower.includes('rum') || lower.includes('tequila')) return 'highball'
  return 'coupe'
})

const gradId = computed(() => `cocktail-glass-liq-${props.uid}`)
</script>

<style scoped>
.glass-svg {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
