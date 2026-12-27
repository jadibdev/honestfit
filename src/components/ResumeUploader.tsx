'use client';

import { useState, useRef, ChangeEvent, DragEvent } from 'react';

type ResumeUploaderProps = {
    onFileSelect: (file: File) => void;
};

export default function ResumeUploader({ onFileSelect }: ResumeUploaderProps) {
    const [dragActive, setDragActive] = useState(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file: File) => {
        setFileName(file.name);
        onFileSelect(file);
    };

    const onButtonClick = () => {
        inputRef.current?.click();
    };

    return (
        <div className="w-full">
            <label className="block text-sm font-medium text-slate-700 mb-2">
                Upload your resume (PDF or TXT)
            </label>
            {/* Mobile View: Simple Button */}
            <div className="md:hidden">
                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.txt"
                    onChange={handleChange}
                />

                {fileName ? (
                    <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <div className="flex items-center space-x-3 overflow-hidden">
                            <div className="bg-emerald-100 p-2 rounded-lg text-emerald-700 shrink-0">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            </div>
                            <span className="font-medium text-emerald-900 truncate text-sm">{fileName}</span>
                        </div>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setFileName(null);
                                if (inputRef.current) inputRef.current.value = '';
                            }}
                            className="text-slate-400 hover:text-slate-600 p-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                ) : (
                    <div
                        onClick={onButtonClick}
                        className="w-full h-16 bg-white border border-slate-300 rounded-xl flex items-center justify-center space-x-2 active:bg-slate-50 transition-colors cursor-pointer shadow-sm"
                    >
                        <svg className="w-5 h-5 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        <span className="font-semibold text-slate-700">Select Resume PDF</span>
                    </div>
                )}
            </div>

            {/* Desktop View: Drag & Drop */}
            <div
                className={`hidden md:flex relative flex-col items-center justify-center w-full h-32 rounded-xl border-2 border-dashed transition-colors ${dragActive
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                    }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.txt"
                    onChange={handleChange}
                />

                {fileName ? (
                    <div className="flex items-center space-x-2 text-emerald-700">
                        <svg
                            className="w-6 h-6"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                        <span className="font-medium truncate max-w-[200px]">{fileName}</span>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setFileName(null);
                                if (inputRef.current) inputRef.current.value = '';
                            }}
                            className="text-slate-400 hover:text-slate-600"
                        >
                            Change
                        </button>
                    </div>
                ) : (
                    <div className="text-center cursor-pointer" onClick={onButtonClick}>
                        <p className="text-sm text-slate-600">
                            <span className="font-semibold text-emerald-700">Click to upload</span>{' '}
                            or drag and drop
                        </p>
                        <p className="text-xs text-slate-500 mt-1">PDF or TXT (max 5MB)</p>
                    </div>
                )}
            </div>
        </div>
    );
}
