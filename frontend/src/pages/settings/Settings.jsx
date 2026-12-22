
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from 'components/AppIcon';

const Settings = () => {
    const { user, setupOTP, verifyOTP } = useAuth();
    const [qrCode, setQrCode] = useState(null);
    const [otpToken, setOtpToken] = useState('');
    const [message, setMessage] = useState('');
    const [is2FAEnabled, setIs2FAEnabled] = useState(false); // In real app, check user.otp_enabled

    const handleSetupOTP = async () => {
        try {
            const data = await setupOTP();
            setQrCode(data.qr_code);
            setMessage('Scan this QR code with your authenticator app.');
        } catch (error) {
            setMessage('Failed to generate OTP secret.');
        }
    };

    const handleVerifyOTP = async () => {
        try {
            await verifyOTP(otpToken);
            setIs2FAEnabled(true);
            setMessage('Two-Factor Authentication enabled successfully!');
            setQrCode(null);
            setOtpToken('');
        } catch (error) {
            setMessage('Invalid OTP. Please try again.');
        }
    };

    return (
        <div className="min-h-screen bg-surface p-6">
            <div className="max-w-2xl mx-auto">
                <h1 className="text-2xl font-bold text-text-primary mb-6">Settings</h1>

                <div className="bg-surface border border-border rounded-lg p-6 shadow-sm">
                    <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center">
                        <Icon name="Shield" className="mr-2" size={24} />
                        Security & Authentication
                    </h2>

                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium text-text-primary">Two-Factor Authentication (2FA)</p>
                                <p className="text-sm text-text-secondary">Add an extra layer of security to your account.</p>
                            </div>
                            <button
                                onClick={handleSetupOTP}
                                className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-600 transition-colors"
                                disabled={is2FAEnabled}
                            >
                                {is2FAEnabled ? 'Enabled' : 'Setup 2FA'}
                            </button>
                        </div>

                        {qrCode && (
                            <div className="mt-4 p-4 bg-secondary-50 rounded-lg flex flex-col items-center">
                                <p className="mb-4 text-text-primary">{message}</p>
                                <img src={`data:image/png;base64,${qrCode}`} alt="QR Code" className="mb-4 w-48 h-48" />

                                <div className="flex gap-2 w-full max-w-xs">
                                    <input
                                        type="text"
                                        value={otpToken}
                                        onChange={(e) => setOtpToken(e.target.value)}
                                        placeholder="Enter 6-digit code"
                                        className="flex-1 px-3 py-2 border border-border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
                                    />
                                    <button
                                        onClick={handleVerifyOTP}
                                        className="px-4 py-2 bg-success text-white rounded-md hover:bg-success-600"
                                    >
                                        Verify
                                    </button>
                                </div>
                            </div>
                        )}

                        {message && !qrCode && (
                            <div className={`p-4 rounded-md ${message.includes('success') ? 'bg-success-50 text-success' : 'bg-primary-50 text-primary'}`}>
                                {message}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
