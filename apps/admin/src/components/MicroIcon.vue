<template>
  <svg
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="1.85"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="micro-icon"
    aria-hidden="true"
  >
    <template v-if="name === 'search'">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </template>

    <template v-else-if="name === 'reload'">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </template>

    <template v-else-if="name === 'plus'">
      <path d="M12 5v14M5 12h14" />
    </template>

    <template v-else-if="name === 'edit'">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </template>

    <template v-else-if="name === 'delete'">
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M10 11v6M14 11v6" />
    </template>

    <template v-else-if="name === 'download'">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </template>

    <template v-else-if="name === 'upload'">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5" />
      <path d="M12 3v12" />
    </template>

    <template v-else-if="name === 'copy'">
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </template>

    <template v-else-if="name === 'close'">
      <path d="M18 6 6 18M6 6l12 12" />
    </template>

    <template v-else-if="name === 'eye'">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </template>

    <template v-else-if="name === 'heart'">
      <path d="M12 20.5S4 15.2 4 9.5A4.5 4.5 0 0 1 12 6.8 4.5 4.5 0 0 1 20 9.5c0 5.7-8 11-8 11Z" />
    </template>

    <template v-else-if="name === 'play'">
      <circle cx="12" cy="12" r="9.5" />
      <path d="m10 8.5 6 3.5-6 3.5Z" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="name === 'pause'">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M10 8.5v7M14 8.5v7" />
    </template>

    <template v-else-if="name === 'swap'">
      <path d="m16 3 4 4-4 4" />
      <path d="M20 7H4" />
      <path d="m8 21-4-4 4-4" />
      <path d="M4 17h16" />
    </template>

    <template v-else-if="name === 'camera'">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2Z" />
      <circle cx="12" cy="13" r="4" />
    </template>

    <template v-else-if="name === 'key'">
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </template>

    <template v-else-if="name === 'lock'">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </template>

    <template v-else-if="name === 'user'">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </template>

    <template v-else-if="name === 'users'">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20a7 7 0 0 1 14 0" />
      <circle cx="17" cy="9" r="3" />
      <path d="M16.5 14.5A6 6 0 0 1 22 20" />
    </template>

    <template v-else-if="name === 'login'">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <path d="m10 17 5-5-5-5" />
      <path d="M15 12H3" />
    </template>

    <template v-else-if="name === 'logout'">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </template>

    <template v-else-if="name === 'chevron-down'">
      <path d="m6 9 6 6 6-6" />
    </template>

    <template v-else-if="name === 'menu'">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </template>

    <template v-else-if="name === 'menu-fold'">
      <path d="M3 6h18M9 12h12M3 18h18" />
      <path d="m7 9-3 3 3 3" />
    </template>

    <template v-else-if="name === 'menu-unfold'">
      <path d="M3 6h18M3 12h12M3 18h18" />
      <path d="m17 9 3 3-3 3" />
    </template>

    <template v-else-if="name === 'shield'">
      <path d="M12 2 4 5.5v6c0 5.1 3.4 9.7 8 10.9 4.6-1.2 8-5.8 8-10.9v-6L12 2Z" />
      <path d="m9 12 2 2 4-4" />
    </template>

    <template v-else-if="name === 'help'">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.5 9.2a2.7 2.7 0 0 1 5.1.9c0 1.8-2.6 2.3-2.6 4" />
      <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="name === 'bolt'">
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </template>

    <template v-else-if="name === 'sparkles'">
      <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z" />
      <path d="M19 3v3M20.5 4.5h-3" />
    </template>

    <template v-else-if="name === 'image'">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-5-5L5 20" />
    </template>

    <template v-else-if="name === 'video'">
      <rect x="2" y="6" width="14" height="12" rx="2" />
      <path d="m16 10 6-3.5v11L16 14Z" />
    </template>

    <template v-else-if="name === 'file-pdf'">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8 15h3a1.5 1.5 0 0 0 0-3H8v6" />
    </template>

    <template v-else-if="name === 'file-doc'">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8M8 17h6" />
    </template>

    <template v-else-if="name === 'save'">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
      <path d="M17 21v-8H7v8M7 3v5h8" />
    </template>

    <template v-else-if="name === 'plug'">
      <path d="M12 22v-5" />
      <path d="M9 8V2M15 8V2" />
      <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
    </template>

    <template v-else-if="name === 'book'">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </template>

    <template v-else-if="name === 'arrow-right'">
      <path d="M5 12h14" />
      <path d="m13 5 7 7-7 7" />
    </template>

    <template v-else-if="name === 'check'">
      <path d="M20 6 9 17l-5-5" />
    </template>
  </svg>
</template>

<script setup lang="ts">
export type MicroIconName =
  | 'search'
  | 'reload'
  | 'plus'
  | 'edit'
  | 'delete'
  | 'download'
  | 'upload'
  | 'copy'
  | 'close'
  | 'eye'
  | 'heart'
  | 'play'
  | 'pause'
  | 'swap'
  | 'camera'
  | 'key'
  | 'lock'
  | 'user'
  | 'users'
  | 'login'
  | 'logout'
  | 'chevron-down'
  | 'menu'
  | 'menu-fold'
  | 'menu-unfold'
  | 'shield'
  | 'help'
  | 'bolt'
  | 'sparkles'
  | 'image'
  | 'video'
  | 'file-pdf'
  | 'file-doc'
  | 'save'
  | 'plug'
  | 'book'
  | 'arrow-right'
  | 'check'

withDefaults(
  defineProps<{
    name: MicroIconName
    size?: number
  }>(),
  {
    size: 14
  }
)
</script>

<style scoped>
.micro-icon {
  display: inline-block;
  vertical-align: -0.16em;
  flex-shrink: 0;
}
</style>
