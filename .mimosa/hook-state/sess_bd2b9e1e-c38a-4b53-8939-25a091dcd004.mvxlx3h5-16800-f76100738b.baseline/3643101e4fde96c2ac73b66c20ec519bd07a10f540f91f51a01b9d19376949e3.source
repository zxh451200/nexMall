import { useState } from 'react'
import { CalendarPlus, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/framework/auth/Can'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Button } from '@/framework/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/framework/ui/tabs'
import type { CommissionRule } from './api'
import { CommissionRuleFormDialog } from './CommissionRuleFormDialog'
import { CommissionRulesPanel } from './CommissionRulesPanel'
import { GenerateSettlementDialog } from './GenerateSettlementDialog'
import { PayoutsPanel } from './PayoutsPanel'
import { SettlementsPanel } from './SettlementsPanel'

type TabKey = 'settlements' | 'payouts' | 'rules'

export default function SettlementPage() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<TabKey>('settlements')
  const [generateOpen, setGenerateOpen] = useState(false)
  const [ruleFormOpen, setRuleFormOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<CommissionRule | null>(null)

  const openRuleForm = (rule: CommissionRule | null) => {
    setEditingRule(rule)
    setRuleFormOpen(true)
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('settlement.menu')}
        description={t('settlement.description')}
        actions={
          <Can perm="settlement:edit">
            {tab === 'settlements' ? (
              <Button className="h-11 md:h-9" onClick={() => setGenerateOpen(true)}>
                <CalendarPlus aria-hidden="true" />
                {t('settlement.action.generate')}
              </Button>
            ) : tab === 'rules' ? (
              <Button className="h-11 md:h-9" onClick={() => openRuleForm(null)}>
                <Plus aria-hidden="true" />
                {t('settlement.action.addRule')}
              </Button>
            ) : null}
          </Can>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(value) =>
          setTab(value === 'rules' ? 'rules' : value === 'payouts' ? 'payouts' : 'settlements')
        }
        className="flex flex-col gap-2"
      >
        <TabsList>
          <TabsTrigger value="settlements">{t('settlement.tab.settlements')}</TabsTrigger>
          <TabsTrigger value="payouts">{t('settlement.tab.payouts')}</TabsTrigger>
          <TabsTrigger value="rules">{t('settlement.tab.rules')}</TabsTrigger>
        </TabsList>
        <TabsContent value="settlements">
          <SettlementsPanel />
        </TabsContent>
        <TabsContent value="payouts">
          <PayoutsPanel />
        </TabsContent>
        <TabsContent value="rules">
          <CommissionRulesPanel onEdit={(rule) => openRuleForm(rule)} />
        </TabsContent>
      </Tabs>

      <GenerateSettlementDialog open={generateOpen} onOpenChange={setGenerateOpen} />

      <CommissionRuleFormDialog
        open={ruleFormOpen}
        onOpenChange={(open) => {
          setRuleFormOpen(open)
          if (!open) setEditingRule(null)
        }}
        editing={editingRule}
      />
    </PageContainer>
  )
}
