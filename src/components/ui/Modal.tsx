import { useEffect, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  title: string
  subtitle?: string
  size?: 'md' | 'lg'
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function Modal({ open, title, subtitle, size = 'md', onClose, children, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="overlay" role="dialog" aria-modal="true" onMouseDown={onClose}>
      <div className={`modal ${size === 'lg' ? 'modal-lg' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close modal" title="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

interface ConfirmModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  reasonLabel?: string
  reasonPlaceholder?: string
  reasonRequired?: boolean
  confirmTextToType?: string
  onCancel: () => void
  onConfirm: (reason: string) => void
}

export function ConfirmModal(props: ConfirmModalProps) {
  if (!props.open) return null
  return <ConfirmModalInner {...props} />
}

function ConfirmModalInner({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  reasonLabel,
  reasonPlaceholder,
  reasonRequired = false,
  confirmTextToType,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const [reason, setReason] = useState('')
  const [typed, setTyped] = useState('')

  const isReasonInvalid = reasonRequired && !reason.trim()
  const isTypedInvalid = Boolean(confirmTextToType && typed.trim() !== confirmTextToType)
  const disabled = isReasonInvalid || isTypedInvalid

  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            disabled={disabled}
            onClick={() => onConfirm(reason.trim())}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="stack-md">
        <p className="text-secondary">{description}</p>
        {reasonLabel && (
          <label className="field">
            <span className="field-label">
              {reasonLabel}
              {reasonRequired && <span className="field-required">*</span>}
            </span>
            <textarea
              className="textarea"
              placeholder={reasonPlaceholder ?? 'Add a clear note for the audit log...'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        )}
        {confirmTextToType && (
          <label className="field">
            <span className="field-label">
              Type <code>{confirmTextToType}</code> to confirm <span className="field-required">*</span>
            </span>
            <input
              type="text"
              className="input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={confirmTextToType}
            />
          </label>
        )}
      </div>
    </Modal>
  )
}
