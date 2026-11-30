import { AuthTemplate } from '../components/templates';
import { LoginForm } from '../components/organisms';
import { getErrorMessage, getMe, login, toProfileUser } from '../services/api';
import type { AuthPageProps, LoginValues } from '../types/types';

export const LoginPage = ({ onNavigate, onAuthenticated }: AuthPageProps) => {
  const handleSubmit = async (values: LoginValues): Promise<string | null> => {
    try {
      const token = await login(values.email, values.password);
      const me = await getMe(token);
      onAuthenticated(toProfileUser(me), token);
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
