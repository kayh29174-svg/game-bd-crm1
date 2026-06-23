import { CRMProvider } from '@/lib/crm-store'
import { DashboardLayout } from '@/components/layout/dashboard-layout'

export default function DashboardRouteLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <CRMProvider>
      <DashboardLayout>{children}</DashboardLayout>
    </CRMProvider>
  )
}
