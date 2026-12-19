let prompt
const listeners = new Set()
function update(value) {
  prompt = value
  for (const listener of listeners) listener()
}
export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function installState() {
  if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) return "installed"
  return prompt ? "ready" : "browser"
}
export async function install() {
  const current = prompt
  if (!current) return
  update(undefined)
  await current.prompt()
  await current.userChoice
}
export function watchInstall() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    update(event)
  })
  window.addEventListener("appinstalled", () => update(undefined))
}
