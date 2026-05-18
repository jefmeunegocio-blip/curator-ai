import { Link, useLocation } from 'react-router-dom';
import { Camera, UploadCloud, LayoutDashboard, FolderKanban, LogOut } from 'lucide-react';

export default function Header({ onLogout }: { onLogout: () => void }) {
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Sessões', path: '/sessions', icon: FolderKanban },
    { name: 'Upload', path: '/upload', icon: UploadCloud },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 h-16 border-b border-border bg-card/80 backdrop-blur-md z-50">
      <div className="container mx-auto px-4 h-full flex items-center justify-between">
        <Link to="/sessions" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
          <Camera className="w-6 h-6 text-primary" />
          <span className="font-bold text-xl hidden sm:inline-block">Curator AI</span>
        </Link>
        
        <nav className="flex items-center gap-1 sm:gap-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                  isActive 
                    ? 'bg-primary/10 text-primary font-medium' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline-block">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <button 
          onClick={onLogout}
          title="Sair do sistema"
          className="flex items-center gap-2 text-muted-foreground hover:text-destructive transition-colors p-2 rounded-md hover:bg-destructive/10"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
