// src/pages/authentication-login-register/components/RegisterForm.jsx
import React, { useState } from 'react';
import Icon from 'components/AppIcon';

const RegisterForm = ({ onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.acceptTerms) {
      newErrors.acceptTerms = 'You must accept the terms and conditions';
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Name Field */}
      <div className="space-y-3">
        <label htmlFor="name" className="block text-xs font-bold text-text-muted uppercase tracking-[0.2em]">
          Full Name
        </label>
        <div className="group relative">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none transition-colors duration-300 group-focus-within:text-primary">
            <Icon name="User" size={20} className="text-text-muted" />
          </div>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`w-full pl-14 pr-6 py-4 border rounded-2xl text-[15px] font-medium focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all duration-500 ${errors.name ? 'border-error bg-error/5' : 'border-border bg-background hover:border-text-muted/30'
              }`}
            placeholder="John Doe"
            disabled={isLoading}
          />
        </div>
        {errors.name && (
          <p className="mt-2 text-xs font-bold text-error flex items-center animate-shake pl-1">
            <Icon name="AlertCircle" size={12} className="mr-2" />
            {errors.name}
          </p>
        )}
      </div>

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

      {/* Confirm Password Field */}
      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-text-primary mb-2">
          Confirm Password
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon name="Lock" size={18} className="text-text-secondary" />
          </div>
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            id="confirmPassword"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className={`w-full pl-10 pr-12 py-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 ${errors.confirmPassword ? 'border-error bg-error-50' : 'border-border bg-secondary-50 hover:bg-surface'
              }`}
            placeholder="Confirm your password"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-secondary hover:text-text-primary transition-colors duration-200"
            disabled={isLoading}
          >
            <Icon name={showConfirmPassword ? 'EyeOff' : 'Eye'} size={18} />
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="mt-1 text-xs text-error flex items-center">
            <Icon name="AlertCircle" size={14} className="mr-1" />
            {errors.confirmPassword}
          </p>
        )}
      </div>

      {/* Terms and Conditions */}
      <div>
        <label className="flex items-start space-x-3">
          <input
            type="checkbox"
            name="acceptTerms"
            checked={formData.acceptTerms}
            onChange={handleChange}
            className={`w-4 h-4 text-primary border-border rounded focus:ring-primary focus:ring-2 mt-0.5 ${errors.acceptTerms ? 'border-error' : ''
              }`}
            disabled={isLoading}
          />
          <span className="text-sm text-text-secondary">
            I agree to the{' '}
            <button type="button" className="text-primary hover:text-primary-700 underline">
              Terms of Service
            </button>
            {' '}and{' '}
            <button type="button" className="text-primary hover:text-primary-700 underline">
              Privacy Policy
            </button>
          </span>
        </label>
        {errors.acceptTerms && (
          <p className="mt-1 text-xs text-error flex items-center">
            <Icon name="AlertCircle" size={14} className="mr-1" />
            {errors.acceptTerms}
          </p>
        )}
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
            <span className="uppercase tracking-[0.2em]">Creating account...</span>
          </>
        ) : (
          <>
            <Icon name="UserPlus" size={20} />
            <span className="uppercase tracking-[0.2em]">Get Started</span>
          </>
        )}
      </button>

      {/* Password Requirements */}
      <div className="mt-4 p-3 bg-secondary-50 rounded-lg border border-secondary-200">
        <p className="text-xs text-text-secondary mb-2 font-medium">Password Requirements:</p>
        <ul className="text-xs text-text-secondary space-y-1">
          <li className="flex items-center space-x-2">
            <Icon
              name={formData.password.length >= 8 ? "CheckCircle" : "Circle"}
              size={12}
              className={formData.password.length >= 8 ? "text-success" : "text-text-secondary"}
            />
            <span>At least 8 characters</span>
          </li>
          <li className="flex items-center space-x-2">
            <Icon
              name={/(?=.*[a-z])/.test(formData.password) ? "CheckCircle" : "Circle"}
              size={12}
              className={/(?=.*[a-z])/.test(formData.password) ? "text-success" : "text-text-secondary"}
            />
            <span>One lowercase letter</span>
          </li>
          <li className="flex items-center space-x-2">
            <Icon
              name={/(?=.*[A-Z])/.test(formData.password) ? "CheckCircle" : "Circle"}
              size={12}
              className={/(?=.*[A-Z])/.test(formData.password) ? "text-success" : "text-text-secondary"}
            />
            <span>One uppercase letter</span>
          </li>
          <li className="flex items-center space-x-2">
            <Icon
              name={/(?=.*\d)/.test(formData.password) ? "CheckCircle" : "Circle"}
              size={12}
              className={/(?=.*\d)/.test(formData.password) ? "text-success" : "text-text-secondary"}
            />
            <span>One number</span>
          </li>
        </ul>
      </div>
    </form>
  );
};

export default RegisterForm;