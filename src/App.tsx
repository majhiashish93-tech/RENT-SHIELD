import { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { useNavigation } from './utils/navigation';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProblemSolution } from './components/ProblemSolution';
import { Features } from './components/Features';
import { HowItWorks } from './components/HowItWorks';
import { DashboardPreview } from './components/DashboardPreview';
import { InteractiveCalculator } from './components/InteractiveCalculator';
import { TrustTransparency } from './components/TrustTransparency';
import { CTASection } from './components/CTASection';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { ForgotPasswordModal } from './components/auth/ForgotPasswordModal';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { TenantDashboard } from './components/dashboard/TenantDashboard';
import { LandlordDashboard } from './components/dashboard/LandlordDashboard';
import { AuthRequired } from './components/dashboard/AuthRequired';
import { UnauthorizedRole } from './components/dashboard/UnauthorizedRole';
import { AcceptInvitationView } from './components/dashboard/AcceptInvitationView';
import { DocumentViewerModal } from './components/DocumentViewerModal';
import { LegalModal } from './components/LegalModal';
import { SupabaseConfigBanner } from './components/SupabaseConfigBanner';
import type { UserRole, RentalDocument, RentRecord, FeatureItem } from './types';
import { CheckCircle2 } from 'lucide-react';

function AppContent() {
  // Theme state ('light' | 'dark')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('rentshield_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('rentshield_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('rentshield_theme', 'light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Auth context & routing
  const { user, role, signOut, isRecoveryMode, clearRecoveryMode } = useAuth();
  const { currentRoute, navigate, invitationToken } = useNavigation();

  // Modal states
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('tenant');

  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');

  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<RentalDocument | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<RentRecord | null>(null);

  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalType, setLegalType] = useState<'privacy' | 'terms' | 'security'>('privacy');

  // Success Notification banner/toast
  const [sessionToast, setSessionToast] = useState<string | null>(null);

  const handleOpenLogin = (targetRole: UserRole = 'tenant') => {
    setAuthMode('login');
    setAuthRole(targetRole);
    setAuthModalOpen(true);
  };

  const handleOpenSignup = (targetRole: UserRole = 'tenant') => {
    setAuthMode('signup');
    setAuthRole(targetRole);
    setAuthModalOpen(true);
  };

  const handleOpenForgotPassword = (email: string = '') => {
    setForgotPasswordEmail(email);
    setForgotPasswordOpen(true);
  };

  const handleAuthSuccess = (successRole: UserRole, email: string) => {
    setSessionToast(`Welcome to RentShield! Signed in as ${successRole === 'tenant' ? 'Tenant' : 'Landlord'} (${email})`);
    setTimeout(() => setSessionToast(null), 4500);
    // Route directly to the corresponding role dashboard
    navigate(successRole === 'landlord' ? '/dashboard/landlord' : '/dashboard/tenant');
  };

  const handleGoToDashboard = () => {
    const targetRole = role || (user?.user_metadata?.role as UserRole) || 'tenant';
    navigate(targetRole === 'landlord' ? '/dashboard/landlord' : '/dashboard/tenant');
  };

  const handleViewDocument = (doc: RentalDocument) => {
    setSelectedDocument(doc);
    setSelectedReceipt(null);
    setDocumentModalOpen(true);
  };

  const handleOpenReceipt = (record: RentRecord) => {
    setSelectedReceipt(record);
    setSelectedDocument(null);
    setDocumentModalOpen(true);
  };

  const handleOpenLegal = (type: 'privacy' | 'terms' | 'security') => {
    setLegalType(type);
    setLegalModalOpen(true);
  };

  const handleSelectFeature = (_feature: FeatureItem) => {
    const dashboardElement = document.getElementById('dashboard-preview');
    if (dashboardElement) {
      dashboardElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToDashboard = () => {
    const el = document.getElementById('dashboard-preview');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // ROUTE 1: PASSWORD RECOVERY / RESET
  if (isRecoveryMode || currentRoute === '/reset-password') {
    return (
      <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
        <ResetPasswordPage
          onSuccess={() => {
            clearRecoveryMode();
            handleGoToDashboard();
          }}
          onCancel={() => {
            clearRecoveryMode();
            navigate('/');
          }}
        />
      </div>
    );
  }

  // ROUTE 1.5: INVITATION ACCEPTANCE (/invite or ?invite= or #invite/)
  if (currentRoute === '/invite' || invitationToken) {
    return (
      <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col">
        <SupabaseConfigBanner />
        <Navbar 
          onOpenLogin={handleOpenLogin} 
          onOpenSignup={handleOpenSignup}
          onGoToDashboard={handleGoToDashboard}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <main className="flex-1 pt-20">
          <AcceptInvitationView
            token={invitationToken}
            onOpenLogin={() => handleOpenLogin('tenant')}
            onOpenSignup={() => handleOpenSignup('tenant')}
            onAcceptSuccess={() => {
              navigate('/dashboard/tenant');
            }}
            onGoHome={() => navigate('/')}
          />
        </main>
        <AuthModal
          key={`invite-auth-${authMode}-${authModalOpen}`}
          isOpen={authModalOpen}
          initialMode={authMode}
          initialRole={authRole}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
          onOpenForgotPassword={handleOpenForgotPassword}
        />
        <ForgotPasswordModal
          isOpen={forgotPasswordOpen}
          initialEmail={forgotPasswordEmail}
          onClose={() => setForgotPasswordOpen(false)}
          onBackToLogin={() => {
            setForgotPasswordOpen(false);
            setAuthMode('login');
            setAuthModalOpen(true);
          }}
        />
      </div>
    );
  }

  // ROUTE 2: TENANT DASHBOARD (/dashboard/tenant)
  if (currentRoute === '/dashboard/tenant') {
    // 2a. Guard: Unauthenticated
    if (!user) {
      return (
        <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col">
          <SupabaseConfigBanner />
          <Navbar 
            onOpenLogin={handleOpenLogin} 
            onOpenSignup={handleOpenSignup}
            onGoToDashboard={handleGoToDashboard}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <main className="flex-1 pt-20">
            <AuthRequired
              attemptedRole="tenant"
              onOpenLogin={() => handleOpenLogin('tenant')}
              onOpenSignup={() => handleOpenSignup('tenant')}
              onBackToHome={() => navigate('/')}
            />
          </main>
          <AuthModal
            key={`guard-tenant-${authMode}-${authModalOpen}`}
            isOpen={authModalOpen}
            initialMode={authMode}
            initialRole={authRole}
            onClose={() => setAuthModalOpen(false)}
            onSuccess={handleAuthSuccess}
            onOpenForgotPassword={handleOpenForgotPassword}
          />
          <ForgotPasswordModal
            isOpen={forgotPasswordOpen}
            initialEmail={forgotPasswordEmail}
            onClose={() => setForgotPasswordOpen(false)}
            onBackToLogin={() => {
              setForgotPasswordOpen(false);
              setAuthMode('login');
              setAuthModalOpen(true);
            }}
          />
        </div>
      );
    }

    // 2b. Guard: Authenticated as Landlord attempting to access Tenant view
    const currentRole = role || (user.user_metadata?.role as UserRole) || 'tenant';
    if (currentRole === 'landlord') {
      return (
        <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col">
          <SupabaseConfigBanner />
          <Navbar 
            onOpenLogin={handleOpenLogin} 
            onOpenSignup={handleOpenSignup}
            onGoToDashboard={handleGoToDashboard}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <main className="flex-1 pt-20">
            <UnauthorizedRole
              currentRole="landlord"
              attemptedRole="tenant"
              onGoToCorrectDashboard={() => navigate('/dashboard/landlord')}
              onSignOut={() => signOut()}
              onBackToHome={() => navigate('/')}
            />
          </main>
        </div>
      );
    }

    // 2c. Authorized Tenant Dashboard View
    return (
      <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
        <SupabaseConfigBanner />
        <TenantDashboard
          onBackToHome={() => navigate('/')}
          theme={theme}
          onToggleTheme={toggleTheme}
          onViewDocument={handleViewDocument}
          onOpenReceipt={handleOpenReceipt}
        />
        <DocumentViewerModal
          isOpen={documentModalOpen}
          onClose={() => setDocumentModalOpen(false)}
          documentData={selectedDocument}
          receiptData={selectedReceipt}
        />
      </div>
    );
  }

  // ROUTE 3: LANDLORD DASHBOARD (/dashboard/landlord)
  if (currentRoute === '/dashboard/landlord') {
    // 3a. Guard: Unauthenticated
    if (!user) {
      return (
        <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col">
          <SupabaseConfigBanner />
          <Navbar 
            onOpenLogin={handleOpenLogin} 
            onOpenSignup={handleOpenSignup}
            onGoToDashboard={handleGoToDashboard}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <main className="flex-1 pt-20">
            <AuthRequired
              attemptedRole="landlord"
              onOpenLogin={() => handleOpenLogin('landlord')}
              onOpenSignup={() => handleOpenSignup('landlord')}
              onBackToHome={() => navigate('/')}
            />
          </main>
          <AuthModal
            key={`guard-landlord-${authMode}-${authModalOpen}`}
            isOpen={authModalOpen}
            initialMode={authMode}
            initialRole={authRole}
            onClose={() => setAuthModalOpen(false)}
            onSuccess={handleAuthSuccess}
            onOpenForgotPassword={handleOpenForgotPassword}
          />
          <ForgotPasswordModal
            isOpen={forgotPasswordOpen}
            initialEmail={forgotPasswordEmail}
            onClose={() => setForgotPasswordOpen(false)}
            onBackToLogin={() => {
              setForgotPasswordOpen(false);
              setAuthMode('login');
              setAuthModalOpen(true);
            }}
          />
        </div>
      );
    }

    // 3b. Guard: Authenticated as Tenant attempting to access Landlord view
    const currentRole = role || (user.user_metadata?.role as UserRole) || 'tenant';
    if (currentRole === 'tenant') {
      return (
        <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col">
          <SupabaseConfigBanner />
          <Navbar 
            onOpenLogin={handleOpenLogin} 
            onOpenSignup={handleOpenSignup}
            onGoToDashboard={handleGoToDashboard}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <main className="flex-1 pt-20">
            <UnauthorizedRole
              currentRole="tenant"
              attemptedRole="landlord"
              onGoToCorrectDashboard={() => navigate('/dashboard/tenant')}
              onSignOut={() => signOut()}
              onBackToHome={() => navigate('/')}
            />
          </main>
        </div>
      );
    }

    // 3c. Authorized Landlord Dashboard View
    return (
      <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
        <SupabaseConfigBanner />
        <LandlordDashboard
          onBackToHome={() => navigate('/')}
          theme={theme}
          onToggleTheme={toggleTheme}
          onViewDocument={handleViewDocument}
          onOpenReceipt={handleOpenReceipt}
        />
        <DocumentViewerModal
          isOpen={documentModalOpen}
          onClose={() => setDocumentModalOpen(false)}
          documentData={selectedDocument}
          receiptData={selectedReceipt}
        />
      </div>
    );
  }

  // ROUTE 4: MAIN LANDING PAGE (Root /)
  return (
    <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans selection:bg-teal-500 selection:text-white transition-colors duration-200">
      
      {/* Supabase Missing Configuration Notice Banner */}
      <SupabaseConfigBanner />

      {/* Global Session Toast */}
      {sessionToast && (
        <div className="fixed top-20 right-4 z-50 bg-navy-950 text-white px-4 py-3 rounded-xl shadow-elevated border border-teal-500/40 flex items-center gap-2.5 text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{sessionToast}</span>
        </div>
      )}

      {/* 1. Header & Navigation */}
      <Navbar 
        onOpenLogin={handleOpenLogin} 
        onOpenSignup={handleOpenSignup}
        onGoToDashboard={handleGoToDashboard}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Main Content Sections */}
      <main className="flex-1">
        
        {/* 2. Hero Section */}
        <Hero
          onGetStarted={() => user ? handleGoToDashboard() : handleOpenSignup('tenant')}
          onExploreFeatures={scrollToFeatures}
          onOpenDashboard={scrollToDashboard}
        />

        {/* 3. Problem and Solution Section */}
        <ProblemSolution />

        {/* 4. Core Features Section */}
        <Features 
          onSelectFeature={handleSelectFeature}
        />

        {/* 5. How It Works Section */}
        <HowItWorks />

        {/* 6. Realistic Interactive Dashboard Preview */}
        <DashboardPreview 
          onViewDocument={handleViewDocument}
          onOpenReceipt={handleOpenReceipt}
        />

        {/* Bonus: Interactive Utility & Rent Split Calculator */}
        <InteractiveCalculator />

        {/* 7. Trust & Transparency Section */}
        <TrustTransparency />

        {/* 8. Call to Action Section */}
        <CTASection 
          onOpenSignup={() => user ? handleGoToDashboard() : handleOpenSignup('tenant')}
        />

      </main>

      {/* 9. Professional Footer */}
      <Footer 
        onOpenLegal={handleOpenLegal}
        onOpenLogin={() => handleOpenLogin('tenant')}
        onOpenSignup={() => handleOpenSignup('tenant')}
      />

      {/* Interactive Authentication Modals */}
      <AuthModal
        key={`${authMode}-${authRole}-${authModalOpen}`}
        isOpen={authModalOpen}
        initialMode={authMode}
        initialRole={authRole}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        onOpenForgotPassword={handleOpenForgotPassword}
      />

      <ForgotPasswordModal
        isOpen={forgotPasswordOpen}
        initialEmail={forgotPasswordEmail}
        onClose={() => setForgotPasswordOpen(false)}
        onBackToLogin={() => {
          setForgotPasswordOpen(false);
          setAuthMode('login');
          setAuthModalOpen(true);
        }}
      />

      <DocumentViewerModal
        isOpen={documentModalOpen}
        onClose={() => setDocumentModalOpen(false)}
        documentData={selectedDocument}
        receiptData={selectedReceipt}
      />

      <LegalModal
        isOpen={legalModalOpen}
        type={legalType}
        onClose={() => setLegalModalOpen(false)}
      />

    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
