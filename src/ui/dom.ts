export const el = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!
export function label(target: string | Element, value: string) {
  const node = typeof target === 'string' ? el(target) : target
  if (node.textContent !== value) node.textContent = value
}
export function show(target: string | HTMLElement, on: boolean) {
  const node = typeof target === 'string' ? el(target) : target
  if (node.hidden === on) node.hidden = !on
}
export const css = (color: number) => '#' + color.toString(16).padStart(6, '0')

export type Ticket = {
  title: string
  value: string
  body: string
  confirm: string
  accept?: () => void
  decline?: string
  cancel?: () => void
  // Esc puts the slip away without choosing either.
  dismiss?: () => void
  color?: string
  // Shows the save box: `text` fills it, an empty string leaves it open for a paste.
  text?: string
}
export const slipDelay = 400
let slipTimer = 0
// Returns the save box, so an import can read what was pasted.
export function modal({ title, value, body, confirm, accept, decline, cancel, dismiss, color, text }: Ticket) {
  const dialog = el<HTMLDialogElement>('dialog')
  const field = el<HTMLTextAreaElement>('dialog textarea')
  if (color) dialog.style.setProperty('--route', color)
  else dialog.style.removeProperty('--route')
  label('#dialog-title', title)
  label('dialog strong', value)
  label('dialog p', body)
  label('#confirm', confirm)
  label('#cancel', decline ?? 'Stay on this bus')
  show('#cancel', !!accept || !!decline)
  show(field, text !== undefined)
  field.value = text ?? ''
  field.readOnly = !!text
  const close = (then?: () => void) => () => {
    dialog.close()
    then?.()
  }
  el('#confirm').onclick = close(accept)
  el('#cancel').onclick = close(cancel)
  // Braces matter: a handler that returns false would keep the slip open.
  dialog.oncancel = () => {
    dismiss?.()
  }
  // A yell already on its way down would answer a slip nobody has read yet.
  const buttons = [el<HTMLButtonElement>('#confirm'), el<HTMLButtonElement>('#cancel')]
  const arm = (on: boolean) => buttons.forEach((button) => (button.disabled = !on))
  arm(false)
  clearTimeout(slipTimer)
  slipTimer = window.setTimeout(() => {
    arm(true)
    if (field.hidden) buttons[0].focus()
  }, slipDelay)
  if (!dialog.open) dialog.showModal()
  if (text) field.select()
  return field
}

let toastTimer = 0
export function toast(text: string) {
  label('#toast', text)
  show('#toast', true)
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => show('#toast', false), 2000)
}

let captionTimer = 0
export function caption(who: string, words: string, seconds: number) {
  label('#caption b', who)
  label('#caption span', words)
  show('#caption', true)
  clearTimeout(captionTimer)
  captionTimer = window.setTimeout(() => show('#caption', false), seconds * 1000)
}
