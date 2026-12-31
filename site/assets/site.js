// The organization homepage and its projects share this preference on Pages.
const locale = document.querySelector('.locale')
try {
  const last = localStorage.getItem('jihoop-lang')
  if (document.documentElement.lang === 'ko') {
    localStorage.setItem('jihoop-lang', 'ko')
  } else if (last === 'ko' || (!last && navigator.language.startsWith('ko'))) {
    location.replace('ko/' + location.search + location.hash)
  }
} catch {}

// Only known local radio values may select content. Keep both choices
// when switching languages or sharing a link to a section.
const inputs = [...document.querySelectorAll('input[type=radio]')]
const query = new URLSearchParams(location.search)
for (const input of inputs) {
  if (query.get(input.name) === input.value) input.checked = true
}
function choices() {
  const url = new URL(location.href)
  for (const input of inputs) {
    if (!input.checked) continue
    if (input.defaultChecked) url.searchParams.delete(input.name)
    else url.searchParams.set(input.name, input.value)
  }
  locale.hash = url.hash
  locale.search = url.search
  if (url.href !== location.href) {
    try { history.replaceState(history.state, '', url) } catch {}
  }
}
choices()
addEventListener('hashchange', choices)
addEventListener('pageshow', choices)
locale.addEventListener('click', () => {
  try { localStorage.setItem('jihoop-lang', locale.hreflang) } catch {}
})

const button = document.querySelector('.commands button')
const label = button.querySelector('span')
const original = label.textContent
const feedback = document.querySelector('[role=status]')
let reset
let generation = 0
function clearFeedback() {
  generation++
  clearTimeout(reset)
  feedback.textContent = ''
  label.textContent = original
}
for (const input of inputs) {
  input.addEventListener('change', () => {
    clearFeedback()
    choices()
  })
}
button.hidden = false
button.addEventListener('click', async () => {
  clearFeedback()
  const active = generation
  const source = document.querySelector('[name=boot][value=source]').checked
  const commands = document.querySelector(source ? '.commands pre.source' : '.commands pre.disk')
  try {
    await navigator.clipboard.writeText(commands.textContent)
    if (generation !== active) return
    label.textContent = button.dataset.copied
    reset = setTimeout(clearFeedback, 2000)
  } catch {
    if (generation !== active) return
    commands.focus()
    getSelection().selectAllChildren(commands)
    feedback.textContent = button.dataset.manual
  }
})
