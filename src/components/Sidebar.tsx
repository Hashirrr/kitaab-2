import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { BiSupport } from 'react-icons/bi';
import { FaUsers, FaFolderOpen, FaArrowRightFromBracket, FaUserClock, FaScaleBalanced, FaClipboardList, FaBell, FaChevronRight } from 'react-icons/fa6';
import Hamburger from './Hamburger';
import styles from './sidebar.module.css';
import logoNormal from '../assets/logo.png';
import logoNormalDark from '../assets/logo-dark.png';

export type NavTab = 'visitors' | 'users' | 'deeds' | 'scales' | 'records' | 'notifications' | 'support';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onLogout: () => void;
}

interface SidebarItemProps {
  text: string;
  icon: ReactNode;
  isActive: boolean;
  onClick: () => void;
}

function SidebarItem({ text, icon, isActive, onClick }: SidebarItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(styles.item__container, {
        [styles.is__active]: isActive,
      })}
    >
      <span className={styles.item__icon}>{icon}</span>
      <p className={styles.item__text}>{text}</p>
    </button>
  );
}

interface SidebarEntry {
  tab: NavTab;
  label: string;
  icon: ReactNode;
}

interface SidebarGroupProps {
  text: string;
  icon: ReactNode;
  items: SidebarEntry[];
  currentTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

// One sidebar item that opens a small menu beside the sidebar
function SidebarGroup({ text, icon, items, currentTab, onSelect }: SidebarGroupProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const isOpen = position !== null;

  useEffect(() => {
    if (!isOpen) return;
    const close = () => setPosition(null);
    const onMouseDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  const toggle = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    setPosition(isOpen || !rect ? null : { top: rect.top, left: rect.right + 18 });
  };

  return (
    <div ref={containerRef}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className={clsx(styles.item__container, {
          [styles.is__active]: items.some((item) => item.tab === currentTab),
        })}
      >
        <span className={styles.item__icon}>{icon}</span>
        <span className={clsx(styles.item__text, styles.group__text)}>
          {text}
          <FaChevronRight size={8} />
        </span>
      </button>

      {position && (
        <div className={styles.group__menu} style={position}>
          {items.map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => {
                setPosition(null);
                onSelect(item.tab);
              }}
              className={clsx(styles.group__option, {
                [styles.is__active]: currentTab === item.tab,
              })}
            >
              <span className={styles.item__icon}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ currentTab, onSelectTab, onLogout }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const items: (SidebarEntry & { children?: SidebarEntry[] })[] = [
    {
      tab: 'visitors',
      label: 'Visitors',
      icon: <FaUserClock size={22} />,
    },
    {
      tab: 'users',
      label: 'Users',
      icon: <FaUsers size={22} />,
    },
    {
      tab: 'deeds',
      label: 'Deeds',
      icon: <FaFolderOpen size={22} />,
      children: [
        { tab: 'deeds', label: 'Deeds', icon: <FaFolderOpen size={16} /> },
        { tab: 'scales', label: 'Scales', icon: <FaScaleBalanced size={16} /> },
        { tab: 'records', label: 'Records', icon: <FaClipboardList size={16} /> },
      ],
    },
    {
      tab: 'notifications',
      label: 'Notifications',
      icon: <FaBell size={20} />,
    },
    {
      tab: 'support',
      label: 'Support',
      icon: <BiSupport size={22} />,
    },
  ];

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    setIsOpen(false);
  };

  return (
    <>
      {isOpen && (
        <div className={styles.backdrop} onClick={() => setIsOpen(false)} />
      )}

      <Hamburger isOpen={isOpen} onToggle={setIsOpen} />

      <div className={styles.topbar}>
        <div className={styles.logo__light}>
          <img alt="Kitaab Logo" width={60} src={logoNormal} />
        </div>
        <div className={styles.logo__dark}>
          <img alt="Kitaab Logo" width={60} src={logoNormalDark} />
        </div>
      </div>

      <aside
        className={clsx(
          styles.aside,
          isOpen ? styles.is__sidebar__expanded : styles.is__sidebar__collapsed
        )}
      >
        <div className={styles.sidebar__header}>
          <div className={styles.logo__light}>
            <img alt="Kitaab Logo" width={60} src={logoNormal} />
          </div>
          <div className={styles.logo__dark}>
            <img alt="Kitaab Logo" width={60} src={logoNormalDark} />
          </div>
        </div>

        <nav aria-label="Backoffice navigation" className={styles.nav}>
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.tab}>
                {item.children ? (
                  <SidebarGroup
                    text={item.label}
                    icon={item.icon}
                    items={item.children}
                    currentTab={currentTab}
                    onSelect={handleSelect}
                  />
                ) : (
                  <SidebarItem
                    text={item.label}
                    icon={item.icon}
                    isActive={currentTab === item.tab}
                    onClick={() => handleSelect(item.tab)}
                  />
                )}
              </li>
            ))}
          </ul>
        </nav>

        <footer className={styles.footer}>
          <SidebarItem
            text="Sign Out"
            icon={<FaArrowRightFromBracket size={20} />}
            isActive={false}
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
          />
        </footer>
      </aside>
    </>
  );
}

