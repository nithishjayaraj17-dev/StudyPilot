import { setBaseUrl } from "@workspace/api-client-react";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FilterProvider, type Exam, type ClassLevel } from "@/lib/filter-context";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { Layout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import StudyPlan from "@/pages/study";
import ImportantChapters from "@/pages/important";
import Settings from "@/pages/settings";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Onboarding from "@/pages/onboarding";
import NotFound from "@/pages/not-found";
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  "";

if (API_BASE_URL) {
  setBaseUrl(API_BASE_URL);
}
const queryClient = new QueryClient();

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
  </div>
);

function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  const { session, loading } = useAuth();
  if (loading) return <Spinner />;
  if (session) return <Redirect to="/" />;
  return <Component />;
}

function AppRoutes() {
  const { session, profile, loading, profileLoading } = useAuth();

  if (loading || (session && profileLoading)) return <Spinner />;
  if (!session) return <Redirect to="/login" />;
  if (!profile) return <Redirect to="/onboarding" />;

  return (
    <FilterProvider
      initialExam={profile.exam as Exam}
      initialClass={profile.class as ClassLevel}
    >
      <Layout>
        <Switch>
          <Route path="/"          component={Dashboard}         />
          <Route path="/study"     component={StudyPlan}         />
          <Route path="/important" component={ImportantChapters} />
          <Route path="/settings"  component={Settings}          />
          <Route                   component={NotFound}          />
        </Switch>
      </Layout>
    </FilterProvider>
  );
}

function OnboardingRoute() {
  const { session, profile, loading, profileLoading } = useAuth();
  if (loading || (session && profileLoading)) return <Spinner />;
  if (!session) return <Redirect to="/login" />;
  if (profile) return <Redirect to="/" />;
  return <Onboarding />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login"      component={() => <PublicRoute component={Login}    />} />
      <Route path="/signup"     component={() => <PublicRoute component={Signup}   />} />
      <Route path="/onboarding" component={OnboardingRoute} />
      <Route                    component={AppRoutes}        />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
