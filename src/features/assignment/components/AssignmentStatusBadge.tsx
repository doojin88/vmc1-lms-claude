import { Badge } from '@/components/ui/badge';

interface AssignmentStatusBadgeProps {
  status: 'draft' | 'published' | 'closed';
}

export function AssignmentStatusBadge({ status }: AssignmentStatusBadgeProps) {
  const statusConfig = {
    draft: {
      label: '임시저장',
      variant: 'secondary' as const,
    },
    published: {
      label: '게시됨',
      variant: 'default' as const,
    },
    closed: {
      label: '마감됨',
      variant: 'destructive' as const,
    },
  };

  const config = statusConfig[status];

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
