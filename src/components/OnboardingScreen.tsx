import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Shield, Globe, Zap } from 'lucide-react';
import vpnShield from '@/assets/vpn-shield.png';

interface OnboardingScreenProps {
  onComplete: () => void;
}

export const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: <Shield className="w-16 h-16 text-primary" />,
      title: "Secure Your Connection",
      description: "Protect your data with military-grade encryption. Your privacy is our priority.",
      image: vpnShield,
    },
    {
      icon: <Globe className="w-16 h-16 text-primary" />,
      title: "Access Global Content",
      description: "Connect to servers in 60+ countries. Browse the internet without restrictions.",
    },
    {
      icon: <Zap className="w-16 h-16 text-primary" />,
      title: "Lightning Fast Speeds",
      description: "Optimized servers ensure you never compromise on speed while staying secure.",
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="vpn-card w-full max-w-md mx-auto">
        <div className="text-center space-y-6">
          <div className="space-y-4">
            <div className="flex justify-center">
              {steps[currentStep].image ? (
                <img 
                  src={steps[currentStep].image} 
                  alt="VPN Shield" 
                  className="w-24 h-24 object-contain"
                />
              ) : (
                steps[currentStep].icon
              )}
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">{steps[currentStep].title}</h2>
              <p className="text-muted-foreground">
                {steps[currentStep].description}
              </p>
            </div>
          </div>

          <div className="flex justify-center gap-2">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full transition-colors ${
                  index === currentStep ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          <div className="space-y-3">
            <Button onClick={handleNext} className="w-full">
              {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
            </Button>
            {currentStep < steps.length - 1 && (
              <Button variant="ghost" onClick={handleSkip} className="w-full">
                Skip
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};