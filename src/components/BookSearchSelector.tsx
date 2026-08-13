import React, { useState, useEffect, useRef } from "react";
import { Search, BookOpen, Check, ChevronDown, X, AlertCircle } from "lucide-react";
import { Book } from "../types";

interface BookSearchSelectorProps {
  books: Book[];
  selectedBookId: string;
  onSelect: (bookId: string) => void;
  label?: string;
  placeholder?: string;
}

export default function BookSearchSelector({
  books,
  selectedBookId,
  onSelect,
  label = "1. Choose Catalogue Book Title",
  placeholder = "Search title, author, ISBN, or category...",
}: BookSearchSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedBook = books.find((b) => b.id === selectedBookId);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredBooks = books.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      (b.isbn && b.isbn.toLowerCase().includes(q)) ||
      (b.category && b.category.toLowerCase().includes(q))
    );
  });

  const handleSelect = (book: Book) => {
    onSelect(book.id);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="space-y-1.5 font-sans relative w-full">
      {label && (
        <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-1">
          {label}
        </label>
      )}

      {/* Currently Selected Book Badge / View */}
      {selectedBook ? (
        <div className="flex items-center justify-between bg-emerald-50/90 border border-emerald-300 rounded-xl p-2.5 transition-all">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-3xs">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-emerald-950 truncate">{selectedBook.title}</h4>
              <p className="text-[11px] text-emerald-700 truncate">
                by {selectedBook.author} • <span className="font-semibold">{selectedBook.availableCopies} available</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelect("");
              setSearchQuery("");
              setIsOpen(true);
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
            title="Clear & Search Again"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Search Bar & Trigger */
        <div className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder={placeholder}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isOpen) setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              className="w-full bg-slate-50 pl-9 pr-9 py-2.5 text-xs font-semibold text-slate-800 rounded-xl border border-slate-200 shadow-3xs outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-all placeholder:text-slate-400 placeholder:font-normal"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-md"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-md"
              >
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
              </button>
            )}
          </div>

          {/* Results Dropdown */}
          {isOpen && (
            <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
              {filteredBooks.length > 0 ? (
                filteredBooks.map((bk) => (
                  <button
                    key={bk.id}
                    type="button"
                    onClick={() => handleSelect(bk)}
                    className="w-full text-left p-2.5 hover:bg-emerald-50/70 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 truncate">
                          {bk.title}
                        </span>
                        {bk.category && (
                          <span className="text-[9px] font-mono uppercase bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-semibold shrink-0">
                            {bk.category}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        Author: {bk.author} {bk.isbn ? `• ISBN: ${bk.isbn}` : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-extrabold ${
                          bk.availableCopies > 0
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {bk.availableCopies > 0 ? `${bk.availableCopies} Copies` : "Out of Stock"}
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-4 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <span>No matching book titles found in catalogue.</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
