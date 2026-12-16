import { Page, PageHeader } from '../../components/ui'

export function UnderConstructionPage({ title }: { title: string }) {
  return (
    <Page>
      <PageHeader title={title} intro="Cette page est en cours de construction." />
    </Page>
  )
}
