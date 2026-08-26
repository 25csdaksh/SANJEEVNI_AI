'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/Card';
import { CheckCircle2 } from 'lucide-react';

const testFormSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  department: z.string().min(1, 'Department selection is required'),
});

type TestFormData = z.infer<typeof testFormSchema>;

export const TestForm: React.FC = () => {
  const [submittedData, setSubmittedData] = useState<TestFormData | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TestFormData>({
    resolver: zodResolver(testFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      department: 'General Medicine',
    },
  });

  const onSubmit = async (data: TestFormData) => {
    // Simulate lightweight submit validation check
    await new Promise((resolve) => setTimeout(resolve, 500));
    setSubmittedData(data);
  };

  return (
    <Card className="max-w-md w-full">
      <CardHeader>
        <CardTitle className="text-base">Form & Validation Verification</CardTitle>
        <CardDescription>
          Verifies React Hook Form + Zod integration setup
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Staff Name"
            placeholder="Dr. Jane Doe"
            error={errors.fullName?.message}
            {...register('fullName')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="staff@hospital.org"
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Department
            </label>
            <select
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              {...register('department')}
            >
              <option value="General Medicine">General Medicine</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="Orthopedics">Orthopedics</option>
            </select>
            {errors.department && (
              <p className="text-xs text-red-600 mt-1 font-medium">{errors.department.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <Button type="submit" isLoading={isSubmitting} size="sm">
              Validate Form
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                reset();
                setSubmittedData(null);
              }}
            >
              Reset
            </Button>
          </div>
        </form>

        {submittedData && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 text-xs flex items-start space-x-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Validation Passed Cleanly!</p>
              <p className="text-slate-600 font-mono mt-1">
                {JSON.stringify(submittedData)}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
