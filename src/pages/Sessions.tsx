import { useState, useEffect } from 'react';
import { Calendar, Image as ImageIcon, ChevronRight, Plus, Trash2, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Session {
  id: number;
  name: string;
  date: string;
  total: number;
  reviewed: boolean;
  coverImage?: string;
}

export default function Sessions() {
  // Carrega as sessões salvas no navegador (ou começa vazio)
  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = localStorage.getItem('curator_sessions');
    if (saved) {
      return JSON.parse(saved);
    }
    return [];
  });

  // Salva no navegador sempre que a lista de sessões mudar
  useEffect(() => {
    localStorage.setItem('curator_sessions', JSON.stringify(sessions));
  }, [sessions]);

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.preventDefault(); 
    e.stopPropagation();
    if (confirm("Tem certeza que deseja excluir este ensaio? Ele sumirá da sua lista.")) {
      setSessions(sessions.filter(s => s.id !== id));
    }
  };

  const handleFinish = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    setSessions(sessions.map(s => s.id === id ? { ...s, reviewed: true } : s));
    alert("Status alterado para Revisado!");
  };

  return (
    <div className="mt-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-foreground">Suas Sessões</h1>
        <Link 
          to="/upload" 
          className="bg-primary text-primary-foreground px-5 py-2.5 rounded-md font-bold flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-lg hover:scale-105"
        >
          <Plus className="w-5 h-5" />
          Novo Ensaio
        </Link>
      </div>
      
      {sessions.length === 0 ? (
        <div className="text-center p-12 border-2 border-dashed border-border rounded-lg bg-card shadow-sm">
          <ImageIcon className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-xl font-bold text-foreground mb-2">Sua lista está vazia</p>
          <p className="text-muted-foreground mb-6">Comece criando um novo ensaio e ele aparecerá aqui.</p>
          <Link to="/upload" className="text-primary hover:underline font-medium bg-primary/10 px-4 py-2 rounded-md">
            Criar primeiro ensaio
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {sessions.map((session) => (
            <Link key={session.id} to="/upload" title="Clique para abrir ou criar novo upload para este nome" className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 bg-card border border-border rounded-lg hover:border-primary/50 transition-all hover:shadow-md group gap-4 relative">
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 overflow-hidden">
                  {session.coverImage ? (
                     <img src={session.coverImage} alt={session.name} className="w-full h-full object-cover" />
                  ) : (
                     <ImageIcon className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">{session.name}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                    <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {session.date}</span>
                    <span>{session.total} fotos analisadas</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto justify-end mt-4 sm:mt-0">
                {session.reviewed ? (
                  <span className="bg-green-500/10 text-green-500 border border-green-500/20 px-3 py-1 rounded-full text-sm font-medium mr-2">Revisado</span>
                ) : (
                  <span className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-3 py-1 rounded-full text-sm font-medium mr-2">Pendente</span>
                )}
                
                <button 
                  onClick={(e) => handleFinish(e, session.id)}
                  title="Marcar como Finalizado"
                  className="p-2 text-muted-foreground hover:text-green-500 hover:bg-green-500/10 rounded-md transition-colors"
                >
                  <CheckCircle className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => handleDelete(e, session.id)}
                  title="Excluir da Lista"
                  className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <ChevronRight className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors hidden sm:block ml-2" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
