import React from 'react';
import { UploadIcon } from './UploadIcon';

interface ImageUploaderProps {
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploadedImageUrl: string | null;
  id: string;
  theme: 'dark' | 'light';
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload, uploadedImageUrl, id, theme }) => {
  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className={`relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
          theme === 'dark'
            ? 'border-gray-600 bg-gray-700 hover:bg-gray-600'
            : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
        }`}
      >
        {uploadedImageUrl ? (
          <img src={uploadedImageUrl} alt="Preview" className="w-full h-full object-contain rounded-lg p-1" />
        ) : (
          <div className={`flex flex-col items-center justify-center pt-5 pb-6 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
            <UploadIcon />
            <p className="mb-2 text-sm text-center">
              <span className="font-semibold">اضغط للرفع</span> أو اسحب وأفلت
            </p>
            <p className="text-xs">PNG, JPG, WEBP</p>
          </div>
        )}
        <input id={id} type="file" className="hidden" onChange={onImageUpload} accept="image/png, image/jpeg, image/webp" />
      </label>
    </div>
  );
};