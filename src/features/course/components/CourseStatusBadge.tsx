'use client';

import { Badge } from '@/components/ui/badge';

interface CourseStatusBadgeProps {
  status: 'draft' | 'published' | 'archived';
}

export function CourseStatusBadge({ status }: CourseStatusBadgeProps) {
  const statusConfig = {
    draft: {
      label: '임시저장',
      variant: 'secondary' as const,
    },
    published: {
      label: '게시됨',
      variant: 'default' as const,
    },
    archived: {
      label: '보관됨',
      variant: 'outline' as const,
    },
  };

  const config = statusConfig[status];

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
