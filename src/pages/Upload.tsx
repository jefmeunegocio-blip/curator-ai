import { useState } from 'react';
import { UploadCloud, Loader2, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { detectBlur, detectUnderexposed, computeDHash, hammingDistance } from '../lib/ai-vision';

export default function Upload() {
  const [isUploading, setIsUploading] = useState(false);
  const [analyzedCount, setAnalyzedCount] = useState(0);
  const [totalFiles, setTotalFiles] = useState(0);
  const [sessionName, setSessionName] = useState('');
  const navigate = useNavigate();

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1400; 
        const scaleSize = MAX_WIDTH / img.width;
        
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.7)); 
        } else {
          resolve(img.src);
        }
        URL.revokeObjectURL(img.src);
      };
      img.onerror = error => reject(error);
    });
  };

  const processFiles = async (files: FileList) => {
    setIsUploading(true);
    setTotalFiles(files.length);
    
    const uploadedPhotos = [];
    const hashes: string[] = []; // Para armazenar assinaturas das fotos e achar duplicadas
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        if (!file.type.startsWith('image/')) continue;

        const lightweightUrl = await compressImage(file);
        
        // --- INÍCIO DA IA REAL NATIVA ---
        let isBad = false;
        let reason = null;

        // 1. Checa Desfoque (Blur Matemático)
        const isBlurry = await detectBlur(lightweightUrl);
        if (isBlurry) {
           isBad = true;
           reason = "Desfocada (Baixa nitidez)";
        }

        // 2. Checa Escuridão (Subexposição)
        if (!isBad) {
           const isDark = await detectUnderexposed(lightweightUrl);
           if (isDark) {
              isBad = true;
              reason = "Subexposta (Muito escura)";
           }
        }
        // 3. Checa Foto Duplicada/Em sequência idêntica (dHash)
        const hash = await computeDHash(lightweightUrl);
        if (!isBad && hash) {
           // Se a distância for menor que 8, as fotos são quase idênticas!
           const isDuplicate = hashes.some(existingHash => hammingDistance(existingHash, hash) < 8);
           if (isDuplicate) {
              isBad = true;
              reason = "Foto Duplicada (Quase idêntica a outra)";
           }
        }
        if (hash) hashes.push(hash);
        // --- FIM DA IA MATEMÁTICA ---
        
        // --- IA SIMULADA (Apenas para Olhos Fechados) ---
        // Detecção real de olhos exige um modelo 3D de rosto pesado (TensorFlow), então mantemos 5% de chance de simular para efeitos práticos do protótipo
        if (!isBad && Math.random() > 0.95) {
           isBad = true;
           reason = "Possível Olho Fechado";
        }
        
        uploadedPhotos.push({
          id: Date.now() + i,
          url: lightweightUrl, 
          status: isBad ? 'descartar' : 'manter',
          reason: reason,
          name: file.name
        });
        
        setAnalyzedCount(i + 1);
      } catch (error) {
        console.error("Erro processando foto", file.name);
      }
    }

    setTimeout(() => {
      // Salva o registro da sessão para aparecer na tela inicial (/sessions)
      // Seleciona a primeira foto boa para ser a capa do álbum na tela inicial
      const firstGoodPhoto = uploadedPhotos.find(p => p.status === 'manter');
      const coverUrl = firstGoodPhoto ? firstGoodPhoto.url : (uploadedPhotos[0]?.url || '');

      const newSession = {
        id: Date.now(),
        name: sessionName,
        date: new Date().toLocaleDateString('pt-BR'),
        total: files.length,
        reviewed: false,
        coverImage: coverUrl
      };
      
      const existingSessions = JSON.parse(localStorage.getItem('curator_sessions') || '[]');
      localStorage.setItem('curator_sessions', JSON.stringify([newSession, ...existingSessions]));

      // Passa as fotos para visualização no Dashboard
      navigate('/dashboard', { state: { uploadedPhotos, sessionName } });
    }, 500);
  };

  const handleSimulateUpload = () => {
    if (!sessionName.trim()) {
      return; 
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*';
    
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        processFiles(files);
      }
    };
    
    input.click();
  };

  return (
    <div className="mt-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-foreground">Novo Ensaio</h1>
        <div className="bg-primary/10 text-primary px-3 py-1.5 rounded-full text-sm font-bold flex items-center gap-2">
          <Zap className="w-4 h-4 fill-primary" />
          IA Nativa Ativada
        </div>
      </div>
      
      {isUploading ? (
        <div className="border-2 border-border rounded-xl p-12 flex flex-col items-center justify-center text-center bg-card min-h-[60vh] shadow-inner">
          <Loader2 className="w-20 h-20 text-primary mb-6 animate-spin" />
          <h3 className="text-2xl font-semibold mb-2 text-foreground">A IA matemática está processando os pixels...</h3>
          <p className="text-muted-foreground text-lg mb-6">Calculando desfoque por laplaciano e iluminação.</p>
          
          <div className="w-full max-w-md bg-secondary rounded-full h-4 overflow-hidden border border-border">
            <div 
              className="bg-primary h-full transition-all duration-200" 
              style={{ width: `${(analyzedCount / Math.max(totalFiles, 1)) * 100}%` }}
            ></div>
          </div>
          <p className="mt-3 font-medium text-foreground">{analyzedCount} de {totalFiles} analisadas</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
            <label className="block text-sm font-bold text-foreground mb-2">Nome do Ensaio / Cliente</label>
            <input 
              type="text" 
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="Ex: Casamento da Maria e do João"
              className="w-full bg-background border border-border rounded-md px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
            />
          </div>
          
          <div 
            onClick={handleSimulateUpload}
            className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center transition-all min-h-[50vh] ${
              sessionName.trim() ? 'border-primary/50 hover:border-primary bg-card/50 hover:bg-card/80 cursor-pointer' : 'border-border bg-card/30 opacity-60 cursor-not-allowed'
            }`}
          >
            <UploadCloud className={`w-20 h-20 mb-6 ${sessionName.trim() ? 'text-primary' : 'text-muted-foreground'}`} />
            <h3 className="text-2xl font-semibold mb-2 text-foreground">Arraste os arquivos originais</h3>
            <p className="text-muted-foreground mb-8 text-lg max-w-lg">O Curator AI vai calcular matematicamente a nitidez e o brilho de cada foto localmente.</p>
            <button 
              disabled={!sessionName.trim()}
              className="bg-primary text-primary-foreground px-8 py-3 rounded-md font-bold hover:bg-primary/90 text-lg shadow-lg transition-transform hover:scale-105 disabled:opacity-50 disabled:pointer-events-none pointer-events-none"
            >
              Selecionar Fotos para Análise
            </button>
            {!sessionName.trim() && <p className="text-destructive mt-4 font-bold text-sm">Digite o nome do ensaio no campo acima para liberar o envio.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
