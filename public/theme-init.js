(function () {
  try {
    var THEMES = {
      'nautical-dark': { kind: 'dark', themeColor: '#0e1a2b' },
      'abyss-dark': { kind: 'dark', themeColor: '#020202' },
      'nautical-light': { kind: 'light', themeColor: '#e9f1f5' },
    }
    var DEFAULT_THEME = 'nautical-dark'

    var getSystemTheme = function () {
      if (typeof window.matchMedia === 'function') {
        return window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'nautical-light'
          : 'nautical-dark'
      }
      return DEFAULT_THEME
    }

    var saved = window.localStorage ? window.localStorage.getItem('animatch_theme') : null
    var resolved = DEFAULT_THEME

    if (saved && Object.prototype.hasOwnProperty.call(THEMES, saved)) {
      resolved = saved
    } else if (saved === 'dark') {
      resolved = 'nautical-dark'
    } else if (saved === 'light') {
      resolved = 'nautical-light'
    } else if (saved === 'system' || !saved) {
      resolved = getSystemTheme()
    }

    var theme = THEMES[resolved] || THEMES[DEFAULT_THEME]
    document.documentElement.setAttribute('data-palette', resolved)
    document.documentElement.setAttribute('data-theme', theme.kind)

    var meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', theme.themeColor)
    }
  } catch {
    // ignore storage or DOM errors
  }
})()
