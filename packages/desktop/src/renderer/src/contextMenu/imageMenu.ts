import { clipboardImagePath, copyImageToClipboard, readImagePng } from '@/util/clipboard'
import { popupContextMenu } from './popupMenu'
import type { ContextMenuItem } from './popupMenu'

interface ImageCopyAction {
  id: string
  label: string
  enabled?: boolean
  click: () => void
}

/** Use the rendered file URL, which Muya has already resolved against the document. */
const absoluteImagePath = (src: string): string | null => {
  try {
    if (new URL(src).protocol !== 'file:') return null
    const absolute = window.path.normalize(clipboardImagePath(src))
    return window.path.isAbsolute(absolute) ? absolute : null
  } catch {
    return null
  }
}

export const imageFilePaths = (src: string, documentPath?: string): { absolute: string; relative: string | null } | null => {
  if (!documentPath || !window.path.isAbsolute(documentPath)) return null
  const absolute = absoluteImagePath(src)
  if (!absolute) return null
  try {
    const relative = window.path.relative(window.path.dirname(documentPath), absolute)
    return {
      absolute,
      // A Windows image on another drive has no relative path.
      relative: window.path.isAbsolute(relative) ? null : relative.startsWith('.') ? relative : `.${window.path.sep}${relative}`
    }
  } catch {
    return null
  }
}

export const createImageCopyActions = (
  image: HTMLImageElement,
  documentPath: string | undefined,
  translate: (key: string) => string,
  onError: (error: unknown) => void
): ImageCopyAction[] => {
  const src = image.currentSrc || image.src
  const paths = imageFilePaths(src, documentPath)
  const items: ImageCopyAction[] = [
    {
      id: 'copy-image',
      label: translate('contextMenu.copyImage'),
      enabled: image.complete && image.naturalWidth > 0,
      click: () => {
        void copyImageToClipboard(() => readImagePng(src))
          .then(written => { if (!written) throw new Error('The clipboard rejected the image') })
          .catch(onError)
      }
    }
  ]
  if (paths) {
    items.push(
      {
        id: 'copy-relative-image-path',
        label: translate('contextMenu.copyRelativeImagePath'),
        enabled: paths.relative !== null,
        click: () => { if (paths.relative !== null) void window.electron.clipboard.writeText(paths.relative).catch(onError) }
      },
      {
        id: 'copy-absolute-image-path',
        label: translate('contextMenu.copyAbsoluteImagePath'),
        click: () => { void window.electron.clipboard.writeText(paths.absolute).catch(onError) }
      }
    )
  }
  return items
}

export const showImageContextMenu = (
  event: MouseEvent,
  documentPath: string | undefined,
  translate: (key: string) => string,
  onError: (error: unknown) => void,
  onOpenError: (error: unknown) => void = onError
): boolean => {
  if (!(event.target instanceof HTMLImageElement)) return false
  // Handle images before Muya's reading-mode menu and Electron's native text menu.
  event.preventDefault()
  event.stopPropagation()
  const items: ContextMenuItem[] = createImageCopyActions(event.target, documentPath, translate, onError)
  const src = event.target.getAttribute('src') ?? ''
  // Without a document directory, Muya can turn relative paths into ambiguous
  // file://host URLs. Only an explicit hostless absolute URL is safe then.
  const hasDocumentPath = !!documentPath && window.path.isAbsolute(documentPath)
  const absolute = hasDocumentPath || /^file:\/\/\//i.test(src) ? absoluteImagePath(src) : null
  if (absolute) {
    items.push({
      id: 'open-image-default-application',
      label: translate('contextMenu.openImageWithDefaultApplication'),
      click: () => {
        void (async() => {
          const isImage = await window.fileUtils.isImageFile(absolute)
          if (!isImage) throw new Error(`File missing or not a supported image: ${absolute}`)
          const error = await window.electron.shell.openPath(absolute)
          if (error) throw new Error(error)
        })().catch(onOpenError)
      }
    })
  }
  popupContextMenu(items, { x: event.clientX, y: event.clientY })
  return true
}
