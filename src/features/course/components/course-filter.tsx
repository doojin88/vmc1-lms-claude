'use client';

import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import type { CourseFilters } from '../types';
import { COURSE_CATEGORIES, COURSE_DIFFICULTIES, COURSE_SORT_OPTIONS } from '../constants';

interface CourseFilterProps {
  filters: CourseFilters;
  onChange: (filters: CourseFilters) => void;
}

export const CourseFilter = ({ filters, onChange }: CourseFilterProps) => {
  return (
    <div className="flex flex-col gap-4 p-4 bg-gray-50 rounded-lg">
      <div>
        <Label htmlFor="search">검색</Label>
        <Input
          id="search"
          type="search"
          placeholder="코스 검색..."
          value={filters.q ?? ''}
          onChange={(e) => onChange({ ...filters, q: e.target.value || undefined })}
        />
      </div>

      <div>
        <Label htmlFor="sortBy">정렬</Label>
        <Select
          value={filters.sortBy ?? 'latest'}
          onValueChange={(value) =>
            onChange({ ...filters, sortBy: value as 'latest' | 'popular' })
          }
        >
          <SelectTrigger id="sortBy">
            <SelectValue placeholder="정렬 선택" />
          </SelectTrigger>
          <SelectContent>
            {COURSE_SORT_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="text-sm text-gray-600">
        <p>카테고리와 난이도 필터는 간단한 구현을 위해 생략되었습니다.</p>
        <p>필요시 Select multiple 또는 Checkbox 그룹으로 구현하세요.</p>
      </div>
    </div>
  );
};
