'use client'

import React from 'react'

interface SimplePaginationProps {
  page: number
  totalPages: number
  total: number
  disabled?: boolean
  onChange: (page: number) => void
}

const buttonClass =
  'px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-slate-700 transition-colors cursor-pointer'

export function SimplePagination({ page, totalPages, total, disabled, onChange }: SimplePaginationProps) {
  const lastPage = Math.max(1, totalPages)

  return (
    <div className="flex items-center justify-between gap-3 pt-4 text-xs text-slate-500">
      <span>
        Trang <strong className="text-slate-800">{page}</strong> / {lastPage} · {total} bản ghi
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled || page <= 1}
          onClick={() => onChange(page - 1)}
          className={buttonClass}
        >
          ‹ Trước
        </button>
        <button
          type="button"
          disabled={disabled || page >= lastPage}
          onClick={() => onChange(page + 1)}
          className={buttonClass}
        >
          Sau ›
        </button>
      </div>
    </div>
  )
}
