/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Upload, FileCode, CheckCircle, Smartphone } from "lucide-react";
import { translations, Language } from "../translations";

interface ClientFormProps {
  onSuccess: (orderId: string, clientName: string) => void;
  lang?: Language;
}

export default function ClientForm({ onSuccess, lang = "en" }: ClientFormProps) {
  const t = translations[lang];

  const [clientName, setClientName] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [serviceType, setServiceType] = useState("Standard Document Printing");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.size > 50 * 1024 * 1024) {
        setError(t.clientForm.errorSize);
        return;
      }
      setFile(droppedFile);
      setError("");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 50 * 1024 * 1024) {
        setError(t.clientForm.errorSize);
        return;
      }
      setFile(selectedFile);
      setError("");
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!clientName.trim()) {
      setError(t.clientForm.errorName);
      return;
    }
    if (!clientContact.trim()) {
      setError(t.clientForm.errorContact);
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("clientName", clientName.trim());
      formData.append("clientContact", clientContact.trim());
      formData.append("serviceType", serviceType);
      formData.append("description", description.trim());
      
      if (file) {
        formData.append("file", file);
      }

      const response = await fetch("/api/client/orders", {
        method: "POST",
        body: formData, // Auto sets headers for multipart
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit request");
      }

      // Reset form
      setClientName("");
      setClientContact("");
      setServiceType("Standard Document Printing");
      setDescription("");
      setFile(null);

      // Trigger standard callback
      onSuccess(data.order.id, data.order.clientName);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please check your network and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      id="client-form-card"
      className="glass-card rounded-3xl p-6 md:p-8 shadow-xl"
    >
      <div className="mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight uppercase flex items-center gap-2">
          {lang === "ar" ? (
            <span>طلب عمل <span className="text-yellow-400">جديد للمحل</span></span>
          ) : lang === "fr" ? (
            <span>Nouvelle <span className="text-yellow-400">Demande de Commande</span></span>
          ) : (
            <span>New <span className="text-yellow-400">Order Request</span></span>
          )}
        </h2>
        <p className="text-zinc-400 text-xs md:text-sm mt-1">
          {t.clientForm.subtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              {t.clientForm.fullName} <span className="text-yellow-400">*</span>
            </label>
            <input
              id="client-name-input"
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 text-sm text-white placeholder-zinc-650 focus:border-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-400 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              {t.clientForm.phone} <span className="text-yellow-400">*</span>
            </label>
            <input
              id="client-contact-input"
              type="text"
              required
              value={clientContact}
              onChange={(e) => setClientContact(e.target.value)}
              placeholder="e.g. +1 555-0199 or WhatsApp"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 text-sm text-white placeholder-zinc-650 focus:border-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-400 transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            {t.clientForm.serviceLabel} <span className="text-yellow-400">*</span>
          </label>
          <select
            id="service-select"
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 text-sm text-white focus:border-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-400 transition-colors"
          >
            <option value="Standard Document Printing" className="bg-zinc-950 text-white">🖨️ {lang === 'ar' ? 'طباعة مستندات عادية وملونة (A4)' : lang === 'fr' ? 'Impression Standard (A4 / Couleur / Noir & Blanc)' : 'Standard Document Printing (A4 / Color / Black-White)'}</option>
            <option value="Design Modification" className="bg-zinc-950 text-white">🎨 {lang === 'ar' ? 'تعديل وتصميم جرافيك احترافي' : lang === 'fr' ? 'Édition & Modification de Design' : 'Design Editing & Modification'}</option>
            <option value="Custom Business Card or Flyer" className="bg-zinc-950 text-white">📇 {lang === 'ar' ? 'كروت شخصية، بوسترات ومنشورات دعائية' : lang === 'fr' ? 'Cartes de Visite, Affiches & Flyers' : 'Business Cards, Posters & Flyers'}</option>
            <option value="Photo Enhancement" className="bg-zinc-950 text-white">📷 {lang === 'ar' ? 'طباعة صور فوتوغرافية وتجهيز الإطارات' : lang === 'fr' ? 'Tirage Photo & Support Cadre' : 'Photo Print & Frame Setup'}</option>
            <option value="Special Custom Request" className="bg-zinc-950 text-white">⭐ {lang === 'ar' ? 'طلب تصميم أو طباعة بمواصفات خاصة' : lang === 'fr' ? 'Création Personnalisée Spéciale' : 'Special Custom Craft'}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            {t.clientForm.instructions}
          </label>
          <textarea
            id="description-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.clientForm.instructionsPlh}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5 text-sm text-white placeholder-zinc-650 focus:border-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-400 transition-colors resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            {t.clientForm.deliveryLabel}
          </label>
          
          <div
            id="file-drop-zone"
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={triggerFileSelect}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-150 ${
              dragActive 
                ? "border-yellow-400 bg-yellow-400/5" 
                : file 
                  ? "border-emerald-500 bg-emerald-500/5" 
                  : "border-zinc-800 hover:border-zinc-700 bg-zinc-900/10"
            }`}
          >
            <input
              id="file-element-input"
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              className="hidden"
            />
            
            {file ? (
              <div className="space-y-2 pointer-events-none">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <FileCode className="h-6 w-6" />
                </div>
                <div className="text-sm font-semibold text-white truncate max-w-[280px]">
                  {file.name}
                </div>
                <div className="text-xs text-zinc-400">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • {t.clientForm.readyToUpload}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  className="text-xs text-red-400 underline mt-2 hover:text-red-300 pointer-events-auto"
                >
                  {t.clientForm.removeFile}
                </button>
              </div>
            ) : (
              <div className="space-y-2 pointer-events-none">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-400/10 text-yellow-500">
                  <Upload className="h-6 w-6" />
                </div>
                <div className="text-sm font-semibold text-white">
                  <span className="text-yellow-400">{t.clientForm.clickSelect}</span>{t.clientForm.dragDrop}
                </div>
                <p className="text-xs text-zinc-500">
                  {t.clientForm.fileTypeHint}
                </p>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-950/40 border border-red-900/35 p-3.5 text-xs text-red-400">
            ⚠️ {error}
          </div>
        )}

        <button
          id="submit-order-btn"
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 p-4 font-black uppercase tracking-wider text-black hover:bg-yellow-350 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {t.clientForm.btnLoading}
            </>
          ) : (
            <>
              {t.clientForm.btnSubmit}
            </>
          )}
        </button>
      </form>
    </div>
  );
}
