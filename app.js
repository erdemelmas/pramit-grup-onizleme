const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const page = location.pathname
all('a').filter(a => a.getAttribute('href') === page).forEach(a => {
  a.classList.add('current')
  a.setAttribute('aria-current', 'page')
})
one('#theme').onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.tema = root.dataset.theme } catch {}
}
function expand(element, button, state) {
  element.classList.toggle('open',state)
  button.setAttribute('aria-expanded',state)
}
function closeMenus() {
  all('.drop').forEach(d => expand(d,d.firstElementChild,false))
}
const menuButton = one('#menu')
const navigation = one('nav')
const mobileView = matchMedia('(max-width:980px)')
const menuShade = one('.menuShade')
function setMenu(open) {
  expand(navigation,menuButton,open)
  menuButton.setAttribute('aria-label',open ? 'Menüyü kapat' : 'Menüyü aç')
  document.body.classList.toggle('menuVisible',open)
  menuShade.hidden = !open
  for (const element of all('main,footer,.backtop,.topbar,header>*:not(nav):not(#menu)')) {
    element.inert = open
  }
  if (open) navigation.querySelector('a').focus({preventScroll:true})
  else navigation.scrollTop = 0
}
function dismiss() {
  closeMenus()
  if (navigation.classList.contains('open')) setMenu(false)
}
menuButton.onclick = () => {
  closeMenus()
  setMenu(!navigation.classList.contains('open'))
}
all('.drop').forEach(group => {
  const toggle = group.firstElementChild
  toggle.onclick = () => {
    const wasOpen = group.classList.contains('open')
    closeMenus()
    expand(group,toggle,!wasOpen)
    if (!wasOpen && mobileView.matches) {
      const offset = toggle.getBoundingClientRect().top-navigation.getBoundingClientRect().top
      navigation.scrollTop += Math.max(0,offset-14)
    }
  }
})
document.addEventListener('click',e => {
  if (e.target.closest('header a[href]')) {
    dismiss()
  } else if (!e.target.closest('header')) {
    if (navigation.classList.contains('open')) menuButton.focus({preventScroll:true})
    dismiss()
  } else if (!e.target.closest('.drop')) closeMenus()
})
document.addEventListener('keydown',e => {
  if (e.key === 'Escape') {
    const group = one('.drop.open')
    if (group) {
      closeMenus()
      group.firstElementChild.focus({preventScroll:true})
    } else if (navigation.classList.contains('open')) {
      dismiss()
      menuButton.focus({preventScroll:true})
    }
  }
  if (e.key === 'Tab' && navigation.classList.contains('open')) {
    const links = [...all('nav a,nav button').filter(el=>el.getClientRects().length),menuButton]
    const position = links.indexOf(document.activeElement)
    if (position === -1 || (!e.shiftKey && position === links.length-1) || (e.shiftKey && position === 0)) {
      e.preventDefault()
      links[e.shiftKey ? links.length-1 : 0].focus()
    }
  }
})
mobileView.addEventListener('change',dismiss)
window.addEventListener('pageshow',dismiss)
const slides = all('.slide')
if (slides.length) {
  const previews = all('.previews button')
  previews.forEach((button,i) => button.onclick = () => move(i-current))
  const header = one('header')
  // Ignore small trackpad rebounds when returning to the top.
  let atStart = scrollY <= 4
  function syncHeader() {
    if (scrollY <= 4) atStart = true
    else if (scrollY >= 28) atStart = false
    document.body.classList.toggle('at-start', atStart)
    header.classList.toggle('floating', atStart)
  }
  syncHeader()
  window.addEventListener('pageshow',syncHeader)
  window.addEventListener('scroll',syncHeader,{passive:true})
  document.addEventListener('keydown',e => {
    if (scrollY > 120 || one('nav.open') || e.target.closest('header')) return
    if (e.key === 'ArrowRight') move(1)
    if (e.key === 'ArrowLeft') move(-1)
  })
  const hero = one('.hero')
  const playback = one('.playback')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reducedMotion.matches
  let visible = true
  let current = 0
  slides.forEach((slide,i) => slide.inert = i !== current)
  let timer
  function schedule() {
    clearTimeout(timer)
    if (paused || !visible || document.hidden || one('nav.open') || one('.drop.open')) return
    timer = setTimeout(() => move(1), 5000)
  }
  function setPaused(value) {
    paused = value
    const label = paused ? 'Otomatik geçişi başlat' : 'Otomatik geçişi duraklat'
    playback.title = label
    playback.setAttribute('aria-label',label)
    playback.classList.toggle('paused',paused)
    hero.setAttribute('aria-live',paused ? 'polite' : 'off')
    schedule()
  }
  playback.onclick = () => setPaused(!paused)
  hero.addEventListener('focusin',e => {
    if (e.target !== playback && e.target.matches(':focus-visible')) setPaused(true)
  })
  reducedMotion.addEventListener('change',() => setPaused(reducedMotion.matches))
  document.addEventListener('visibilitychange',schedule)
  new MutationObserver(schedule).observe(one('nav'),{attributes:true,subtree:true,attributeFilter:['class']})
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  },{threshold:0.25}).observe(hero)
  function move(step) {
    if (!step) return
    slides[current].inert = true
    slides[current].classList.remove('active')
    current = (current + step + slides.length) % slides.length
    slides[current].inert = false
    slides[current].classList.add('active')
    previews.forEach((button,i) => button.setAttribute('aria-pressed',String(i===current)))
    one('.catalog').hidden = current !== 0
    schedule()
  }
  let start
  hero.ontouchstart = e => start = e.touches[0]
  hero.ontouchend = e => {
    if (!start) return
    const end = e.changedTouches[0]
    const distance = start.clientX - end.clientX
    if (Math.abs(distance)>60 && Math.abs(distance)>Math.abs(start.clientY-end.clientY)) move(Math.sign(distance))
    start = null
  }
  setPaused(paused)

}
const dialog = one('dialog')
if (dialog) {
  const photos = all('.zoom img')
  let index = 0
  function show(i) {
    index = (i + photos.length) % photos.length
    dialog.querySelector('img').src = photos[index].src
    dialog.querySelector('img').alt = photos[index].alt+' · '+(index+1)
    dialog.querySelector('output').textContent = (index+1)+' / '+photos.length
  }
  all('.zoom').forEach((b,i) => b.onclick = () => {
    show(i)
    dialog.showModal()
  })
  const [close,prev,next] = all('dialog button')
  close.onclick = () => dialog.close()
  prev.onclick = () => show(index-1)
  next.onclick = () => show(index+1)
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft') prev.click()
    if (e.key === 'ArrowRight') next.click()
  }
}
const search = one('input[type=search]')
if (search) search.oninput = () => {
  const query = search.value.trim().toLocaleLowerCase('tr')
  const rows = all('article p')
  rows.forEach(p => p.hidden = !p.textContent.toLocaleLowerCase('tr').includes(query))
  one('output').textContent = rows.filter(p => !p.hidden).length+' sonuç'
}
const useDraft = !['www.pramitgrup.com','pramitgrup.com'].includes(location.hostname)
const form = one('form')
if (form) {
  const status = form.querySelector('[role=status]')
  const submit = form.querySelector('button')
  const draft = one('#draft')
  function updateDraft() {
    const body = all('form label').map(label => label.textContent+': '+label.control.value).join('\n')
    draft.href = 'mailto:info@pramitgrup.com?subject=Pramit%20Grup&body='+encodeURIComponent(body)
  }
  const messages = new Map([["asil-konaklari", "Merhaba, Asil Konakları hakkında bilgi almak istiyorum."],["tuzla-pearl", "Merhaba, Tuzla Pearl hakkında bilgi almak istiyorum."],["ceylani-villalari", "Merhaba, Ceylani Villaları hakkında bilgi almak istiyorum."],["kayi-boyu-is-merkezi", "Merhaba, Kayı Boyu İş Merkezi hakkında bilgi almak istiyorum."],["meltem-sitesi", "Merhaba, Meltem Sitesi hakkında bilgi almak istiyorum."],["kayi-boyu-evleri", "Merhaba, Kayı Boyu Konakları hakkında bilgi almak istiyorum."],["oguz-evler", "Merhaba, Oğuz Evler hakkında bilgi almak istiyorum."],
    ['referanslarimiz','Merhaba, referanslarınız hakkında bilgi almak istiyorum.'],
    ['kentsel-donusum','Merhaba, binamın kentsel dönüşüm süreci hakkında bilgi almak istiyorum.']
  ])
  const message = form.querySelector('textarea')
  const subject = new URLSearchParams(location.search).get('konu')
  if (messages.has(subject) && !message.value) message.value = messages.get(subject)
  form.oninput = updateDraft
  updateDraft()
  if (useDraft) {
    submit.firstChild.textContent = 'E-posta Taslağı Aç '
    status.textContent = 'Mesajınızı açılan e-posta taslağından gönderebilirsiniz.'
    draft.hidden = true
  }
  form.onsubmit = async e => {
    e.preventDefault()
    updateDraft()
    if (useDraft) {
      location.href = draft.href
      return
    }
    submit.disabled = true
    status.textContent = 'Gönderiliyor…'
    const fields = new URLSearchParams(new FormData(form))
    fields.set('contact_subject','İletişim')
    try {
      const response = await fetch(form.action, {
        method:'POST', body:fields, signal:AbortSignal.timeout(15000)
      })
      if (!response.ok || !['true','1'].includes((await response.text()).trim())) {
        throw new Error('Gönderim doğrulanamadı')
      }
      status.textContent = 'Mesajınız gönderildi.'
      form.reset()
      updateDraft()
    } catch {
      status.textContent = 'Gönderim doğrulanamadı. Mesajınızı e-posta uygulamanızdan da iletebilirsiniz.'
    } finally {
      submit.disabled = false
    }
  }
}
// Animate the visible digits while keeping the final value available to screen readers.
function animateNumber(label) {
  const original = label.textContent
  const target = Number(original.replace(/[^0-9]/g,''))
  const suffix = original.endsWith('+') ? '+' : ''
  const digits = document.createElement('span')
  digits.setAttribute('aria-hidden','true')
  label.setAttribute('aria-label',original)
  label.replaceChildren(digits)
  const formatter = new Intl.NumberFormat('tr-TR')
  const start = performance.now()
  function frame(now) {
    const progress = Math.min(1,Math.max(0,(now-start)/1200))
    const value = Math.round(target*(1-(1-progress)**3))
    digits.textContent = formatter.format(value)+suffix
    if (progress < 1) requestAnimationFrame(frame)
    else label.textContent = original
  }
  requestAnimationFrame(frame)
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const element = entry.target
      entrances.unobserve(element)
      element.classList.add('arrived')
      if (element.matches('.stats div')) animateNumber(element.querySelector('b'))
    }
  })
  all('.heading,.row,.tabs,.card,.stats div,.about>*,.company,.zoom,.split>aside,main>h2,footer>div').forEach(element => {
    entrances.observe(element)
  })
}


const filters = all('.portfolioFilters button')
const portfolio = all('.collection .estate')
function filterPortfolio(index) {
  filters.forEach((button, i) => button.setAttribute('aria-pressed',String(i === index)))
  const status = ['featured','ongoing','complete'][index]
  one('.collection').dataset.filter = status
  portfolio.forEach(card => {
    card.hidden = status === 'featured' ? !card.dataset.featured : card.dataset.status !== status
  })
}
if (filters.length) {
  filters.forEach((button,i) => button.onclick = () => filterPortfolio(i))
  filterPortfolio(0)
}
const openGallery = one('.openGallery')
if (openGallery) {
  openGallery.onclick = () => one('.zoom').click()
  dialog.addEventListener('touchstart',e => {
    const x = e.touches[0].clientX
    const y = e.touches[0].clientY
    dialog.ontouchend = event => {
      const touch = event.changedTouches[0]
      const distance = x - touch.clientX
      if (Math.abs(distance) > 55 && Math.abs(distance) > Math.abs(y-touch.clientY)) {
        const buttons = all('dialog div button')
        buttons[distance>0 ? 1 : 0].click()
      }
    }
  })
}

const backToTop = one('.backtop')
function updateBackToTop() {
  backToTop.hidden = scrollY < innerHeight * .8
}
updateBackToTop()
window.addEventListener('scroll',updateBackToTop,{passive:true})
backToTop.onclick = event => {
  event.preventDefault()
  one('.logo').focus({preventScroll:true})
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
}

const sectionButton = one('.corporateLinks button')
if (sectionButton) {
  sectionButton.onclick = () => {
    const opened = sectionButton.getAttribute('aria-expanded') === 'true'
    sectionButton.setAttribute('aria-expanded', String(!opened))
  }
  sectionButton.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sectionButton.offsetWidth) {
      sectionButton.setAttribute('aria-expanded','false')
      sectionButton.focus()
    }
  })
}
