import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { MyGradesResponseSchema } from '../backend/schema';

export const useMyGrades = () => {
  return useQuery({
    queryKey: ['my-grades'],
    queryFn: async () => {
      const response = await apiClient.get('/grades/my');
      return MyGradesResponseSchema.parse(response.data);
    },
    staleTime: 60 * 1000,
  });
};
