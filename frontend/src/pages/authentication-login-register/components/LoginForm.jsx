// src/pages/authentication-login-register/components/LoginForm.jsx
import React, { useState } from 'react';
import Icon from 'components/AppIcon';

const LoginForm = ({ onSubmit, onForgotPassword, isLoading, mockCredentials }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await onSubmit(formData);
    } catch (error) {
      setErrors({ submit: error.message });
    }
  };

  const fillDemoCredentials = (type) => {
    const credentials = mockCredentials[type];
    setFormData(prev => ({
      ...prev,
      email: credentials.email,
      password: credentials.password
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Email Field */}
      <div className="space-y-3">
        <label htmlFor="email" className="block text-xs font-bold text-text-muted uppercase tracking-[0.2em]">
          Email Address
        </label>
        <div className="group relative">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors duration-300 group-focus-within:text-primary">
            <Icon name="Mail" size={20} className="text-text-muted" />
          </div>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={`w-full pl-14 pr-6 py-4 border rounded-2xl text-[15px] font-medium focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all duration-500 ${errors.email ? 'border-error bg-error/5' : 'border-border bg-background hover:border-text-muted/30'
              }`}
            placeholder="name@company.com"
            disabled={isLoading}
          />
        </div>
        {errors.email && (
          <p className="mt-2 text-xs font-bold text-error flex items-center animate-shake pl-1">
            <Icon name="AlertCircle" size={12} className="mr-2" />
            {errors.email}
          </p>
        )}
      </div>

      {/* Password Field */}
      <div className="space-y-3">
        <label htmlFor="password" className="block text-xs font-bold text-text-muted uppercase tracking-[0.2em]">
          Password
        </label>
        <div className="group relative">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors duration-300 group-focus-within:text-primary">
            <Icon name="Lock" size={20} className="text-text-muted" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className={`w-full pl-14 pr-16 py-4 border rounded-2xl text-[15px] font-medium focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all duration-500 ${errors.password ? 'border-error bg-error/5' : 'border-border bg-background hover:border-text-muted/30'
              }`}
            placeholder="••••••••"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-5 flex items-center text-text-muted hover:text-primary transition-colors duration-300"
            disabled={isLoading}
          >
            <Icon name={showPassword ? 'EyeOff' : 'Eye'} size={20} />
          </button>
        </div>
        {errors.password && (
          <p className="mt-2 text-xs font-bold text-error flex items-center animate-shake pl-1">
            <Icon name="AlertCircle" size={12} className="mr-2" />
            {errors.password}
          </p>
        )}
      </div>

      {/* Remember Me & Forgot Password */}
      <div className="flex items-center justify-between px-1">
        <label className="flex items-center group cursor-pointer">
          <input
            type="checkbox"
            name="rememberMe"
            checked={formData.rememberMe}
            onChange={handleChange}
            className="w-5 h-5 text-primary border-border rounded-lg focus:ring-primary focus:ring-offset-0 transition-all duration-300 cursor-pointer"
            disabled={isLoading}
          />
          <span className="ml-3 text-sm font-bold text-text-secondary group-hover:text-text-primary transition-colors">Keep me signed in</span>
        </label>

        <button
          type="button"
          onClick={onForgotPassword}
          className="text-sm font-bold text-primary hover:text-primary-700 transition-colors uppercase tracking-widest"
          disabled={isLoading}
        >
          Forgot?
        </button>
      </div>

      {/* Submit Error */}
      {errors.submit && (
        <div className="p-3 bg-error-50 border border-error-200 rounded-lg">
          <p className="text-sm text-error flex items-center">
            <Icon name="AlertTriangle" size={16} className="mr-2" />
            {errors.submit}
          </p>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-slate-900 text-white py-5 px-6 rounded-[1.25rem] text-[15px] font-black hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 shadow-premium active:scale-[0.98]"
      >
        {isLoading ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            <span className="uppercase tracking-[0.2em]">Verifying...</span>
          </>
        ) : (
          <>
            <Icon name="ArrowRight" size={20} className="transition-transform group-hover:translate-x-1" />
            <span className="uppercase tracking-[0.2em]">Sign In</span>
          </>
        )}
      </button>

      {/* Quick Fill Buttons */}
      {mockCredentials && (
        <div className="pt-4 border-t border-border">
          <p className="text-xs text-text-secondary mb-3 text-center">Quick fill demo credentials:</p>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(mockCredentials).map(([type, creds]) => (
              <button
                key={type}
                type="button"
                onClick={() => fillDemoCredentials(type)}
                className="px-3 py-2 text-xs bg-secondary-50 text-text-secondary hover:bg-secondary-100 hover:text-text-primary rounded-md transition-all duration-200 capitalize"
                disabled={isLoading}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
};

export default LoginForm;