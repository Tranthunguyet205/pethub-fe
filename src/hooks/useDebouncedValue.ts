import { useEffect, useState } from 'react'

/** Trả về `value` sau khi nó ngừng đổi `delay` ms — dùng cho ô tìm kiếm để không gọi API mỗi phím */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
