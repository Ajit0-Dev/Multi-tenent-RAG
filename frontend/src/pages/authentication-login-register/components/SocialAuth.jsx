// src/pages/authentication-login-register/components/SocialAuth.jsx
import React from 'react';
import Icon from 'components/AppIcon';

const SocialAuth = ({ onSocialAuth, isLoading }) => {
  const handleSocialLogin = async (provider) => {
    try {
      await onSocialAuth(provider);
    } catch (error) {
      console.error(`Error signing in with ${provider}:`, error);
    }
  };

  const socialProviders = [
    {
      name: 'google',
      label: 'Continue with Google',
      icon: 'Mail', // Using Mail as placeholder for Google icon
      bgColor: 'bg-white hover:bg-slate-50 border-border',
      textColor: 'text-text-primary'
    },
    {
      name: 'github',
      label: 'Continue with GitHub',
      icon: 'Github',
      bgColor: 'bg-white hover:bg-slate-50 border-border',
      textColor: 'text-text-primary'
    }
  ];

  return (
    <>
      {/* Divider */}
      <div className="relative my-8">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border/50"></div>
        </div>
        <div className="relative flex justify-center text-[10px] font-black uppercase tracking-[0.2em] mb-4">
          <span className="px-5 bg-white text-text-muted">Or continue with</span>
        </div>
      </div>

      {/* Social Login Buttons */}
      <div className="grid grid-cols-2 gap-4">
        {socialProviders.map((provider) => (
          <button
            key={provider.name}
            type="button"
            onClick={() => handleSocialLogin(provider.name)}
            disabled={isLoading}
            className={`flex items-center justify-center px-6 py-4 border rounded-2xl text-[13px] font-bold transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed ${provider.bgColor
              } ${provider.textColor} hover:shadow-soft hover:border-text-muted/30 active:scale-95`}
          >
            <Icon name={provider.icon} size={18} className="mr-3" />
            {provider.name === 'google' ? 'Google' : 'GitHub'}
          </button>
        ))}
      </div>

      {/* Social Auth Disclaimer */}
      <div className="mt-4 p-3 bg-secondary-50 border border-secondary-200 rounded-lg">
        <p className="text-xs text-text-secondary text-center">
          By continuing with social login, you agree to our{' '}
          <button className="text-primary hover:text-primary-700 underline">
            Terms of Service
          </button>
          {' '}and{' '}
          <button className="text-primary hover:text-primary-700 underline">
            Privacy Policy
          </button>
        </p>
      </div>
    </>
  );
};

export default SocialAuth;