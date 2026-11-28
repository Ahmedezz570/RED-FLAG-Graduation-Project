import { AuthTemplate } from '../components/templates';
import { LoginForm } from '../components/organisms';
import type { AuthPageProps, LoginValues } from '../types/types';

export const LoginPage = ({ onNavigate, onAuthenticated }: AuthPageProps) => {
  const handleSubmit = (values: LoginValues) =>
    onAuthenticated({ name: values.email.split('@')[0], email: values.email });

  return (
    <AuthTemplate title="Welcome back" subtitle="Log in to continue.">
      <LoginForm onSubmit={handleSubmit} onGoToRegister={() => onNavigate('register')} />
    </AuthTemplate>
  );
};
