import { Modal } from './Modal'

interface ImagePreviewModalProps {
  open: boolean
  src: string | null
  title?: string
  onClose: () => void
}

export function ImagePreviewModal({ open, src, title = 'Attachment Preview', onClose }: ImagePreviewModalProps) {
  return (
    <Modal open={open && Boolean(src)} title={title} size="lg" onClose={onClose}>
      {src && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <img
            src={src}
            alt={title}
            style={{
              maxWidth: '100%',
              maxHeight: '70vh',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              objectFit: 'contain',
            }}
          />
        </div>
      )}
    </Modal>
  )
}
