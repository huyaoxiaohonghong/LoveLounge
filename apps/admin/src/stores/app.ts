import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const PREFS_KEY = 'll_admin_prefs_v1'

interface StoredPrefs {
  collapsed: boolean
  primaryColor: string
  compactMode: boolean
  reducedMotion: boolean
}

function loadPrefs(): StoredPrefs {
  const defaults: StoredPrefs = {
    collapsed: false,
    primaryColor: '#D8B27C',
    compactMode: false,
    reducedMotion: false
  }
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>
    const storedColor =
      typeof parsed.primaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.primaryColor)
        ? parsed.primaryColor
        : defaults.primaryColor
    return {
      collapsed: Boolean(parsed.collapsed),
      primaryColor: storedColor.toUpperCase() === '#E86A92' ? defaults.primaryColor : storedColor,
      compactMode: Boolean(parsed.compactMode),
      reducedMotion: Boolean(parsed.reducedMotion)
    }
  } catch {
    return defaults
  }
}

export const useAppStore = defineStore('app', () => {
  const initial = loadPrefs()

  const collapsed = ref(initial.collapsed)
  const primaryColor = ref(initial.primaryColor)
  const compactMode = ref(initial.compactMode)
  const reducedMotion = ref(initial.reducedMotion)

  function syncDomPrefs() {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion.value)
    document.documentElement.style.setProperty('--ll-primary', primaryColor.value)
  }

  function persistPrefs() {
    try {
      const payload: StoredPrefs = {
        collapsed: collapsed.value,
        primaryColor: primaryColor.value,
        compactMode: compactMode.value,
        reducedMotion: reducedMotion.value
      }
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota / private mode
    }
  }

  syncDomPrefs()

  watch([collapsed, primaryColor, compactMode, reducedMotion], () => {
    syncDomPrefs()
    persistPrefs()
  })

  function toggleCollapsed() {
    collapsed.value = !collapsed.value
  }

  function setCollapsed(value: boolean) {
    collapsed.value = value
  }

  function resetPrefs() {
    collapsed.value = false
    primaryColor.value = '#D8B27C'
    compactMode.value = false
    reducedMotion.value = false
  }

  return {
    collapsed,
    primaryColor,
    compactMode,
    reducedMotion,
    toggleCollapsed,
    setCollapsed,
    resetPrefs
  }
})
