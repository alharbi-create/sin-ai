import React, { useState, useCallback, useMemo } from 'react';
import { generateImage, editImage, describeProduct } from './services/geminiService';
import { Spinner } from './components/Spinner';
import { ImageIcon } from './components/ImageIcon';
import { ImageUploader } from './components/ImageUploader';
import { CopyIcon } from './components/CopyIcon';
import { DownloadIcon } from './components/DownloadIcon';
import { MoonIcon } from './components/MoonIcon';
import { SunIcon } from './components/SunIcon';


type Mode = 'generate' | 'edit' | 'describe';
type Theme = 'dark' | 'light';

interface UploadedImage {
  file: File;
  url: string;
  base64: string;
  mimeType: string;
}

const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>('dark');
  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState<string>('');
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [resultDescription, setResultDescription] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  
  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'dark' ? 'light' : 'dark');
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('الرجاء رفع ملف صورة صالح.');
        return;
      }
      const base64 = await fileToBase64(file);
      setUploadedImage({
        file: file,
        url: URL.createObjectURL(file),
        base64: base64,
        mimeType: file.type,
      });
      setResultImageUrl(null);
      setError(null);
    }
  };

  const resetStateForModeChange = (newMode: Mode) => {
    setMode(newMode);
    setPrompt('');
    setUploadedImage(null);
    setResultImageUrl(null);
    setResultDescription(null);
    setError(null);
    setIsLoading(false);
  };
  
  const handleCopy = () => {
    if (resultDescription) {
      navigator.clipboard.writeText(resultDescription);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleDownload = useCallback(() => {
    const link = document.createElement('a');
    
    if (resultImageUrl) {
      link.href = resultImageUrl;
      link.download = `image-by-sin-ai-${Date.now()}.png`;
    } else {
      return;
    }
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [resultImageUrl]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError(null);
    setResultImageUrl(null);
    setResultDescription(null);

    try {
      if (mode === 'generate') {
        if (!prompt.trim()) { setError('الرجاء إدخال وصف.'); setIsLoading(false); return; }
        const { imageData, mimeType } = await generateImage(prompt);
        setResultImageUrl(`data:${mimeType};base64,${imageData}`);
      } else if (mode === 'edit') {
        if (!prompt.trim() || !uploadedImage) { setError('الرجاء رفع صورة وإدخال وصف للتعديل.'); setIsLoading(false); return; }
        const { imageData, mimeType } = await editImage(prompt, uploadedImage.base64, uploadedImage.mimeType);
        setResultImageUrl(`data:${mimeType};base64,${imageData}`);
      } else if (mode === 'describe') {
        if (!uploadedImage) { setError('الرجاء رفع صورة المنتج.'); setIsLoading(false); return; }
        const description = await describeProduct(uploadedImage.base64, uploadedImage.mimeType);
        setResultDescription(description);
      }
    } catch (err) {
      let message = 'حدث خطأ. الرجاء المحاولة مرة أخرى.';
      if (err instanceof Error) {
        if (err.message.toLowerCase().includes('blocked') || err.message.toLowerCase().includes('safety')) {
            message = 'تم حظر طلبك بسبب مخاوف تتعلق بالسلامة. الرجاء تعديل وصفك أو استخدام صورة مختلفة.';
        } else if (err.message === 'RATE_LIMIT_EXCEEDED') {
            message = 'لقد تجاوزت حصتك الحالية لواجهة برمجة التطبيقات (API). يرجى التحقق من خطتك وتفاصيل الفوترة والمحاولة مرة أخرى لاحقًا.';
        }
      }
      setError(message);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [prompt, isLoading, mode, uploadedImage]);

  const buttonConfig = useMemo(() => {
    switch (mode) {
      case 'generate':
        return { text: 'أنشئ الصورة', loadingText: 'جاري الإنشاء...', disabled: !prompt.trim() };
      case 'edit':
        return { text: 'تعديل الصورة', loadingText: 'جاري التعديل...', disabled: !prompt.trim() || !uploadedImage };
      case 'describe':
        return { text: 'إنشاء وصف', loadingText: 'جاري الوصف...', disabled: !uploadedImage };
      default:
        return { text: 'إرسال', loadingText: 'جاري العمل...', disabled: false };
    }
  }, [mode, prompt, uploadedImage]);

  const TabButton = ({ modeName, label }: { modeName: Mode; label: string }) => (
    <button
      onClick={() => resetStateForModeChange(modeName)}
      className={`px-4 py-2 text-sm sm:text-base font-medium rounded-md transition-colors duration-300 ${
        mode === modeName
          ? 'bg-purple-600 text-white'
          : theme === 'dark'
            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            : 'bg-gray-300 text-gray-600 hover:bg-gray-400'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-900'} flex flex-col items-center p-4 sm:p-6 md:p-8 font-sans transition-colors duration-300`}>
      <div className="w-full max-w-4xl relative">
         <div className="absolute top-0 left-0 text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600 opacity-80">
          sin ai
        </div>
        <button
          onClick={toggleTheme}
          className={`absolute top-0 right-0 p-2 rounded-full transition-colors duration-300 ${theme === 'dark' ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-200'}`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
        <header className="text-center mb-6 pt-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-purple-300 to-pink-500">
            الابداع هو اختيارك
          </h1>
        </header>
        
        <div className={`flex justify-center gap-2 sm:gap-4 mb-6 p-2 ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'} rounded-lg`}>
          <TabButton modeName="generate" label="إنشاء صورة" />
          <TabButton modeName="edit" label="تعديل صورة" />
          <TabButton modeName="describe" label="وصف المنتج" />
        </div>

        <main className="flex flex-col lg:flex-row gap-8">
          {/* Controls Section */}
          <div className={`lg:w-1/3 w-full ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} p-6 rounded-2xl shadow-lg border flex flex-col`}>
            <form onSubmit={handleSubmit} className="flex flex-col h-full">
              {(mode !== 'generate') && (
                <div className="mb-4">
                  <label htmlFor="image-upload" className={`text-lg font-semibold mb-3 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} block`}>
                    {mode === 'edit' ? '1. ارفع صورة للتعديل' : 'ارفع صورة المنتج'}
                  </label>
                  <ImageUploader 
                    onImageUpload={handleImageUpload}
                    uploadedImageUrl={uploadedImage?.url ?? null}
                    id="image-upload"
                    theme={theme}
                  />
                </div>
              )}

              {mode !== 'describe' && (
                <div className="flex-grow flex flex-col">
                  <label htmlFor="prompt" className={`text-lg font-semibold mb-3 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    {mode === 'edit' ? '2. صف التعديلات' : 'وصف الصورة'}
                  </label>
                  <textarea
                    id="prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                        mode === 'edit' ? 'مثال: أضف نظارة شمسية على وجه القط' : 
                        'مثال: رائد فضاء يركب حصانًا على المريخ'
                    }
                    className={`w-full flex-grow p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 transition-all duration-300 resize-none text-base ${
                        theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-gray-200'
                        : 'bg-gray-50 border-gray-300 text-gray-800'
                    }`}
                    rows={mode !== 'generate' ? 5 : 8}
                  />
                </div>
              )}
              
              <div className="mt-auto pt-4">
                <button
                  type="submit"
                  disabled={isLoading || buttonConfig.disabled}
                  className={`w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold py-3 px-4 rounded-lg hover:from-purple-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 ${theme === 'dark' ? 'focus:ring-offset-gray-800' : 'focus:ring-offset-white'} focus:ring-pink-500 transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100 flex items-center justify-center`}
                >
                  {isLoading ? (
                    <>
                      <Spinner />
                      <span className="mr-2">{buttonConfig.loadingText}</span>
                    </>
                  ) : (
                    buttonConfig.text
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Display Section */}
          <div className={`lg:w-2/3 w-full ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} p-6 rounded-2xl shadow-lg border flex items-center justify-center aspect-square relative overflow-auto`}>
            {isLoading && (
              <div className="flex flex-col items-center text-gray-400">
                <Spinner large={true} />
                <p className="mt-4 text-lg">
                    يتم الآن تنفيذ طلبك...
                </p>
              </div>
            )}
            {error && <p className="text-red-500 text-center">{error}</p>}
            
            {!isLoading && !error && (() => {
                if (mode === 'describe' && resultDescription) {
                    return (
                      <div className="flex flex-col h-full w-full">
                        {uploadedImage && <img src={uploadedImage.url} alt="Product" className="w-full h-1/2 object-contain rounded-lg mb-4"/>}
                        <div className={`flex-grow ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'} p-4 rounded-lg overflow-y-auto relative`}>
                          <h3 className={`text-lg font-semibold mb-2 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>الوصف المُنشأ:</h3>
                          <p className={`${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} whitespace-pre-wrap`}>{resultDescription}</p>
                          <button onClick={handleCopy} className={`absolute top-2 left-2 p-2 rounded-full transition-colors ${theme === 'dark' ? 'bg-gray-600 hover:bg-gray-500 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`} aria-label="نسخ الوصف">
                              {isCopied ? <span className="text-xs">تم النسخ!</span> : <CopyIcon />}
                          </button>
                        </div>
                      </div>
                    );
                }

                if (resultImageUrl) {
                    return (
                        <div className="relative w-full h-full">
                            <img src={resultImageUrl} alt={prompt} className="w-full h-full object-contain rounded-lg shadow-2xl"/>
                            <button 
                                onClick={handleDownload}
                                className="absolute top-2 left-2 p-2 bg-gray-900 bg-opacity-60 rounded-full hover:bg-opacity-80 transition-all" 
                                aria-label="تنزيل الصورة"
                            >
                                <DownloadIcon />
                            </button>
                        </div>
                    );
                }

                if (uploadedImage?.url) {
                    return <img src={uploadedImage.url} alt="Preview" className="w-full h-full object-contain rounded-lg"/>
                }

                return (
                    <div className="text-center text-gray-500 flex flex-col items-center">
                        <ImageIcon />
                        <h3 className="mt-4 text-xl font-semibold">منطقة العرض</h3>
                        <p>ستظهر نتائجك هنا.</p>
                    </div>
                );
            })()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;