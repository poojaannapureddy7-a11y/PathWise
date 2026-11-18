import React from 'react';
import { AuthShell } from '../components/auth/AuthShell.tsx';
import type { AppRoutePath } from '../utils/router.ts';

interface LoginPageProps {
  onNavigate: (path: AppRoutePath, options?: { replace?: boolean }) => void;
  redirectTo: AppRoutePath;
  notice?: string | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, redirectTo, notice }) => {
  return <AuthShell mode="login" onNavigate={onNavigate} redirectTo={redirectTo} notice={notice} />;
};
