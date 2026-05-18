import { useState, useEffect } from 'react';
import { CheckCircle, AlertTriangle, Trash2, ArrowLeft, X, ChevronLeft, ChevronRight, Download, Loader2, Image as ImageIcon } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

type PhotoStatus = 'descartar' | 'manter';

interface Photo {
  id: number;
  url: string;
  status: PhotoStatus;
  reason: string | null;
  name?: string;
}

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Limpando completamente as fotos falsas. Agora só usa as fotos reais ou fica vazio.
  const [photos, setPhotos] = useState<Photo[]>(() => {
    if (location.state && location.state.uploadedPhotos) {
      return location.state.uploadedPhotos;
    }
    return [];
  });

  const sessionName = location.state?.sessionName || 'Revisão de Ensaio';

  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    return () => {
      if (location.state && location.state.uploadedPhotos) {
        location.state.uploadedPhotos.forEach((p: Photo) => {
          if(p.url.startsWith('blob:')) URL.revokeObjectURL(p.url);
        });
      }
    };
  }, [location.state]);

  const handleStatusChange = (id: number, newStatus: PhotoStatus) => {
    setPhotos(photos.map(p => p.id === id ? { ...p, status: newStatus } : p));
  };

  const handleDeleteMarked = () => {
    if (confirm("Tem certeza que deseja excluir permanentemente as fotos marcadas para descarte?")) {
      setPhotos(photos.filter(p => p.status !== 'descartar'));
      setSelectedPhotoIndex(null); 
    }
  };

  const handleExportApproved = async () => {
    const approved = photos.filter(p => p.status === 'manter');
    if (approved.length === 0) {
      alert("Nenhuma foto aprovada para exportar!");
      return;
    }
    
    setIsExporting(true);
    
    try {
      const zip = new JSZip();
      const safeFolderName = sessionName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const folder = zip.folder(`Aprovadas_${safeFolderName}`);
      
      approved.forEach((photo, index) => {
        if (photo.url.startsWith('data:image')) {
          const base64Data = photo.url.split(',')[1];
          const fileName = photo.name || `foto_aprovada_${index + 1}.jpg`;
          folder?.file(fileName, base64Data, { base64: true });
        } 
      });
      
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `CuratorAI_${safeFolderName}.zip`);
      
      setIsExporting(false);
      navigate('/sessions');
    } catch (error) {
      console.error("Erro ao gerar ZIP", error);
      alert("Ocorreu um erro ao exportar as fotos.");
      setIsExporting(false);
    }
  };

  const markedCount = photos.filter(p => p.status === 'descartar').length;

  const openModal = (index: number) => setSelectedPhotoIndex(index);
  const closeModal = () => setSelectedPhotoIndex(null);
  
  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPhotoIndex !== null && selectedPhotoIndex > 0) {
      setSelectedPhotoIndex(selectedPhotoIndex - 1);
    }
  };
  
  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPhotoIndex !== null && selectedPhotoIndex < photos.length - 1) {
      setSelectedPhotoIndex(selectedPhotoIndex + 1);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedPhotoIndex === null) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') {
         if (selectedPhotoIndex > 0) setSelectedPhotoIndex(selectedPhotoIndex - 1);
      }
      if (e.key === 'ArrowRight') {
         if (selectedPhotoIndex < photos.length - 1) setSelectedPhotoIndex(selectedPhotoIndex + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPhotoIndex, photos.length]);

  return (
    <div className="mt-8 relative">
      <Link to="/sessions" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary mb-4 transition-colors font-medium">
        <ArrowLeft className="w-4 h-4" />
        Voltar para Sessões
      </Link>
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 bg-card p-6 rounded-lg border border-border shadow-sm sticky top-20 z-30 backdrop-blur-xl bg-card/90">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {sessionName}
          </h1>
          <p className="text-muted-foreground mt-1">A IA identificou {markedCount} problemas (olhos fechados, desfoque, duplicadas) em {photos.length} fotos.</p>
        </div>
        <div className="flex gap-4 flex-wrap">
          <button 
            onClick={handleDeleteMarked}
            disabled={markedCount === 0 || isExporting}
            className={`px-4 py-2 rounded-md font-bold flex items-center gap-2 transition-colors ${
              markedCount > 0 
                ? 'bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/20' 
                : 'bg-muted text-muted-foreground opacity-50 cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-5 h-5" />
            Excluir {markedCount} Marcadas
          </button>
          <button 
            onClick={handleExportApproved}
            disabled={photos.length === 0 || isExporting}
            className={`px-6 py-2 rounded-md font-bold flex items-center gap-2 transition-colors shadow-sm ${
               photos.length > 0 && !isExporting
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-muted text-muted-foreground opacity-50 cursor-not-allowed'
            }`}
          >
            {isExporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
            {isExporting ? 'Empacotando...' : 'Exportar Aprovadas'}
          </button>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="text-center p-16 border-2 border-dashed border-border rounded-lg bg-card shadow-sm flex flex-col items-center justify-center">
          <ImageIcon className="w-20 h-20 text-muted-foreground/30 mb-6" />
          <p className="text-2xl font-bold text-foreground mb-2">Nenhuma foto aqui</p>
          <p className="text-muted-foreground text-lg mb-8 max-w-md">Para começar a curadoria, você precisa fazer o upload das fotos deste ensaio primeiro.</p>
          <Link to="/upload" className="bg-primary text-primary-foreground px-8 py-3 rounded-md font-bold hover:bg-primary/90 text-lg shadow-lg transition-transform hover:scale-105">
            Fazer Upload de Fotos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {photos.map((photo, index) => (
            <div key={photo.id} className={`relative group rounded-lg overflow-hidden border bg-card shadow-sm hover:shadow-md transition-all ${
              photo.status === 'descartar' ? 'border-destructive ring-2 ring-destructive/20 opacity-75' : 'border-border'
            }`}>
              <img 
                src={photo.url} 
                alt="Foto" 
                loading="lazy"
                onClick={() => openModal(index)}
                className="w-full h-40 object-cover cursor-zoom-in hover:scale-105 transition-transform" 
                title="Clique para ampliar e verificar"
              />
              
              {photo.status === 'descartar' && photo.reason && (
                <div className="absolute top-2 right-2 pointer-events-none">
                  <span className="bg-destructive text-destructive-foreground px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 shadow-lg backdrop-blur-md">
                    <AlertTriangle className="w-3 h-3" />
                    {photo.reason}
                  </span>
                </div>
              )}
              
              <div className="p-2 bg-card border-t border-border">
                {photo.name && <p className="text-[10px] text-muted-foreground truncate mb-1" title={photo.name}>{photo.name}</p>}
                <div className="flex justify-between gap-1">
                  <button 
                    onClick={() => handleStatusChange(photo.id, 'manter')}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded border transition-colors ${
                      photo.status === 'manter' 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : 'bg-muted/50 text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/50'
                    }`}
                  >
                    Manter
                  </button>
                  <button 
                    onClick={() => handleStatusChange(photo.id, 'descartar')}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded border transition-colors ${
                      photo.status === 'descartar' 
                        ? 'bg-destructive text-destructive-foreground border-destructive' 
                        : 'bg-muted/50 text-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50'
                    }`}
                  >
                    Descartar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPhotoIndex !== null && photos.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4" onClick={closeModal}>
          <button 
            className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-foreground bg-card/50 rounded-full hover:bg-card transition-colors z-50"
            onClick={closeModal}
            title="Fechar (Esc)"
          >
            <X className="w-8 h-8" />
          </button>

          <button 
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-muted-foreground hover:text-foreground bg-card/50 rounded-full hover:bg-card transition-colors disabled:opacity-30 z-50"
            onClick={handlePrevPhoto}
            disabled={selectedPhotoIndex === 0}
            title="Foto Anterior (Seta Esquerda)"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          
          <button 
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-muted-foreground hover:text-foreground bg-card/50 rounded-full hover:bg-card transition-colors disabled:opacity-30 z-50"
            onClick={handleNextPhoto}
            disabled={selectedPhotoIndex === photos.length - 1}
            title="Próxima Foto (Seta Direita)"
          >
            <ChevronRight className="w-8 h-8" />
          </button>

          <div 
            className="relative max-w-6xl max-h-[90vh] w-full flex flex-col bg-card rounded-lg overflow-hidden shadow-2xl border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex-1 bg-black/40 flex items-center justify-center overflow-hidden min-h-[50vh]">
               <img 
                 src={photos[selectedPhotoIndex].url} 
                 className="max-w-full max-h-[70vh] object-contain"
                 alt="Foto Ampliada"
               />
               {photos[selectedPhotoIndex].status === 'descartar' && (
                  <div className="absolute top-4 left-4">
                    <span className="bg-destructive text-destructive-foreground px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 shadow-lg">
                      <AlertTriangle className="w-5 h-5" />
                      ALERTA: {photos[selectedPhotoIndex].reason}
                    </span>
                  </div>
               )}
            </div>
            
            <div className="p-6 bg-card border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-lg text-foreground">{photos[selectedPhotoIndex].name || `Foto ${photos[selectedPhotoIndex].id}`}</h3>
                <p className="text-muted-foreground text-sm">Use as setas do teclado (← e →) para navegar.</p>
              </div>
              <div className="flex gap-4 w-full sm:w-auto">
                <button 
                  onClick={() => handleStatusChange(photos[selectedPhotoIndex].id, 'manter')}
                  className={`flex-1 sm:flex-none px-8 py-3 font-bold rounded-md border transition-colors ${
                    photos[selectedPhotoIndex].status === 'manter' 
                      ? 'bg-primary text-primary-foreground border-primary' 
                      : 'bg-muted text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/50'
                  }`}
                >
                  Manter
                </button>
                <button 
                  onClick={() => handleStatusChange(photos[selectedPhotoIndex].id, 'descartar')}
                  className={`flex-1 sm:flex-none px-8 py-3 font-bold rounded-md border transition-colors ${
                    photos[selectedPhotoIndex].status === 'descartar' 
                      ? 'bg-destructive text-destructive-foreground border-destructive' 
                      : 'bg-muted text-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50'
                  }`}
                >
                  Descartar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
