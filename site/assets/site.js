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

const editor = document.querySelector('input[value=editor]')
if (new URLSearchParams(location.search).get('view') === 'editor') editor.checked = true
function updateLocale() {
  locale.hash = location.hash
  locale.search = editor.checked ? '?view=editor' : ''
}
updateLocale()
addEventListener('hashchange', updateLocale)
document.querySelector('.views').addEventListener('change', updateLocale)
locale.addEventListener('click', () => {
  try { localStorage.setItem('jihoop-lang', locale.hreflang) } catch {}
})

const button = document.querySelector('.commands button')
const label = button.querySelector('span')
const original = label.textContent
const commands = document.querySelector('.commands pre')
const feedback = document.querySelector('[role=status]')
let reset
button.hidden = false
button.addEventListener('click', async () => {
  clearTimeout(reset)
  feedback.textContent = ''
  label.textContent = original
  try {
    await navigator.clipboard.writeText(commands.textContent)
    label.textContent = button.dataset.copied
    reset = setTimeout(() => { label.textContent = original }, 2000)
  } catch {
    commands.focus()
    getSelection().selectAllChildren(commands)
    feedback.textContent = button.dataset.manual
  }
})
