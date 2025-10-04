'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { SignupRequestSchema } from '../backend/schema';
import type { SignupRequest } from '../backend/schema';
import { useSignup } from '../hooks/useSignup';
import { RoleSelector } from './role-selector';
import { TermsCheckbox } from './terms-checkbox';

export const SignupForm = () => {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SignupRequest>({
    resolver: zodResolver(SignupRequestSchema),
    defaultValues: {
      email: '',
      password: '',
      name: '',
      phone: '',
      termsAgreed: false,
    },
  });

  const signup = useSignup();

  const onSubmit = (data: SignupRequest) => {
    signup.mutate(data, {
      onError: (error) => {
        toast({
          title: '회원가입 실패',
          description: error.message,
          variant: 'destructive',
        });
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">이메일</Label>
        <Input
          id="email"
          type="email"
          placeholder="example@email.com"
          {...register('email')}
        />
        {errors.email && (
          <p className="text-sm text-red-500">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          placeholder="최소 8자, 영문 및 숫자 포함"
          {...register('password')}
        />
        {errors.password && (
          <p className="text-sm text-red-500">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">이름</Label>
        <Input id="name" type="text" placeholder="홍길동" {...register('name')} />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">휴대폰번호</Label>
        <Input
          id="phone"
          type="text"
          placeholder="010-1234-5678"
          {...register('phone')}
        />
        {errors.phone && (
          <p className="text-sm text-red-500">{errors.phone.message}</p>
        )}
      </div>

      <RoleSelector
        value={watch('role') || null}
        onChange={(role) => setValue('role', role)}
        error={errors.role?.message}
      />

      <TermsCheckbox
        checked={watch('termsAgreed') || false}
        onChange={(checked) => setValue('termsAgreed', checked)}
        error={errors.termsAgreed?.message}
      />

      <Button type="submit" className="w-full" disabled={signup.isPending}>
        {signup.isPending ? '가입 중...' : '가입하기'}
      </Button>
    </form>
  );
};
