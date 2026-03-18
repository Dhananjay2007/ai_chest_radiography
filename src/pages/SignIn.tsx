import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { initializeMockHistory } from '../utils/mockHistoryData';

const SignIn = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Validate login with localStorage
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find((u: any) => u.email === email && u.password === password);
    
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify(user));
      
      // Initialize mock history for vishnu@gmail.com on first login
      if (email === 'vishnu@gmail.com') {
        initializeMockHistory(email);
      }
      
      navigate('/dashboard');
    } else {
      alert('Invalid email or password!');
    }
  };

  return (
    <div className="flex flex-col justify-center min-h-screen px-6 py-12 mx-auto bg-white max-w-md">
      <div className="w-full">
        <header className="text-center">
          <h1 className="text-4xl font-bold font-heading text-gray-900">Welcome Back</h1>
          <p className="mt-2 text-base text-gray-600">Sign in to access your dashboard</p>
        </header>

        <main className="mt-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium leading-6 text-gray-900">
                Email or Username
              </label>
              <div className="mt-2">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-lg border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-[var(--accent-color)] sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium leading-6 text-gray-900">
                  Password
                </label>
                <div className="text-sm">
                  <a href="#" className="font-semibold text-[var(--accent-color)] hover:text-yellow-600">
                    Forgot password?
                  </a>
                </div>
              </div>
              <div className="mt-2">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-lg border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-[var(--accent-color)] sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="flex w-full justify-center rounded-lg bg-[var(--accent-color)] px-3 py-3.5 text-sm font-semibold leading-6 text-black shadow-sm hover:bg-yellow-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-color)]"
              >
                Sign In
              </button>
            </div>
          </form>
        </main>
      </div>

      <footer className="mt-12 text-center">
        <p className="text-sm text-gray-600">
          Don't have an account?{' '}
          <a href="/signup" className="font-semibold leading-6 text-[var(--accent-color)] hover:text-yellow-600">
            Sign Up
          </a>
        </p>
      </footer>
    </div>
  );
};

export default SignIn;
