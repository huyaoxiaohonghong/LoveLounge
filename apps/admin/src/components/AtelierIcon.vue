<template>
  <span
    class="atelier-icon"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :title="alt || undefined"
  >
    <img :src="pngSrc" :alt="alt || resolvedKey" class="atelier-icon-img" />
  </span>
</template>

<script lang="ts">
export { ATELIER_MENU_ICON_OPTIONS } from '@/constants/atelierIcons'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { resolveAtelierIconKey, type AtelierIconKey } from '@/constants/atelierIcons'
import menuGalaxyPng from '@/assets/icons/menu-galaxy.png'
import menuLoveCardPng from '@/assets/icons/menu-love-card.png'
import menuCocktailPng from '@/assets/icons/menu-cocktail.png'
import menuUserPng from '@/assets/icons/menu-user.png'
import menuTeamPng from '@/assets/icons/menu-team.png'
import menuRolePng from '@/assets/icons/menu-role.png'
import menuMenuPng from '@/assets/icons/menu-menu.png'
import menuSettingsPng from '@/assets/icons/menu-settings.png'
import menuConfigPng from '@/assets/icons/menu-config.png'
import menuAiPng from '@/assets/icons/menu-ai.png'
import menuFilePng from '@/assets/icons/menu-file.png'
import menuDictPng from '@/assets/icons/menu-dict.png'
import menuLogPng from '@/assets/icons/menu-log.png'
import featFolderPng from '@/assets/icons/feat-folder.png'
import featStoragePng from '@/assets/icons/feat-storage.png'
import featArchivePng from '@/assets/icons/feat-archive.png'
import featOauthPng from '@/assets/icons/feat-oauth.png'
import featPalettePng from '@/assets/icons/feat-palette.png'

const props = withDefaults(
  defineProps<{
    name?: string | null
    size?: number
    alt?: string
  }>(),
  {
    name: 'galaxy',
    size: 22,
    alt: ''
  }
)

const PNG_ICONS: Record<AtelierIconKey, string> = {
  galaxy: menuGalaxyPng,
  'love-card': menuLoveCardPng,
  cocktail: menuCocktailPng,
  user: menuUserPng,
  team: menuTeamPng,
  role: menuRolePng,
  menu: menuMenuPng,
  settings: menuSettingsPng,
  config: menuConfigPng,
  ai: menuAiPng,
  file: menuFilePng,
  dict: menuDictPng,
  log: menuLogPng,
  folder: featFolderPng,
  storage: featStoragePng,
  archive: featArchivePng,
  oauth: featOauthPng,
  palette: featPalettePng
}

const resolvedKey = computed(() => resolveAtelierIconKey(props.name))
const pngSrc = computed(() => PNG_ICONS[resolvedKey.value])
</script>

<style scoped lang="scss">
.atelier-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 6px;
  background: #0c0b0a;
  border: 1px solid rgba(216, 178, 124, 0.22);
  overflow: hidden;
  vertical-align: middle;
  box-shadow: inset 0 1px 0 rgba(236, 209, 163, 0.08);
}

.atelier-icon-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transform: scale(1.16);
}
</style>
