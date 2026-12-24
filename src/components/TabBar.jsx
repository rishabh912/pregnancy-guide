const TABS = [
  { page: 'home', label: 'Home', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { page: 'weeks', label: 'Weeks', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', also: ['week'] },
  {
    page: 'library',
    label: 'Library',
    icon: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14',
    also: ['a', 's', 'search', 'a-z'],
  },
  { page: 'my-questions', label: 'Saved', icon: 'M5 4h14v16l-7-4-7 4z' },
];

export default function TabBar({ route }) {
  return (
    <nav className="tabs" aria-label="Main">
      <div>
        {TABS.map(({ page, label, icon, also = [] }) => (
          <a key={page} href={`#${page}`} aria-current={route === page || also.includes(route) ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
