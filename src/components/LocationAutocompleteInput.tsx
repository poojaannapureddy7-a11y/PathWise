import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, Clock, Heart, X, Loader2, AlertCircle } from 'lucide-react';
import { Place } from '../utils/types.ts';
import { searchLocationsWithStatus } from '../services/geocodingService.ts';

interface LocationAutocompleteInputProps {
  value: string;
  selectedPlace: Place | null;
  onQueryChange: (val: string) => void;
  onSelectPlace: (place: Place) => void;
  onClear?: () => void;
  placeholder: string;
  ariaLabel: string;
  dotColorClass?: string;
  dotRingClass?: string;
  focusBorderClass?: string;
  iconAccentClass?: string;
  errorHighlight?: boolean;
  recentPlaces?: Place[];
  onRemoveRecent?: (place: Place) => void;
  onClearRecent?: () => void;
  isFavourite?: boolean;
  onToggleFavourite?: () => void;
  pickModeActive?: boolean;
  onTogglePickMode?: () => void;
  pickActiveClass?: string;
  pickIdleHoverClass?: string;
  inputContainerClassName?: string;
}

interface DropdownRect {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
  maxHeight: number;
}

export const LocationAutocompleteInput: React.FC<LocationAutocompleteInputProps> = ({
  value,
  selectedPlace,
  onQueryChange,
  onSelectPlace,
  onClear,
  placeholder,
  ariaLabel,
  dotColorClass = 'bg-cyan-400',
  dotRingClass = 'ring-4 ring-cyan-400/20',
  focusBorderClass = 'focus-within:border-cyan-400/80',
  iconAccentClass = 'text-cyan-400',
  errorHighlight = false,
  recentPlaces = [],
  onRemoveRecent,
  onClearRecent,
  isFavourite = false,
  onToggleFavourite,
  pickModeActive = false,
  onTogglePickMode,
  pickActiveClass = 'bg-cyan-500 text-slate-950 shadow',
  pickIdleHoverClass = 'text-slate-400 hover:text-cyan-400 hover:bg-white/5',
  inputContainerClassName = 'px-3 py-2 bg-slate-900/65 rounded-xl border',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchedEmpty, setSearchedEmpty] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [dropdownRect, setDropdownRect] = useState<DropdownRect | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isMatchedSelected = Boolean(selectedPlace && value.trim() === selectedPlace.name.trim());
  const shouldShowRecents =
    isOpen && recentPlaces.length > 0 && (!value.trim() || isMatchedSelected);

  const visibleItems: Place[] = shouldShowRecents
    ? recentPlaces.slice(0, 8)
    : suggestions;

  const hasDropdownContent =
    isOpen &&
    (shouldShowRecents ||
      isLoading ||
      suggestions.length > 0 ||
      searchedEmpty ||
      Boolean(searchError));

  const updatePosition = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(140, Math.min(280, openUpward ? spaceAbove : spaceBelow));
    setDropdownRect({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)),
      width: Math.min(rect.width, window.innerWidth - 16),
      openUpward,
      maxHeight,
    });
  }, []);

  useEffect(() => {
    if (!hasDropdownContent) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [hasDropdownContent, updatePosition]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
      setHighlightedIndex(-1);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!isOpen || !value.trim() || isMatchedSelected) {
      setSuggestions([]);
      setIsLoading(false);
      setSearchError(null);
      setSearchedEmpty(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchLocationsWithStatus(value);
        if (cancelled) return;
        setSuggestions(res.places);
        setSearchError(res.error || null);
        setSearchedEmpty(res.places.length === 0 && value.trim().length >= 2);
        setHighlightedIndex(-1);
      } catch {
        if (cancelled) return;
        setSuggestions([]);
        setSearchError('Unable to fetch locations right now.');
        setSearchedEmpty(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value, isOpen, isMatchedSelected]);

  const selectItem = (place: Place) => {
    onSelectPlace(place);
    setSuggestions([]);
    setSearchedEmpty(false);
    setSearchError(null);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
      return;
    }
    if (e.key === 'ArrowDown') {
      if (!isOpen) setIsOpen(true);
      if (visibleItems.length === 0) return;
      e.preventDefault();
      setHighlightedIndex(prev => (prev + 1) % visibleItems.length);
    } else if (e.key === 'ArrowUp') {
      if (visibleItems.length === 0) return;
      e.preventDefault();
      setHighlightedIndex(prev => (prev <= 0 ? visibleItems.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && isOpen) {
      if (highlightedIndex >= 0 && visibleItems[highlightedIndex]) {
        e.preventDefault();
        selectItem(visibleItems[highlightedIndex]);
      } else if (!shouldShowRecents && suggestions.length > 0 && !isMatchedSelected) {
        e.preventDefault();
        selectItem(suggestions[0]);
      }
    }
  };

  const dropdownNode =
    hasDropdownContent && dropdownRect && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: dropdownRect.openUpward ? undefined : dropdownRect.top,
              bottom: dropdownRect.openUpward
                ? window.innerHeight - dropdownRect.top
                : undefined,
              left: dropdownRect.left,
              width: dropdownRect.width,
              maxHeight: dropdownRect.maxHeight,
              zIndex: 9999,
            }}
            className="glass-dropdown rounded-xl p-1.5 shadow-2xl overflow-y-auto"
          >
            {shouldShowRecents ? (
              <>
                <div className="flex items-center justify-between px-2 py-1 border-b border-white/10 mb-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    Recent Destinations ({visibleItems.length})
                  </span>
                  {onClearRecent && (
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={onClearRecent}
                      className="text-[10px] font-semibold text-red-300 hover:text-red-200 px-1.5 py-0.5 rounded hover:bg-red-500/15 transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                {visibleItems.map((p, idx) => (
                  <div
                    key={`${p.id}-${p.name}-${idx}`}
                    className={`flex items-center gap-1.5 rounded-lg pr-1.5 transition-colors ${
                      idx === highlightedIndex ? 'bg-blue-600/35' : 'hover:bg-blue-600/20'
                    }`}
                  >
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => selectItem(p)}
                      className="flex-1 text-left p-2 flex items-start gap-2 min-w-0"
                    >
                      <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-xs text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{p.address}</div>
                      </div>
                    </button>
                    {onRemoveRecent && (
                      <button
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={e => {
                          e.stopPropagation();
                          onRemoveRecent(p);
                        }}
                        title="Delete from recent searches"
                        aria-label={`Remove ${p.name} from recent searches`}
                        className="p-1 rounded-md text-slate-500 hover:text-red-300 hover:bg-red-500/15 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <>
                {isLoading && suggestions.length === 0 && (
                  <div className="p-2.5 flex items-center gap-2 text-[11px] text-cyan-300">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Searching Bengaluru locations...</span>
                  </div>
                )}

                {suggestions.map((p, idx) => (
                  <button
                    key={`${p.id}-${idx}`}
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => selectItem(p)}
                    className={`w-full text-left p-2.5 rounded-lg flex items-start gap-2.5 transition-colors ${
                      idx === highlightedIndex ? 'bg-blue-600/35' : 'hover:bg-blue-600/20'
                    }`}
                  >
                    <MapPin className={`w-4 h-4 ${iconAccentClass} shrink-0 mt-0.5`} />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-xs text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{p.address}</div>
                    </div>
                  </button>
                ))}

                {!isLoading && (searchedEmpty || searchError) && suggestions.length === 0 && (
                  <div className="p-2.5 text-[11px] text-slate-300 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      {searchError ||
                        `No matching locations found for "${value}". Try a Bengaluru landmark or click Pick on map.`}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-2 transition-all ${inputContainerClassName} ${
          errorHighlight ? 'border-amber-400/70' : `border-white/10 ${focusBorderClass}`
        }`}
      >
        <span className={`w-2.5 h-2.5 rounded-full ${dotColorClass} ${dotRingClass} shrink-0`} />
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={e => {
            onQueryChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            updatePosition();
          }}
          onKeyDown={handleKeyDown}
          className="bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none w-full min-w-0"
        />

        {isLoading && <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />}

        {selectedPlace && onToggleFavourite && (
          <button
            type="button"
            onClick={onToggleFavourite}
            title={isFavourite ? 'Remove from Favourites' : 'Save to Favourites'}
            className={`p-0.5 transition-colors shrink-0 ${
              isFavourite ? 'text-rose-400' : 'text-slate-400 hover:text-rose-300'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavourite ? 'fill-rose-400' : ''}`} />
          </button>
        )}

        {value && onClear && (
          <button
            type="button"
            aria-label={`Clear ${ariaLabel}`}
            onClick={() => {
              onClear();
              setSuggestions([]);
              setSearchedEmpty(false);
              setSearchError(null);
              setIsOpen(true);
            }}
            className="text-slate-400 hover:text-white p-0.5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {onTogglePickMode && (
          <button
            type="button"
            onClick={onTogglePickMode}
            title="Select directly on map"
            className={`p-1 rounded-md text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 ${
              pickModeActive ? pickActiveClass : pickIdleHoverClass
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="text-[10px]">Pick</span>
          </button>
        )}
      </div>

      {dropdownNode}
    </div>
  );
};
