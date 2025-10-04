'use client';

import { Checkbox } from '@/components/ui/checkbox';

interface TermsCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}

export const TermsCheckbox = ({
  checked,
  onChange,
  error,
}: TermsCheckboxProps) => {
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 cursor-pointer">
        <Checkbox
          checked={checked}
          onCheckedChange={(checked) => onChange(checked === true)}
        />
        <span className="text-sm">
          서비스 이용약관 및 개인정보 처리방침에 동의합니다
        </span>
      </label>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
};
