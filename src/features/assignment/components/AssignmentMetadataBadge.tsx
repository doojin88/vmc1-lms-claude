'use client';

interface AssignmentMetadataBadgeProps {
  allowLate: boolean;
  allowResubmit: boolean;
}

export function AssignmentMetadataBadge({
  allowLate,
  allowResubmit,
}: AssignmentMetadataBadgeProps) {
  return (
    <div className="flex gap-1">
      {allowLate && (
        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
          지각 허용
        </span>
      )}
      {allowResubmit && (
        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
          재제출 가능
        </span>
      )}
    </div>
  );
}
