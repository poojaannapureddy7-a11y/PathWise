import React from 'react';
import { AuthShell } from '../components/auth/AuthShell.tsx';
import type { AppRoutePath } from '../utils/router.ts';

interface RegisterPageProps {
  onNavigate: (path: AppRoutePath, options?: { replace?: boolean }) => void;
  redirectTo: AppRoutePath;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigate, redirectTo }) => {
  return <AuthShell mode="register" onNavigate={onNavigate} redirectTo={redirectTo} />;
};
