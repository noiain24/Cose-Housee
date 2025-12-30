
import { useState, FC } from 'react';
import { generateMenuImage } from '../services/geminiService';
import { ImageSize } from '../types';
import { Loader2, Wand2, Image as ImageIcon, Sparkles, Camera } from 'lucide-react';

interface ImageGeneratorProps {
  onImageGenerated: (base64: string) => void;
}

const ImageGenerator: FC<ImageGeneratorProps> = ({ onImageGenerated }) => {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<ImageSize>(ImageSize.SIZE_1K);
  const [loading, setLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const base64 = await generateMenuImage(prompt, size);
      if (base64) {
        setGeneratedImage(base64);
      } else {
        setError("ไม่สามารถสร้างรูปภาพได้ โปรดลองใหม่อีกครั้ง");
      }
    } catch (err) {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-xl border border-indigo-50 relative overflow-hidden font-kanit">
      {/* Background decoration */}
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full blur-3xl -z-10 opacity-60"></div>
      <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-gradient-to-tr from-orange-100 to-pink-100 rounded-full blur-3xl -z-10 opacity-60"></div>

      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 rotate-3">
             <Camera size={32} />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-800">สตูดิโอถ่ายภาพ AI 📸</h3>
          <p className="text-gray-500 text-sm">เนรมิตภาพเมนูอาหารสวยๆ ระดับมืออาชีพ</p>
        </div>
      </div>
      
      <div className="space-y-6">
        <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-100 hover:border-indigo-100 transition-colors">
          <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
            <Sparkles size={16} className="text-yellow-500"/>
            อยากได้ภาพแบบไหน บอกมาได้เลย
          </label>
          <div className="relative group">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="ตัวอย่าง: ข้าวกะเพราหมูสับไข่ดาวลาวา เยิ้มๆ จัดจานสวยงามบนโต๊ะไม้ แสงธรรมชาติ ถ่ายแบบ Food Photography ความละเอียดสูง..."
              className="w-full p-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 outline-none resize-none h-36 text-sm transition-all shadow-sm group-hover:shadow-md"
            />
            <div className="absolute bottom-3 right-3 text-indigo-300 pointer-events-none">
                <Wand2 size={18} />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-3">เลือกความละเอียด</label>
          <div className="grid grid-cols-3 gap-3">
            {Object.values(ImageSize).map((s) => (
              <button
                key={s}
                onClick={() => setSize(s)}
                className={`py-3 px-4 rounded-xl text-sm font-bold border-2 transition-all duration-200 flex flex-col items-center gap-1 ${
                  size === s
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md scale-105'
                    : 'border-transparent bg-gray-100 text-gray-500 hover:bg-gray-200 hover:scale-105'
                }`}
              >
                <span className="text-lg">{s}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !prompt}
          className="w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-200 hover:shadow-indigo-300 hover:-translate-y-1 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex justify-center items-center gap-3 relative overflow-hidden group"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={24} />
              กำลังร่ายเวทมนตร์...
            </>
          ) : (
            <>
              <span className="relative z-10 flex items-center gap-2">
                  <Sparkles size={20} className="animate-pulse" />
                  เสกรูปภาพเลย!
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </>
          )}
        </button>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100 flex items-center gap-2 animate-in fade-in">
             <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
             {error}
          </div>
        )}

        {generatedImage && (
          <div className="mt-8 space-y-4 animate-in zoom-in-95 duration-500">
            <div className="text-center mb-2">
                <span className="bg-green-100 text-green-700 px-4 py-1.5 rounded-full text-sm font-bold shadow-sm inline-flex items-center gap-2">
                  <span className="text-lg">✨</span> สร้างสำเร็จแล้ว
                </span>
            </div>
            <div className="relative group rounded-2xl overflow-hidden border-4 border-white shadow-2xl ring-1 ring-gray-100 bg-gray-100 aspect-square">
              <img src={generatedImage} alt="Generated" className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center p-6">
                 <p className="text-white font-medium text-sm">รูปภาพจาก AI</p>
              </div>
            </div>
            
            <button
              onClick={() => onImageGenerated(generatedImage)}
              className="w-full bg-gray-900 hover:bg-black text-white py-4 rounded-xl font-bold transition-all flex justify-center items-center gap-2 hover:-translate-y-1 shadow-lg"
            >
              <ImageIcon size={20} />
              ใช้รูปนี้กับเมนู
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageGenerator;
