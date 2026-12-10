import { AuthTemplate } from '../components/templates';
import { LoginForm } from '../components/organisms';
import { getErrorMessage, signIn } from '../services/api';
import type { AuthPageProps, LoginValues } from '../types/types';

export const LoginPage = ({ onNavigate, onAuthenticated }: AuthPageProps) => {
  const handleSubmit = async (values: LoginValues): Promise<string | null> => {
    try {
      const { user, session } = await signIn(values.email, values.password);
      onAuthenticated(user, session);
      return null;
    } catch (error) {
      return getErrorMessage(error);
    }
  };

  return (
    <AuthTemplate title="Welcome back" subtitle="Log in to continue.">
      <LoginForm onSubmit={handleSubmit} onGoToRegister={() => onNavigate('register')} />
    </AuthTemplate>
  );
};
