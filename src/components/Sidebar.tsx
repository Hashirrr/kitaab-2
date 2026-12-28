import { useState } from 'react';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { BiSupport } from 'react-icons/bi';
import { FaUsers, FaFolderOpen, FaArrowRightFromBracket, FaUserClock, FaScaleBalanced, FaClipboardList, FaPaperPlane } from 'react-icons/fa6';
import Hamburger from './Hamburger';
import styles from './sidebar.module.css';
import logoNormal from '../assets/logo.png';
import logoNormalDark from '../assets/logo-dark.png';

export type NavTab = 'visitors' | 'users' | 'deeds' | 'scales' | 'records' | 'recommendations' | 'support';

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

export default function Sidebar({ currentTab, onSelectTab, onLogout }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const items: { tab: NavTab; label: string; icon: ReactNode }[] = [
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
    },
    {
      tab: 'scales',
      label: 'Scales',
      icon: <FaScaleBalanced size={22} />,
    },
    {
      tab: 'records',
      label: 'Records',
      icon: <FaClipboardList size={22} />,
    },
    {
      tab: 'recommendations',
      label: 'Recommend',
      icon: <FaPaperPlane size={20} />,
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
                <SidebarItem
                  text={item.label}
                  icon={item.icon}
                  isActive={currentTab === item.tab}
                  onClick={() => handleSelect(item.tab)}
                />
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

