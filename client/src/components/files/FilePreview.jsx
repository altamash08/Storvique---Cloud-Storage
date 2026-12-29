import React, { useEffect, useState } from 'react'
import api from '../../config/api';
import { DownloadIcon, FileTextIcon, Loader2Icon, XIcon } from 'lucide-react';
import { formatBytes } from '../../assets/assets';

const FilePreview = ({file, onClose}) => {
    const [previewUrl, setPreviewUrl] = useState(null)
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(()=>{
        if(!file) return;

        let isMounted = true;
        setIsLoading(true);
        setError(null);

        api.get(`/api/files/${file.id}/preview`)
        .then(({data})=>{
            if(isMounted) setPreviewUrl(data.url);
        })
        .catch((err)=>{
            if(isMounted) {
               const message = err.response?.data?.error;
               setError(typeof message === "string" ? message : "Failed to load file preview.");
           }
        })
        .finally(()=>{
            if(isMounted) setIsLoading(false)
        })

        return ()=>{
            isMounted = false;
        }
    },[file])

    if(!file) return null;

    const mime = file.mime_type || "";
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black animate-fade-in">

         {/* Modal Box */}
        <div onClick={(e)=> e.stopPropagation()} className="w-full max-w-4xl bg-white border-4 border-black flex flex-col max-h-[92vh] overflow-hidden animate-slide-up">
            {/* Top Bar */}
            <div className="flex items-center justify-between px-6 py-5 bg-black text-white border-b-4 border-black">
                <div className="flex items-center gap-3 min-w-0 pr-4">
                    <FileTextIcon className="size-5 text-[var(--brutalist-accent)]"/>
                    <div>
                        <h3 className="text-base font-bold uppercase tracking-wide truncate">{file.name}</h3>
                    </div>
                </div>
                <button onClick={onClose} className="border-2 bg-white hover:bg-black hover:text-white transition-colors p-2 flex items-center justify-center">
                    <XIcon className="size-5" />
                </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto border-b-4 border-black">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                        <Loader2Icon className="size-12 animate-spin text-[var(--brutalist-accent)]"/>
                        <p className="text-sm font-bold uppercase tracking-wide">Loading preview...</p>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                        <FileTextIcon className="size-12 text-red-600"/>
                        <p className="text-sm font-medium text-red-600 uppercase tracking-wide">{error}</p>
                        <div className="flex gap-3 mt-4">
                            <a
                                href={previewUrl}
                                download={file.name}
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--brutalist-accent)] text-black font-bold uppercase tracking-wide border-2 border-black hover:bg-orange-700 transition"
                            >
                                <DownloadIcon className="size-4"/>
                                Download
                            </a>
                        </div>
                    </div>
                ) : (
                    <div className="border-2 border-black bg-gray-50 p-4 flex items-center justify-center min-h-[400px]">
                        <img
                            src={previewUrl}
                            alt={file.name}
                            className="max-h-[70vh] max-w-full object-contain"
                        />
                    </div>
                )}
            </div>

            {/* Footer */}
            {previewUrl && !error && (
                <div className="px-6 py-4 border-t-4 border-black bg-gray-50 flex items-center justify-end gap-3">
                    <a
                        href={previewUrl}
                        download={file.name}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--brutalist-accent)] text-black font-bold uppercase tracking-wide border-2 border-black hover:bg-orange-700 transition"
                    >
                        <DownloadIcon className="size-4"/>
                        Download
                    </a>
                </div>
            )}
        </div>
    </div>
  )
}

export default FilePreview
