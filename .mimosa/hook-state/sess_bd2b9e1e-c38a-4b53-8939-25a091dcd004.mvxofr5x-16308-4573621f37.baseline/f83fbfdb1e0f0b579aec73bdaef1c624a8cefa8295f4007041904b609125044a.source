import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Can } from '@/framework/auth/Can'
import { Button } from '@/framework/ui/button'
import { useShipmentTracking, useTrackShipment } from './api'

/** 发货单轨迹：读取已落库节点，按需从承运商同步。 */
export function ShipmentTracking({ shipmentId }: { shipmentId: string }) {
  const { t, i18n } = useTranslation()
  const { data = [], isLoading } = useShipmentTracking(shipmentId)
  const sync = useTrackShipment()

  const run = async () => {
    try {
      await sync.mutateAsync(shipmentId)
      toast.success(t('fulfillment.shipment.trackSynced'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('fulfillment.shipment.trackFailed'))
    }
  }

  return (
    <div className="mt-2 rounded-md bg-muted/40 p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-foreground">{t('fulfillment.shipment.trackTitle')}</p>
        <Can perm="fulfillment:edit">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9"
            disabled={sync.isPending}
            onClick={() => void run()}
          >
            {sync.isPending ? t('fulfillment.shipment.trackSyncing') : t('fulfillment.shipment.trackSync')}
          </Button>
        </Can>
      </div>
      {isLoading ? (
        <p className="mt-1 text-xs text-muted-foreground">{t('common.loading')}</p>
      ) : data.length === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">{t('fulfillment.shipment.trackEmpty')}</p>
      ) : (
        <ol className="mt-2 flex flex-col gap-2">
          {data.slice(0, 6).map((event) => (
            <li key={event.id} className="flex flex-col gap-0.5 border-s-2 border-primary/40 ps-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="font-medium text-foreground">{event.description || event.status}</span>
                <span className="text-muted-foreground">{new Date(event.occurredAt).toLocaleString(i18n.language)}</span>
              </div>
              {event.location ? <span className="text-xs text-muted-foreground">{event.location}</span> : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
