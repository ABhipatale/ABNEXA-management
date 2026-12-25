import { Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { freqLabel, money } from '../lib/format'
import { t as tr, tn } from '../lib/i18n'
import { Badge, Button, Card, Empty, ErrorBox, Menu, PageHeader, Row, RowList, Spinner } from '../components/ui'

export default function Services() {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch('/services')
  const add = <Button onClick={() => open('service')}>Add service</Button>
  return (
    <>
      <PageHeader title="Price list" subtitle="What you sell and its usual price. You can change the price for each client." actions={add} />
      <Card className="overflow-hidden">
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? <Empty icon={Package} title="No services yet" action={add} /> : (
          <RowList>
            {data.map((s) => (
              <Row key={s.id} onClick={() => open('service', { service: s })} hint="Edit service" title={s.name}
                detail={s.description || undefined}
                badges={<>{s.category && <Badge>{tr(s.category)}</Badge>}{!s.is_active && <Badge tone="amber">{tr('Not offered now')}</Badge>}</>}
                amount={money(s.default_amount)} amountNote={`${freqLabel(s.default_frequency)}, ${tn(s.active_count, '{n} client', '{n} clients')}`}
                actions={<Menu items={[
                  s.is_active && { label: 'Give to a client', icon: Plus, onClick: () => open('newWork', { defaults: { service_id: s.id, title: s.name, amount: s.default_amount, billing_frequency: s.default_frequency } }) },
                  { label: 'Edit service', icon: Pencil, onClick: () => open('service', { service: s }) },
                  { label: 'Delete service', icon: Trash2, danger: true, onClick: () => open('deleteService', { service: s }) },
                ]} />} />
            ))}
          </RowList>
        )}
      </Card>
    </>
  )
}
