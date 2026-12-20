import { initNav } from './navigation.js'
initNav()
if (document.querySelector('[data-illustration]')) import('./illustrations.js').then(({ initCovers }) => initCovers())
const filters = document.querySelector('.filters')
if (filters) {
  const buttons = filters.querySelectorAll('button'),
    items = document.querySelectorAll('[data-entry]')
  const filter = (button) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
    let count = 0
    items.forEach((card) => {
      card.hidden = !!button.dataset.filter && !button.dataset.filter.split(' ').includes(card.dataset.entry)
      if (!card.hidden) count++
    })
    filters.querySelector('span').textContent = count + (count === 1 ? ' project' : ' projects')
  }
  filters.hidden = false
  buttons.forEach((b) => (b.onclick = () => filter(b)))
  filter(buttons[0])
  window.addEventListener('hashchange', () => {
    filter(buttons[0])
    document.getElementById(location.hash.slice(1))?.scrollIntoView()
  })
}
if (document.querySelector('.paper-guide')) {
  const reveal = () => {
    const item = document.getElementById(location.hash.slice(1))
    if (item?.matches('.paper-guide details')) item.open = true
  }
  window.addEventListener('hashchange', reveal)
  reveal()
}
const lab = document.querySelector('.count-lab')
if (lab) {
  const buttons = lab.querySelectorAll('[data-count]')
  for (const b of buttons)
    b.onclick = () => {
      const mode = b.dataset.count
      lab.dataset.mode = mode
      buttons.forEach((el) => el.setAttribute('aria-pressed', String(el === b)))
      for (const el of lab.querySelectorAll('[data-all]')) el.textContent = el.dataset[mode]
      lab.querySelector('.count-result span').textContent =
        mode === 'all' ? 'catalog entries' : 'distinct titles'
      lab.querySelector('code').innerHTML =
        mode === 'all' ? 'SELECT COUNT(*)<br>FROM courses' : 'SELECT COUNT(DISTINCT title)<br>FROM courses'
    }
}
const road = document.querySelector('.traffic')
if (road) import('./traffic.js').then(({ traffic }) => traffic(road))
const form = document.getElementById('contact-form')
if (form)
  form.onsubmit = (event) => {
    event.preventDefault()
    const values = new FormData(form)
    const msg = values.get('message') + '\n\n' + values.get('name') + '\n' + values.get('email')
    location.href =
      form.action +
      '?subject=' +
      encodeURIComponent(values.get('subject')) +
      '&body=' +
      encodeURIComponent(msg)
    document.getElementById('contact-status').textContent =
      'If no email app opened, copy the address above and paste your message into your preferred email service.'
  }

if (document.querySelector('.field')) import('./motion.js').then(({ initField }) => initField())
const photo = document.querySelector('#photo')
if (photo) {
  document.querySelector('.portrait').onclick = () => photo.showModal()
  photo.onclick = () => photo.close()
}

const menu = document.querySelector('.cv-menu')
if (menu) {
  const close = () => (menu.open = false)
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) || e.target.closest('a')) close()
  })
  document.addEventListener('focusin', (e) => {
    if (!menu.contains(e.target)) close()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      close()
      menu.querySelector('summary').focus()
    }
  })
}
for (const button of document.querySelectorAll('[data-copy]')) {
  button.onclick = async () => {
    const message = button.nextElementSibling
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      message.textContent = 'Copied'
    } catch {
      message.textContent = 'Select the text to copy'
    }
    setTimeout(() => (message.textContent = ''), 2400)
  }
}
for (const section of document.querySelectorAll('[data-demo]')) {
  import('./explorer/index.js').then(({ mountDemo }) => mountDemo(section, section.dataset.demo))
}
