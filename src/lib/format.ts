export function formatCurrency(value: number, currency = 'PKR'): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)
  return `${currency} ${formatted}`
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatDateShort(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

export function shortId(id: string): string {
  if (!id || id.length <= 10) return id
  return `${id.slice(0, 6)}…${id.slice(-4)}`
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]): void {
  const escape = (cell: string | number | boolean | null | undefined) => {
    const str = cell == null ? '' : String(cell)
    return `"${str.replace(/"/g, '""')}"`
  }
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

export function formatPhone(countryCode?: string, phoneNumber?: string): string {
  if (!phoneNumber) return '—'
  const code = countryCode?.trim()
  return code ? `${code}-${phoneNumber.trim()}` : phoneNumber.trim()
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand for non-HTTPS origins such as LAN IPs.
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export function buildSocialUrl(platform: 'whatsapp' | 'facebook' | 'telegram' | 'instagram', value: string): string {
  const trimmed = value.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed

  if (platform === 'whatsapp') {
    const digits = trimmed.replace(/\D/g, '')
    return `https://wa.me/${digits}`
  }

  const handle = trimmed.replace(/^@+/, '')
  if (platform === 'telegram') return `https://t.me/${handle}`
  if (platform === 'instagram') return `https://instagram.com/${handle}`
  return `https://facebook.com/${handle}`
}

export function formatUserLabel(user: { nickName?: string; accountId?: string; countryCode?: string; phoneNumber?: string; id: string }): string {
  if (user.nickName) return user.nickName
  if (user.accountId) return user.accountId
  if (user.phoneNumber) return formatPhone(user.countryCode, user.phoneNumber)
  return shortId(user.id)
}
