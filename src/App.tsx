import { useState, useEffect } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import clsx from 'clsx';
import { FaEnvelope, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa6';
import { MdDarkMode, MdLightMode } from 'react-icons/md';
import Input from './components/Input';
import IconButton from './components/IconButton';
import Sidebar from './components/Sidebar';
import Snackbar from './components/Snackbar';
import AnalyticsTables from './components/AnalyticsTables';
import SupportView from './components/SupportView';
import UsersView from './components/UsersView';
import DeedsView from './components/DeedsView';
import ScalesView from './components/ScalesView';
import RecordsView from './components/RecordsView';
import RecommendationsView from './components/RecommendationsView';
import api from './api/client';
import { fetchAnalyticsSummary } from './api/analytics';
import type { NavTab } from './components/Sidebar';
import type { AnalyticsSummaryResponse } from './api/analytics';
import logoNormal from './assets/logo.png';
import logoNormalDark from './assets/logo-dark.png';
import styles from './App.module.css';

const ALLOWED_EMAIL: string = import.meta.env.VITE_ADMIN_EMAIL ?? '';
const ALLOWED_PASSWORD: string = import.meta.env.VITE_ADMIN_PASSWORD ?? '';
const AUTH_TOKEN_KEY = 'backoffice_access_token';

const DEVICE_COLORS: Record<string, string> = {
  desktop: '#505050',
  mobile: '#888888',
  tablet: '#b5b5b5',
};

function DonutChart({
  distribution,
  totalVisitors,
}: {
  distribution: { device_type: string; count: number }[];
  totalVisitors: number;
}) {
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  const total = distribution.reduce((sum, d) => sum + d.count, 0) || totalVisitors || 0;

  if (distribution.length === 0 || total === 0) {
    return <div className={styles.empty__chart}>Nothing to show yet</div>;
  }

  return (
    <div className={styles.donut__container}>
      <div className={styles.donut__svg__wrapper}>
        <svg viewBox="0 0 180 180" className={styles.donut__svg}>
          {distribution.map((item) => {
            const percentage = Math.round((item.count / total) * 100);
            const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -accumulatedOffset;
            accumulatedOffset += (percentage / 100) * circumference;
            const color = DEVICE_COLORS[item.device_type] || '#707070';

            return (
              <circle
                key={item.device_type}
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
              />
            );
          })}
        </svg>
        <div className={styles.donut__center}>
          <span className={styles.donut__center__num}>{totalVisitors}</span>
          <span className={styles.donut__center__label}>Total</span>
        </div>
      </div>

      <div className={styles.donut__legend}>
        {distribution.map((item) => {
          const percentage = Math.round((item.count / total) * 100);
          const color = DEVICE_COLORS[item.device_type] || '#707070';
          return (
            <div key={item.device_type} className={styles.donut__legend__item}>
              <div className={styles.donut__legend__left}>
                <span
                  className={styles.donut__color__dot}
                  style={{ backgroundColor: color }}
                />
                <span>{item.device_type}</span>
              </div>
              <span className={styles.donut__legend__value}>
                {item.count} · {percentage}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TimezonesProgressChart({
  timezones,
}: {
  timezones: { timezone: string; count: number }[];
}) {
  if (timezones.length === 0) {
    return <div className={styles.empty__chart}>Nothing to show yet</div>;
  }

  const maxCount = Math.max(...timezones.map((t) => t.count), 1);

  return (
    <div className={styles.progress__list}>
      {timezones.map((item) => {
        const percent = Math.round((item.count / maxCount) * 100);
        return (
          <div key={item.timezone} className={styles.progress__item}>
            <div className={styles.progress__item__header}>
              <span className={styles.progress__item__name}>{item.timezone}</span>
              <span className={styles.progress__item__count}>{item.count}</span>
            </div>
            <div className={styles.progress__track}>
              <div
                className={styles.progress__fill}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [currentTab, setCurrentTab] = useState<NavTab>('visitors');

  // Live Summary API Data
  const [summaryData, setSummaryData] = useState<AnalyticsSummaryResponse | null>(null);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedMode = localStorage.getItem('mode');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = savedMode ? savedMode === 'dark' : prefersDark;

    if (isDark) {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    } else {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    }

    if (localStorage.getItem(AUTH_TOKEN_KEY)) {
      setIsLoggedIn(true);
    }
  }, []);

  // Return to the login screen when the API rejects the token (401)
  useEffect(() => {
    const onUnauthorized = () => {
      setIsLoggedIn(false);
      setSummaryData(null);
      setToastMessage('Session expired. Please log in again.');
    };
    window.addEventListener('auth_unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth_unauthorized', onUnauthorized);
  }, []);

  // Fetch summary analytics when logged in
  useEffect(() => {
    if (!isLoggedIn) return;

    fetchAnalyticsSummary()
      .then((data) => {
        setSummaryData(data);
      })
      .catch((err) => {
        console.error('Failed to fetch analytics summary:', err);
        setToastMessage('Could not load visitor summary.');
      });
  }, [isLoggedIn]);

  const toggleTheme = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mode', 'light');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mode', 'dark');
      setDarkMode(true);
    }
  };

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let emailError = '';
  if (emailTouched) {
    if (!email.trim()) {
      emailError = 'Email is required';
    } else if (!emailRegex.test(email.trim())) {
      emailError = 'Invalid email';
    }
  }

  let passwordError = '';
  if (passwordTouched && !password) {
    passwordError = 'Password is required';
  }

  const isFormValid =
    email.trim() !== '' &&
    emailRegex.test(email.trim()) &&
    password.length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);

    if (!isFormValid) {
      return;
    }

    if (
      email.trim().toLowerCase() !== ALLOWED_EMAIL.toLowerCase() ||
      password !== ALLOWED_PASSWORD
    ) {
      setToastMessage('Invalid email or password');
      return;
    }

    setIsSubmitting(true);

    try {
      // Call live auth login to get a fresh access token
      const res = await api.post('/auth/login', {
        email: email.trim(),
        password: password,
        anonymous_id: 'admin_backoffice',
      });

      if (res.data?.access_token) {
        localStorage.setItem(AUTH_TOKEN_KEY, res.data.access_token);
        setToastMessage(null);
        setIsLoggedIn(true);
      } else {
        setToastMessage('Login failed: no access token returned');
      }
    } catch (err) {
      console.error('Login failed:', err);
      setToastMessage('Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setPassword('');
    setEmailTouched(false);
    setPasswordTouched(false);
    setToastMessage(null);
  };

  const getTabTitle = (tab: NavTab) => {
    return tab.charAt(0).toUpperCase() + tab.slice(1);
  };

  // Everything here comes from the API; until it loads (or if it fails) we show 0 / empty charts
  const summary = summaryData?.summary;
  const deviceDistribution = summaryData?.device_distribution ?? [];
  const timezones = summaryData?.timezones ?? [];

  const formatMetric = (n: number | undefined) => (n ?? 0).toLocaleString();
  const visitorCards = [
    { title: 'Visitors', value: formatMetric(summary?.visitors) },
    { title: 'Visits', value: formatMetric(summary?.visits) },
    { title: 'Navigations', value: formatMetric(summary?.navigations) },
    { title: 'Clicks', value: formatMetric(summary?.clicks) },
  ];

  return (
    <>
      <Snackbar
        open={!!toastMessage}
        message={toastMessage || ''}
        duration={4000}
        onClose={() => setToastMessage(null)}
      />

      {isLoggedIn ? (
        <div className={styles.app__layout}>
          <Sidebar
            currentTab={currentTab}
            onSelectTab={setCurrentTab}
            onLogout={handleLogout}
          />

          <div className={styles.main__container}>
            <div className={styles.page__header}>
              <div className={styles.page__name}>
                {getTabTitle(currentTab)}
              </div>
              <IconButton
                shadow
                cursor="pointer"
                onClick={toggleTheme}
                variant="secondary"
                icon={darkMode ? <MdLightMode size={20} /> : <MdDarkMode size={20} />}
              />
            </div>

            <main className={styles.content__body}>
              {currentTab === 'visitors' && (
                <>
                  <div className={styles.metrics__grid}>
                    {visitorCards.map((metric) => (
                      <div key={metric.title} className={styles.metric__card}>
                        <div className={styles.metric__header}>
                          <span className={styles.metric__title}>{metric.title}</span>
                          <hr className={styles.fading__line} />
                        </div>
                        <span className={styles.metric__value}>{metric.value}</span>
                      </div>
                    ))}
                  </div>

                  <div className={styles.charts__grid}>
                    <div className={styles.chart__card}>
                      <div className={styles.chart__header}>
                        <h3 className={styles.chart__title}>Device distribution</h3>
                        <hr className={styles.fading__line} />
                      </div>
                      <DonutChart
                        distribution={deviceDistribution}
                        totalVisitors={summary?.visitors ?? 0}
                      />
                    </div>

                    <div className={clsx(styles.chart__card, styles.chart__card__scrollable)}>
                      <div className={styles.chart__header}>
                        <h3 className={styles.chart__title}>Timezones</h3>
                        <hr className={styles.fading__line} />
                      </div>
                      <TimezonesProgressChart timezones={timezones} />
                    </div>
                  </div>

                  {/* 3 Tabbed Tables: Visitors, Messages, Emails from Live API */}
                  <AnalyticsTables />
                </>
              )}

              {currentTab === 'users' && (
                <UsersView />
              )}

              {currentTab === 'deeds' && (
                <DeedsView />
              )}

              {currentTab === 'scales' && (
                <ScalesView />
              )}

              {currentTab === 'records' && (
                <RecordsView />
              )}

              {currentTab === 'notifications' && (
                <RecommendationsView />
              )}

              {currentTab === 'support' && (
                <SupportView />
              )}
            </main>
          </div>
        </div>
      ) : (
        <main className={styles.auth__wrapper}>
          <div className={styles.auth__header}>
            <IconButton
              shadow
              cursor="pointer"
              onClick={toggleTheme}
              variant="secondary"
              icon={darkMode ? <MdLightMode size={20} /> : <MdDarkMode size={20} />}
            />
          </div>

          <div className={styles.auth__content}>
            <div className={styles.card__face}>
              <div className={styles.logo__section}>
                <div className={styles.logo__light}>
                  <img src={logoNormal} alt="Kitaab Logo" width={70} className={styles.logo__img} />
                </div>
                <div className={styles.logo__dark}>
                  <img src={logoNormalDark} alt="Kitaab Logo" width={70} className={styles.logo__img} />
                </div>
              </div>

              <form className={styles.form} onSubmit={handleSubmit} noValidate>
                <Input
                  required
                  type="email"
                  label="Email"
                  name="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setEmail(e.target.value);
                  }}
                  onBlur={() => setEmailTouched(true)}
                  helper={emailError}
                  autoComplete="email"
                  left={<FaEnvelope size={14} />}
                />

                <Input
                  required
                  name="password"
                  label="Password"
                  value={password}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                  }}
                  onBlur={() => setPasswordTouched(true)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  type={showPassword ? 'text' : 'password'}
                  helper={passwordError}
                  left={<FaLock size={14} />}
                  right={
                    <button
                      type="button"
                      className={styles.visibility__btn}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <FaEyeSlash size={14} /> : <FaEye size={14} />}
                    </button>
                  }
                />

                <div className={styles.button__group}>
                  <span className={styles.btn__wrapper}>
                    <button
                      type="submit"
                      disabled={!isFormValid || isSubmitting}
                      className={clsx(styles.btn, styles.primary__btn)}
                    >
                      {isSubmitting ? 'Logging in...' : 'Login'}
                    </button>
                  </span>
                </div>
              </form>
            </div>
          </div>
        </main>
      )}
    </>
  );
}

