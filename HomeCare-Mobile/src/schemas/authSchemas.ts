import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const customerRegisterSchema = z
  .object({
    firstName: z.string().min(2, 'First name is required'),
    lastName: z.string().min(2, 'Last name is required'),
    email: z.string().email('Enter a valid email address'),
    mobileNumber: z.string().min(10, 'Enter a valid mobile number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const providerRegisterSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  email: z.string().email('Enter a valid email address'),
  mobileNumber: z.string().min(10, 'Enter a valid mobile number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  specialization: z.string().min(3, 'Specialization is required'),
  experienceYears: z.number().min(0).max(50),
  serviceArea: z.string().min(2, 'Service area is required'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type CustomerRegisterValues = z.infer<typeof customerRegisterSchema>;
export type ProviderRegisterValues = z.infer<typeof providerRegisterSchema>;
