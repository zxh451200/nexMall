import { useState } from 'react'
import { Check, MapPin, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ViewHeader } from './orders'
import { useMall, useZh } from './store'

export function AddressView() {
  const { t } = useTranslation()
  const zh = useZh()
  const addresses = useMall((s) => s.addresses)
  const selectedAddressId = useMall((s) => s.selectedAddressId)
  const selectAddress = useMall((s) => s.selectAddress)
  const setDefaultAddress = useMall((s) => s.setDefaultAddress)
  const addAddress = useMall((s) => s.addAddress)

  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [addr, setAddr] = useState('')

  const save = () => {
    if (!name.trim() || !phone.trim() || !addr.trim()) {
      toast.warning(t('mallMp.addr.fillAll'))
      return
    }
    addAddress(name.trim(), phone.trim(), addr.trim(), zh)
    setName('')
    setPhone('')
    setAddr('')
    setAdding(false)
    toast.success(t('mallMp.addr.savedToast'))
  }

  return (
    <>
      <ViewHeader title={t('mallMp.addr.title')} />
      <div className="mpm-no-scrollbar flex-1 space-y-2 overflow-y-auto overscroll-contain p-3">
        {addresses.map((a) => (
          <div
            key={a.id}
            className={`rounded-2xl border-2 bg-card p-3 shadow-sm transition-colors ${
              a.id === selectedAddressId ? 'border-[var(--mpm-red)]/60' : 'border-transparent'
            }`}
          >
            <button type="button" onClick={() => selectAddress(a.id)} className="flex w-full items-start gap-2 text-start">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mpm-red)]" />
              <span className="flex-1">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {a.name}
                  <span className="text-xs font-normal text-muted-foreground">{a.phone}</span>
                  {a.isDefault && (
                    <span className="rounded bg-[var(--mpm-red)]/10 px-1.5 text-[10px] font-semibold text-[var(--mpm-red)]">
                      {t('mallMp.addr.default')}
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{zh ? a.addr.zh : a.addr.en}</span>
              </span>
              {a.id === selectedAddressId && <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--mpm-red)]" />}
            </button>
            {!a.isDefault && (
              <button
                type="button"
                onClick={() => {
                  setDefaultAddress(a.id)
                  toast.success(t('mallMp.addr.defaultSetToast'))
                }}
                className="mt-2 min-h-[36px] rounded-full border px-3 text-[11px] text-muted-foreground transition-colors hover:border-[var(--mpm-red)] hover:text-[var(--mpm-red)]"
              >
                {t('mallMp.addr.setDefault')}
              </button>
            )}
          </div>
        ))}

        {adding ? (
          <div className="space-y-2 rounded-2xl bg-card p-3 shadow-sm">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('mallMp.addr.namePlaceholder')}
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-[var(--mpm-red)]"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('mallMp.addr.phonePlaceholder')}
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-[var(--mpm-red)]"
            />
            <textarea
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
              placeholder={t('mallMp.addr.addrPlaceholder')}
              rows={2}
              className="w-full rounded-lg border bg-background p-3 text-sm outline-none focus:border-[var(--mpm-red)]"
            />
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="mpm-press h-11 flex-1 rounded-full border text-sm text-muted-foreground"
              >
                {t('mallMp.common.cancel')}
              </button>
              <button
                type="button"
                onClick={save}
                className="mpm-press h-11 flex-1 rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-sm font-bold text-white shadow"
              >
                {t('mallMp.addr.save')}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mpm-press flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed text-sm text-muted-foreground"
          >
            <Plus className="h-4 w-4" />
            {t('mallMp.addr.add')}
          </button>
        )}
      </div>
    </>
  )
}
