'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { buildQueryParams } from '@/lib/utils/query-params';
import { CourseListResponseSchema } from '../backend/schema';
import type { CourseFilters } from '../types';

export const useCourses = (filters: CourseFilters) => {
  const queryString = buildQueryParams(filters as Record<string, string | string[] | number | boolean | undefined | null>);

  return useQuery({
    queryKey: ['courses', filters],
    queryFn: async () => {
      const { data } = await apiClient.get(`/api/courses${queryString}`);
      return CourseListResponseSchema.parse(data);
    },
    staleTime: 5 * 60 * 1000,
  });
};
