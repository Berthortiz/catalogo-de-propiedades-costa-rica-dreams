import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Filter from './Filter';
import PropertiesGrid from './PropertiesGrid';
import { useFilters } from '../hooks/useFilter';
import './Products.css';

const SELECTION_IDS_KEY = 'propertySelectionIds';
const SELECTION_MODE_KEY = 'propertySelectionMode';

function readStoredIds() {
  try {
    const raw = localStorage.getItem(SELECTION_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function readStoredMode() {
  try {
    return localStorage.getItem(SELECTION_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function Products() {
  const { filterProducts, products } = useFilters();
  const [searchParams] = useSearchParams();

  const hasSharedIds = searchParams.has('ids');
  const sharedIdList = useMemo(() => {
    if (!hasSharedIds) return [];
    const raw = searchParams.get('ids') || '';
    return raw
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
  }, [hasSharedIds, searchParams]);

  const [selectionMode, setSelectionMode] = useState(readStoredMode);
  const [selectedIds, setSelectedIds] = useState(readStoredIds);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTION_IDS_KEY, JSON.stringify(selectedIds));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [selectedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTION_MODE_KEY, String(selectionMode));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [selectionMode]);

  const displayedProducts = useMemo(() => {
    if (hasSharedIds) {
      const byId = new Map(products.map((p) => [String(p.id), p]));
      return sharedIdList.map((id) => byId.get(id)).filter(Boolean);
    }
    return filterProducts();
  }, [hasSharedIds, products, sharedIdList, filterProducts]);

  const isSelectionActive = !hasSharedIds && selectionMode;

  const handleToggleSelect = (productId) => {
    const idStr = String(productId);
    setSelectedIds((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const shareUrl = useMemo(() => {
    if (selectedIds.length === 0) return '';
    return `${window.location.origin}/products?ids=${encodeURIComponent(selectedIds.join(','))}`;
  }, [selectedIds]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappShareUrl = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(`Hola, te comparto esta selección de propiedades:\n${shareUrl}`)}`
    : '#';

  return (
    <main className={`properties-page Wrapper min-h-96 relative${isSelectionActive ? ' properties-page--selecting' : ''}`}>
      <header className="properties-heading">
        <div>
          <span className="properties-eyebrow">COSTA RICA</span>
          <h1>{hasSharedIds ? 'Selección de propiedades' : 'Propiedades'}</h1>
        </div>
        <span className="properties-count">
          {displayedProducts.length} {displayedProducts.length === 1 ? 'propiedad' : 'propiedades'}
        </span>
      </header>

      {!hasSharedIds && <Filter />}

      <PropertiesGrid
        products={displayedProducts}
        selectionMode={isSelectionActive}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
      />

      {!hasSharedIds && (
        <div className="selection-secret-container">
          <button
            type="button"
            className={`selection-secret-trigger${selectionMode ? ' selection-secret-trigger--active' : ''}`}
            onClick={() => setSelectionMode((prev) => !prev)}
            aria-label={selectionMode ? 'Desactivar modo selección' : 'Activar modo selección'}
            title={selectionMode ? 'Desactivar modo selección' : 'Modo selección'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="6" height="6" rx="1" />
              <path d="m3 17 2 2 4-4" />
              <path d="M13 6h8" />
              <path d="M13 12h8" />
              <path d="M13 18h8" />
            </svg>
          </button>
        </div>
      )}

      {isSelectionActive && (
        <aside className="selection-toolbar" aria-label="Acciones de selección">
          <span className="selection-toolbar__count">
            <strong>{selectedIds.length}</strong>{' '}
            {selectedIds.length === 1 ? 'seleccionada' : 'seleccionadas'}
          </span>

          <div className="selection-toolbar__actions">
            <button
              type="button"
              className="selection-toolbar__btn selection-toolbar__btn--primary"
              onClick={handleCopyLink}
              disabled={selectedIds.length === 0}
            >
              {copied ? '¡Enlace copiado!' : 'Copiar enlace'}
            </button>

            <a
              className={`selection-toolbar__btn selection-toolbar__btn--whatsapp${selectedIds.length === 0 ? ' selection-toolbar__btn--disabled' : ''}`}
              href={whatsappShareUrl}
              target="_blank"
              rel="noreferrer"
              aria-disabled={selectedIds.length === 0}
              onClick={(e) => {
                if (selectedIds.length === 0) e.preventDefault();
              }}
            >
              WhatsApp
            </a>

            {selectedIds.length > 0 && (
              <button
                type="button"
                className="selection-toolbar__btn selection-toolbar__btn--ghost"
                onClick={handleClearSelection}
              >
                Limpiar
              </button>
            )}

            <button
              type="button"
              className="selection-toolbar__btn selection-toolbar__btn--ghost"
              onClick={() => setSelectionMode(false)}
            >
              Salir
            </button>
          </div>
        </aside>
      )}
    </main>
  );
}
