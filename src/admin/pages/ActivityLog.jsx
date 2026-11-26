import DataTable from '../components/DataTable';
import { Badge, PageHeader } from '../components/ui';
import { dateTime, titleCase } from '../lib/format';

export default function ActivityLog() {
  return (
    <>
      <PageHeader title="Activity log" description="Who changed what, and when." />
      <DataTable
        endpoint="/activity"
        itemName="entry"
        canDelete={false}
        searchPlaceholder="User, item, action…"
        filters={[
          { key: 'action', label: 'Action', options: ['created', 'updated', 'deleted', 'login'].map((a) => [a, titleCase(a)]) },
          { key: 'entity', label: 'Area', options: ['product', 'news', 'page', 'order', 'enquiry', 'discount', 'media', 'settings', 'user'].map((a) => [a, titleCase(a)]) },
        ]}
        columns={[
          { key: 'createdAt', label: 'When', sortable: true, render: (a) => dateTime(a.createdAt) },
          { key: 'user', label: 'User', sortable: true },
          { key: 'action', label: 'Action', render: (a) => <Badge status={a.action === 'deleted' ? 'failed' : a.action === 'created' ? 'paid' : 'read'}>{a.action}</Badge> },
          { key: 'entity', label: 'Area', sortable: true, render: (a) => titleCase(a.entity) },
          { key: 'label', label: 'Item' },
        ]}
      />
    </>
  );
}
