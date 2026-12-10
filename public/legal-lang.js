(function () {
  function readStoredLang() {
    try {
      return (
        window.localStorage.getItem('animatch_lang') ||
        window.localStorage.getItem('animatch_language') ||
        ''
      )
    } catch {
      return ''
    }
  }

  function writeStoredLang(canonical) {
    try {
      window.localStorage.setItem('animatch_lang', canonical)
    } catch {
      // Storage indisponivel ou bloqueado pelo navegador
    }
  }

  function toDomLang(raw) {
    var value = String(raw || '').trim().toLowerCase()
    if (value.indexOf('en') === 0) return 'en'
    if (value.indexOf('ja') === 0) return 'ja'
    return 'pt'
  }

  function toCanonicalLang(domLang) {
    if (domLang === 'en') return 'en'
    if (domLang === 'ja') return 'ja'
    return 'pt-BR'
  }

  var initialRaw =
    readStoredLang() ||
    (typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'pt-BR')
  var initialDomLang = toDomLang(initialRaw)

  function setLang(rawLang, shouldPersist) {
    var domLang = toDomLang(rawLang)
    var canonical = toCanonicalLang(domLang)
    document.body.className = 'lang-' + domLang
    document.documentElement.lang = canonical

    var buttons = document.querySelectorAll('.lang-switch button')
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i]
      var isActive = btn.dataset.switch === domLang
      btn.classList.toggle('active', isActive)
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false')
    }

    if (shouldPersist) {
      writeStoredLang(canonical)
    }
  }

  setLang(initialDomLang, true)

  var buttons = document.querySelectorAll('.lang-switch button')
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      setLang(this.dataset.switch, true)
    })
  }
})()
