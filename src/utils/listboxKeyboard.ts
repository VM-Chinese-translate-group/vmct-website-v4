export function handleListboxNavigation(
  event: KeyboardEvent,
  index: number,
  optionCount: number,
  focusOption: (index: number) => void,
) {
  if (optionCount === 0) return

  let nextIndex: number
  switch (event.key) {
    case 'ArrowDown':
      nextIndex = (index + 1) % optionCount
      break
    case 'ArrowUp':
      nextIndex = (index - 1 + optionCount) % optionCount
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = optionCount - 1
      break
    default:
      return
  }

  event.preventDefault()
  focusOption(nextIndex)
}
