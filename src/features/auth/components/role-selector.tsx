'use client';

import { Label } from '@/components/ui/label';
import type { UserRole } from '../types';

interface RoleSelectorProps {
  value: UserRole | null;
  onChange: (role: UserRole) => void;
  error?: string;
}

export const RoleSelector = ({ value, onChange, error }: RoleSelectorProps) => {
  return (
    <div className="space-y-2">
      <Label>역할 선택</Label>
      <div className="flex gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="role"
            value="learner"
            checked={value === 'learner'}
            onChange={() => onChange('learner')}
            className="w-4 h-4"
          />
          <span>학습자</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="role"
            value="instructor"
            checked={value === 'instructor'}
            onChange={() => onChange('instructor')}
            className="w-4 h-4"
          />
          <span>강사</span>
        </label>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
};
