import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Button } from './components/Button';
import { ComparisonSlider } from './components/ComparisonSlider';
import { restoreImage } from './services/geminiService';
import { ImageFile, ProcessingState, RestorationMode } from './types';
import { 
  Upload, 
  Image as ImageIcon, 
  Wand2, 
  Palette, 
  Activity, 
  Download, 
  RefreshCw,
  Trash2,
  AlertCircle,
  MonitorDown
} from 'lucide-react';

const App: React.FC = () => {
  const [activeImage, setActiveImage] = useState<ImageFile | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    isProcessing: false,
    progressStep: '',
    error: null
  });
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle PWA Install Prompt
  useEffect(() => {
    const handler = (e: any) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    // Show the install prompt
    installPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    }
    setInstallPrompt(null);
  };

  // Handle File Upload
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProcessingState({ ...processingState, error: 'Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WEBP).' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setActiveImage({
        file,
        previewUrl: result,
        base64: result, // data url
        mimeType: file.type
      });
      setResultImage(null);
      setProcessingState({ isProcessing: false, progressStep: '', error: null });
    };
    reader.readAsDataURL(file);
  }, [processingState]);

  // Handle Trigger Upload Click
  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  // Handle Processing
  const handleProcess = async (mode: RestorationMode) => {
    if (!activeImage) return;

    if (mode === RestorationMode.CUSTOM && !customPrompt.trim()) {
      setProcessingState({ ...processingState, error: 'Vui lòng nhập mô tả yêu cầu chỉnh sửa.' });
      return;
    }

    setProcessingState({
      isProcessing: true,
      progressStep: 'AI đang phân tích và xử lý...',
      error: null
    });

    try {
      const processedImage = await restoreImage(
        activeImage.base64,
        activeImage.mimeType,
        mode,
        customPrompt
      );

      setResultImage(processedImage);
      setProcessingState({
        isProcessing: false,
        progressStep: '',
        error: null
      });
    } catch (err: any) {
      setProcessingState({
        isProcessing: false,
        progressStep: '',
        error: err.message || 'Đã có lỗi xảy ra trong quá trình xử lý.'
      });
    }
  };

  // Handle Download
  const handleDownload = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `restored-${activeImage?.file.name || 'image'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAll = () => {
    setActiveImage(null);
    setResultImage(null);
    setCustomPrompt('');
    setProcessingState({ isProcessing: false, progressStep: '', error: null });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <header className="mb-10 text-center relative w-full flex flex-col items-center">
        {installPrompt && (
          <div className="absolute right-0 top-0 hidden sm:block">
            <Button variant="outline" size="sm" onClick={handleInstallClick} className="flex items-center gap-2 border-blue-500 text-blue-400 hover:bg-blue-500/10">
              <MonitorDown size={16} />
              Cài Đặt App
            </Button>
          </div>
        )}

        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 mb-4">
          Phục Chế Ảnh dùng AI (By Mr. Cong Bui)
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto">
          Tái tạo ký ức sống động. Sử dụng sức mạnh của AI để phục hồi, tô màu và làm nét những bức ảnh cũ của bạn.
        </p>
        
        {installPrompt && (
          <div className="mt-4 sm:hidden">
            <Button variant="outline" size="sm" onClick={handleInstallClick} className="flex items-center gap-2 border-blue-500 text-blue-400 hover:bg-blue-500/10">
              <MonitorDown size={16} />
              Cài Đặt App Về Máy
            </Button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="w-full bg-paper rounded-2xl shadow-xl overflow-hidden border border-gray-700 min-h-[600px] flex flex-col md:flex-row">
        
        {/* Left Sidebar / Controls */}
        <aside className="w-full md:w-80 p-6 border-b md:border-b-0 md:border-r border-gray-700 bg-darker flex flex-col gap-6">
          
          {/* Upload Section */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Upload size={20} className="text-blue-400" /> 
              Tải Ảnh Lên
            </h2>
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
            />
            {!activeImage ? (
              <div 
                onClick={triggerUpload}
                className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-gray-800 transition-colors group"
              >
                <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-blue-900/30 transition-colors">
                  <ImageIcon className="text-gray-400 group-hover:text-blue-400" />
                </div>
                <p className="text-sm text-gray-300">Nhấn để chọn ảnh</p>
                <p className="text-xs text-gray-500 mt-1">Hỗ trợ JPG, PNG, WEBP</p>
              </div>
            ) : (
               <div className="relative group rounded-xl overflow-hidden border border-gray-600">
                  <img src={activeImage.previewUrl} alt="Preview" className="w-full h-40 object-cover" />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="outline" size="sm" onClick={triggerUpload} className="text-xs">
                       Đổi Ảnh Khác
                    </Button>
                  </div>
               </div>
            )}
          </div>

          {/* Tools Section */}
          <div className="space-y-4 flex-1">
             <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Wand2 size={20} className="text-purple-400" /> 
              Công Cụ AI
            </h2>
            
            <div className="grid grid-cols-1 gap-3">
              <Button 
                disabled={!activeImage || processingState.isProcessing}
                onClick={() => { setShowCustomInput(false); handleProcess(RestorationMode.RESTORE); }}
                variant="primary"
                className="justify-start"
                icon={<RefreshCw size={18} />}
              >
                Phục Hồi Tự Động
              </Button>
              
              <Button 
                disabled={!activeImage || processingState.isProcessing}
                onClick={() => { setShowCustomInput(false); handleProcess(RestorationMode.COLORIZE); }}
                variant="secondary"
                 className="justify-start"
                icon={<Palette size={18} />}
              >
                Tô Màu Ảnh Đen Trắng
              </Button>

              <Button 
                disabled={!activeImage || processingState.isProcessing}
                onClick={() => { setShowCustomInput(false); handleProcess(RestorationMode.DENOISE); }}
                variant="outline"
                 className="justify-start border-gray-600 hover:bg-gray-700"
                icon={<Activity size={18} />}
              >
                Làm Nét & Khử Nhiễu
              </Button>

              <button 
                disabled={!activeImage || processingState.isProcessing}
                onClick={() => setShowCustomInput(!showCustomInput)}
                className="text-sm text-gray-400 hover:text-white underline text-left mt-2"
              >
                {showCustomInput ? 'Ẩn tùy chọn nâng cao' : 'Tùy chọn nâng cao...'}
              </button>

              {showCustomInput && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Mô tả chi tiết bạn muốn sửa..."
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-sm text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none h-24"
                  />
                  <Button 
                    disabled={!activeImage || processingState.isProcessing}
                    onClick={() => handleProcess(RestorationMode.CUSTOM)}
                    variant="primary"
                    className="w-full bg-indigo-600 hover:bg-indigo-500"
                  >
                    Xử Lý Theo Yêu Cầu
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Reset Action */}
          {activeImage && (
             <Button variant="danger" onClick={resetAll} className="mt-auto bg-red-900/50 hover:bg-red-900 border border-red-800" icon={<Trash2 size={16}/>}>
                Xóa Tất Cả
             </Button>
          )}

        </aside>

        {/* Right Preview Area */}
        <section className="flex-1 p-6 relative flex flex-col bg-grid-pattern">
          {/* Background pattern via inline svg/css later, plain dark for now */}
          
          <div className="flex-1 flex items-center justify-center min-h-[400px]">
             {processingState.isProcessing ? (
                <div className="text-center space-y-4">
                  <div className="relative w-24 h-24 mx-auto">
                    <div className="absolute inset-0 border-4 border-blue-500/30 rounded-full animate-pulse"></div>
                    <div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div>
                    <Wand2 className="absolute inset-0 m-auto text-blue-400 animate-bounce" size={32} />
                  </div>
                  <h3 className="text-xl font-medium text-white">{processingState.progressStep}</h3>
                  <p className="text-gray-400 text-sm max-w-xs mx-auto">Quá trình này có thể mất vài giây tùy thuộc vào độ phức tạp của ảnh.</p>
                </div>
             ) : processingState.error ? (
                <div className="text-center p-8 bg-red-900/20 border border-red-800 rounded-2xl max-w-md">
                   <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
                   <h3 className="text-xl font-bold text-red-400 mb-2">Đã xảy ra lỗi</h3>
                   <p className="text-gray-300">{processingState.error}</p>
                   <Button variant="outline" className="mt-6" onClick={() => setProcessingState({...processingState, error: null})}>Thử Lại</Button>
                </div>
             ) : resultImage && activeImage ? (
                <div className="w-full h-full flex flex-col gap-4 animate-in fade-in zoom-in duration-500">
                   <ComparisonSlider beforeImage={activeImage.previewUrl} afterImage={resultImage} />
                   <div className="flex justify-center gap-4 mt-4">
                      <Button onClick={handleDownload} variant="primary" icon={<Download size={18} />} className="px-8 py-3 text-lg">
                         Tải Ảnh Về
                      </Button>
                   </div>
                </div>
             ) : activeImage ? (
                <div className="relative max-w-full max-h-[600px] overflow-hidden rounded-xl shadow-2xl border border-gray-700">
                   <img src={activeImage.previewUrl} alt="Original" className="max-w-full max-h-full object-contain" />
                   <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-2 rounded-full backdrop-blur-md text-sm text-gray-300">
                      Ảnh Gốc
                   </div>
                </div>
             ) : (
                <div className="text-center text-gray-500 space-y-4 select-none">
                   <div className="w-32 h-32 bg-gray-800/50 rounded-full mx-auto flex items-center justify-center mb-4">
                      <ImageIcon size={48} className="opacity-20" />
                   </div>
                   <h3 className="text-2xl font-semibold text-gray-700">Chưa có ảnh nào được chọn</h3>
                   <p className="max-w-md mx-auto">Tải ảnh lên từ cột bên trái để bắt đầu phục hồi và chỉnh sửa.</p>
                </div>
             )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} Old Photo Restorer. Powered by Google Gemini.</p>
      </footer>
    </div>
  );
};

export default App;