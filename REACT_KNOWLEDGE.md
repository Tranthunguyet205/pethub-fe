# Kiến thức React cần biết để làm dự án PetHub (React)

> Tài liệu học tập + tra cứu cho `pethub-app-react` (Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 + TanStack Query v5).
> Mỗi phần gồm **(1) kiến thức nền** → **(2) dự án đã áp dụng ở đâu**, trích dẫn file thật trong repo.

---

## 0. Bản đồ công nghệ của dự án

| Lớp | Công nghệ | File cấu hình |
|---|---|---|
| Framework | Next.js 16.4.6 (App Router) | `next.config.ts` |
| UI library | React 19.3 | — |
| Ngôn ngữ | TypeScript 5 (`strict: true`) | `tsconfig.json` |
| CSS | Tailwind CSS v4 (CSS-first, không có `tailwind.config.ts`) | `src/app/globals.css` |
| Server state | TanStack Query v5 | `src/providers/QueryProvider.tsx` |
| Client state | React Context + `useState` | `src/context/AuthContext.tsx` |
| Lưu phiên | `js-cookie` | `src/utils/cookies.ts` |
| HTTP | `fetch` thuần, bọc lại thành `pethubFetch` | `src/utils/api.ts` |
| Icon | Font Awesome 6 (CDN) + `lucide-react` | `src/app/layout.tsx` |

**Nguyên tắc kiến trúc:** `page/component` → `hooks/use*Queries` → `services/*.service.ts` → `pethubFetch` → API NestJS.
Không component nào gọi `fetch` trực tiếp.

---

# PHẦN I — KIẾN THỨC REACT NỀN TẢNG

## 1. JSX

JSX là cú pháp viết HTML trong JavaScript, được compile thành `React.createElement`.

Khác HTML ở các điểm bắt buộc phải nhớ:

| HTML | JSX | Lý do |
|---|---|---|
| `class="..."` | `className="..."` | `class` là từ khóa JS |
| `for="..."` | `htmlFor="..."` | `for` là từ khóa JS |
| `onclick="f()"` | `onClick={f}` | camelCase, truyền *tham chiếu hàm* |
| `style="color:red"` | `style={{ color: 'red' }}` | object, key camelCase |
| `<br>` | `<br />` | mọi thẻ phải đóng |

```tsx
// Nhúng biểu thức bằng {}
<p className="text-xs">{user.email}</p>
<div className={`px-3 ${isActive ? 'bg-brand-50' : 'bg-white'}`} />
```

Một component chỉ trả về **một** node gốc → dùng Fragment `<>...</>` khi không muốn thêm thẻ bọc.

**Đã áp dụng:** `RoleGuard.tsx` trả `return <>{children}</>` để không chèn `<div>` rác vào DOM.

---

## 2. Component & Props

Component = hàm nhận `props`, trả JSX. Tên **phải viết hoa chữ đầu**.

```tsx
interface StatusBadgeProps {
  status: BookingStatus
  size?: 'sm' | 'md'      // ? = optional
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  return <span>{status}</span>
}
```

- Props là **read-only** — không bao giờ `props.x = y`.
- `children` là prop đặc biệt chứa nội dung bên trong thẻ: `{ children }: { children: React.ReactNode }`.
- Truyền callback xuống con để con "báo lên" cha (one-way data flow + callback up).

**Đã áp dụng:**
- `components/layout/OwnerShell.tsx` — nhận `children`, dựng sidebar + header.
- `components/admin/UserEditModal.tsx` — props `{ isOpen, user, onClose, onSuccess, onDelete }`: cha giữ state, con chỉ phát event lên. Đây là pattern modal chuẩn của dự án.
- `components/pets/PetFormFields.tsx` — tách field dùng chung cho cả trang tạo mới và trang sửa.

### So sánh Vue → React (cho người từ `pethub-app/`)

| Vue 3 | React |
|---|---|
| `defineProps<{...}>()` | tham số hàm + interface |
| `defineEmits(['close'])` + `emit('close')` | prop `onClose: () => void` rồi gọi `onClose()` |
| `<slot />` | `{children}` |
| `v-if` | `{cond && <X />}` hoặc `if (...) return null` |
| `v-for` | `{arr.map(x => <X key={x.id} />)}` |
| `v-model` | `value={x}` + `onChange={e => setX(e.target.value)}` |
| `computed()` | `useMemo()` |
| `watch()` | `useEffect()` |
| `ref()/reactive()` | `useState()` |

---

## 3. `useState` — state cục bộ

```tsx
const [page, setPage] = useState(1)
const [user, setUser] = useState<User | null>(null)   // cần generic khi giá trị đầu là null
```

Luật bắt buộc nhớ:

1. **Immutable** — không sửa trực tiếp object/array trong state:
   ```tsx
   setUser({ ...user, fullName: 'A' })        // ✅
   setList([...list, item])                   // ✅
   user.fullName = 'A'; setUser(user)         // ❌ React không re-render
   ```
2. **setState là async (batched)** — đọc lại biến ngay sau khi set vẫn ra giá trị cũ. Cần giá trị mới → dùng updater function:
   ```tsx
   setPage(p => p + 1)
   ```
3. **Đặt state ở mức thấp nhất có thể** — state càng gần component dùng nó thì càng ít re-render.

**Đã áp dụng:** `src/app/admin/users/page.tsx` giữ cả bộ state của trang danh sách:
```tsx
const [page, setPage] = useState(1)
const [limit, setLimit] = useState(10)
const [searchQuery, setSearchQuery] = useState('')
const [selectedRoleFilter, setSelectedRoleFilter] = useState<'ALL' | UserRole>('ALL')
// state mở/đóng từng modal + bản ghi đang chọn
const [isEditOpen, setIsEditOpen] = useState(false)
const [selectedUser, setSelectedUser] = useState<User | null>(null)
```
Toàn repo dùng `useState` **176 lần** — là hook được dùng nhiều nhất.

---

## 4. Controlled form (thay cho `v-model`)

React không có two-way binding. Input "controlled" = `value` lấy từ state + `onChange` ghi vào state.

```tsx
const [email, setEmail] = useState('')

<input value={email} onChange={e => setEmail(e.target.value)} />
```

Với `<form>` phải chặn reload trang:
```tsx
const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault()
  ...
}
<form onSubmit={handleSubmit}>
```

**Đã áp dụng:** `src/app/login/page.tsx` (`email`, `password`, `errorMessage`), và `UserEditModal.tsx` dùng **một `useState` cho mỗi field** (`fullName`, `phoneNumber`, `role`, `specialty`) thay vì một object form — dễ đọc, đổi 1 field không clone cả object.

---

## 5. Render danh sách & `key`

```tsx
{userList.map(u => (
  <tr key={u.id}>...</tr>
))}
```

`key` phải **ổn định và duy nhất** (ID từ server), **không dùng index** nếu danh sách có thể sắp xếp/xóa/chèn — React sẽ gán sai state cho sai hàng.

**Đã áp dụng:** `OwnerShell.tsx` dùng `key={item.route}`; `admin/users/page.tsx` dùng `key={u.id}`.

---

## 6. Render có điều kiện

```tsx
{errorMessage && <div className="...">{errorMessage}</div>}      // hiện khi có lỗi
{role === 'STAFF' && <SpecialtyFields />}                        // field theo vai trò
{avatarPreview ? <img src={avatarPreview} /> : <span>👤</span>}  // 2 nhánh
if (!isOpen || !user) return null                                // early return
```

⚠️ **Bẫy:** `{count && <X />}` sẽ in ra số `0` khi `count === 0`. Luôn ép boolean: `{count > 0 && <X />}` hoặc `{!!count && ...}`.

**Đã áp dụng:** `UserEditModal.tsx` — `if (!isOpen || !user) return null` (early return để không render modal đóng), khối `{role === 'STAFF' && ...}` hiện ô chuyên môn, và `{updateUserMutation.isPending && <span className="animate-spin">⏳</span>}` cho spinner nút Lưu.

---

## 7. `useEffect` — side effect & đồng bộ

```tsx
useEffect(() => {
  // chạy sau khi render
  return () => { /* cleanup */ }
}, [deps])
```

- `[]` → chạy một lần sau mount.
- `[a, b]` → chạy lại khi `a` hoặc `b` đổi.
- Không có mảng deps → chạy mỗi lần render (gần như luôn là bug).

**Dùng `useEffect` cho:** đọc cookie/localStorage, điều hướng theo điều kiện, timer, subscribe, sync prop → state.
**KHÔNG dùng cho:** tính toán dẫn xuất từ state (dùng `useMemo`), gọi API lấy dữ liệu (dùng TanStack Query).

**Đã áp dụng (3 ca tiêu biểu):**

1. Khôi phục phiên đăng nhập một lần khi mount — `AuthContext.tsx`:
   ```tsx
   useEffect(() => {
     const savedUser = cookieStorage.getUser()
     const savedToken = cookieStorage.getAccessToken()
     if (savedUser && savedToken) { setUser(savedUser); setAccessToken(savedToken) }
     setIsLoading(false)
   }, [])
   ```
2. Điều hướng khi không đủ quyền — `RoleGuard.tsx`:
   ```tsx
   useEffect(() => {
     if (!isLoading && !allowed) router.replace('/login')
   }, [isLoading, allowed, router])
   ```
   (Điều hướng phải nằm trong effect, không được gọi `router.replace()` ngay trong thân render.)
3. Sync prop → state khi modal mở — `UserEditModal.tsx`:
   ```tsx
   useEffect(() => {
     if (isOpen && user) { setFullName(user.fullName || ''); ... }
   }, [isOpen, user])
   ```
   Nạp lại form mỗi lần mở modal với bản ghi khác. Không có effect này thì modal hiện dữ liệu của user mở lần trước.

---

## 8. `useMemo` — giá trị dẫn xuất (tương đương `computed`)

```tsx
const value = useMemo(() => expensiveCalc(a, b), [a, b])
```

Chỉ tính lại khi dependency đổi. Trong dự án `useMemo` được dùng **64 lần** — chủ yếu cho 2 mục đích:

1. **Ổn định object làm query key** (quan trọng nhất):
   ```tsx
   // admin/users/page.tsx
   const queryParams = useMemo<UserQueryParams>(() => ({
     page, limit,
     role: selectedRoleFilter === 'ALL' ? undefined : selectedRoleFilter,
     search: searchQuery.trim() || undefined,
   }), [page, limit, selectedRoleFilter, searchQuery])

   const { data: response, isLoading } = useUsers(queryParams)
   ```
   Nếu không memo, mỗi render sinh object mới → query key mới → TanStack Query refetch vô tận.

2. **Dữ liệu dẫn xuất từ response**:
   ```tsx
   // staff/care/[id]/page.tsx
   const allSteps   = useMemo<BookingServiceItem[]>(() => booking?.bookingServices ?? [], [booking])
   const workSteps  = useMemo(() => allSteps.filter(bs => !isSystemStep(bs)), [allSteps])
   // Giá trị rẻ thì tính thẳng, không cần memo:
   const doneCount      = workSteps.filter(bs => bs.status === 'COMPLETED').length
   const progressPercent = workSteps.length ? Math.round(doneCount / workSteps.length * 100) : 0
   ```
   Và thuật toán dải số trang `visiblePages` trong `admin/users/page.tsx`.

⚠️ Đừng memo mọi thứ. `useMemo` cũng có chi phí; chỉ memo khi (a) tính toán nặng, hoặc (b) kết quả là object/array được dùng làm dependency/query key.

---

## 9. `useRef` — tham chiếu không gây re-render

```tsx
const fileInputRef = useRef<HTMLInputElement | null>(null)
<input ref={fileInputRef} type="file" className="hidden" />
<button onClick={() => fileInputRef.current?.click()}>Chọn tệp ảnh</button>
```

Hai công dụng: (1) trỏ tới DOM node, (2) giữ giá trị giữa các render mà không trigger render.

**Đã áp dụng:** `UserEditModal.tsx` / `UserCreateModal.tsx` — ẩn `<input type="file">` để dùng nút Tailwind đẹp hơn, và `fileInputRef.current.value = ''` để reset tệp đã chọn.

---

## 10. Context API — state toàn cục không cần thư viện

Context giải quyết "prop drilling": truyền dữ liệu xuống sâu mà không chuyền tay qua từng tầng.

Công thức 3 bước:
```tsx
// 1. Tạo context
const AuthContext = createContext<AuthContextType | undefined>(undefined)

// 2. Provider bọc cây component, cấp value
export function AuthProvider({ children }) {
  const [user, setUser] = useState<User | null>(null)
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

// 3. Custom hook để tiêu thụ (kèm guard)
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
```

**Đã áp dụng:** `src/context/AuthContext.tsx` — thay cho Pinia store `stores/auth.ts` bên Vue. Cung cấp `user`, `accessToken`, `role`, `isAuthenticated`, `isLoading`, `login()`, `logout()`, `updateUser()`, `personaLogin()`.

Chi tiết đáng học trong file này:
- `isLoading` tồn tại để phân biệt "chưa đọc cookie xong" với "chưa đăng nhập" → tránh nháy về `/login` oan.
- `login()` làm 3 việc: set state, ghi cookie, điều hướng theo `role` (ADMIN → `/admin/dashboard`, STAFF → `/staff/dashboard`, còn lại → `/dashboard`).
- `personaLogin(role)` tạo user mock để demo nhanh từng vai trò mà không cần backend.
- **Nguyên tắc:** Context chỉ giữ *client state* (ai đang đăng nhập). Dữ liệu từ server thì để TanStack Query — không nhồi vào Context.

---

## 11. Custom hook

Hàm bắt đầu bằng `use`, bên trong được gọi hook khác. Dùng để tái sử dụng **logic** (không phải UI).

**Đã áp dụng:** `src/hooks/useFormatters.ts` — gom format tiền VND và map trạng thái → nhãn + class Tailwind:
```tsx
export function useFormatters() {
  const formatVND = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)

  const getStatusBadge = (status: BookingStatus) => { /* map 7 trạng thái */ }

  return { formatVND, getStatusBadge }
}
```
(Đây tương đương composable của Vue. Lưu ý: hook này không dùng hook nào bên trong nên về mặt kỹ thuật có thể là util thường — nhưng giữ dạng hook để đồng bộ với bên `pethub-app/`.)

## 12. Luật của Hooks (Rules of Hooks)

1. Chỉ gọi hook ở **top level** của component/custom hook — không trong `if`, vòng lặp, hàm lồng, sau `return`.
2. Chỉ gọi hook trong component React hoặc custom hook.

Lý do: React nhận diện hook theo **thứ tự gọi**. Gọi có điều kiện → lệch thứ tự → state nhảy lung tung.

⚠️ Trong `UserEditModal.tsx`, chú ý `if (!isOpen || !user) return null` được đặt **sau tất cả** `useState`/`useEffect` — đúng luật. Nếu đặt early return lên trước các hook thì sẽ vỡ.

---

# PHẦN II — NEXT.JS 16 APP ROUTER

## 13. Routing theo file

Thư mục trong `src/app/` = URL; file `page.tsx` = trang.

```
src/app/
├─ layout.tsx                      → root layout (bắt buộc)
├─ page.tsx                        → /
├─ login/page.tsx                  → /login
├─ register/page.tsx               → /register
├─ services/page.tsx               → /services
├─ (owner)/                        → ROUTE GROUP, không xuất hiện trong URL
│   ├─ layout.tsx                  → layout dùng chung cho mọi trang owner
│   ├─ dashboard/page.tsx          → /dashboard
│   ├─ pets/page.tsx               → /pets
│   ├─ pets/[id]/page.tsx          → /pets/5         (dynamic route)
│   ├─ pets/new/page.tsx           → /pets/new       (static thắng dynamic)
│   └─ bookings/[id]/timeline/page.tsx → /bookings/12/timeline
├─ admin/
│   ├─ layout.tsx                  → layout + guard ADMIN
│   └─ users/page.tsx              → /admin/users
└─ staff/
    ├─ layout.tsx                  → layout + guard STAFF
    └─ care/[id]/page.tsx          → /staff/care/7
```

File đặc biệt: `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `template.tsx`.

**Điểm cốt lõi đã áp dụng:** `(owner)` đặt trong ngoặc tròn nên **không thêm segment vào URL** — nhờ đó `/dashboard`, `/pets`, `/bookings` giữ nguyên đường dẫn giống bên Nuxt, mà vẫn chung một layout. So sánh: `admin/` và `staff/` là thư mục thật nên URL có tiền tố `/admin`, `/staff`.

## 14. Layout lồng nhau

Layout **không bị unmount** khi điều hướng giữa các trang con → sidebar không bị dựng lại, state giữ nguyên.

**Đã áp dụng — kiến trúc layout 2 tầng của dự án:**
```tsx
// src/app/(owner)/layout.tsx
export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="OWNER">
      <OwnerShell>{children}</OwnerShell>
    </RoleGuard>
  )
}
```
- `layout.tsx` mỏng: chỉ ghép guard + shell.
- Khung UI thật nằm ở `components/layout/OwnerShell.tsx` → `/profile` (ngoài route group) vẫn dùng lại được shell này qua `src/app/profile/layout.tsx`.

Ba shell: `OwnerShell` / `StaffShell` / `AdminShell` — tương ứng `owner.vue` / `staff.vue` / `admin.vue` bên Nuxt.

## 15. Server Component vs Client Component — khái niệm quan trọng nhất của App Router

Trong App Router, mặc định mọi component là **Server Component**: render trên server, không gửi JS xuống client, **không có** `useState`/`useEffect`/event handler/`window`.

Thêm `'use client'` ở dòng đầu file → thành **Client Component**: chạy ở browser, dùng được hook và tương tác.

```tsx
'use client'   // phải là dòng đầu tiên, trước mọi import
```

Quy tắc: `'use client'` lan xuống — mọi component được import vào một client component cũng thành client.

**Đã áp dụng trong dự án:**
- `src/app/layout.tsx` — **Server Component** (không có `'use client'`): export `metadata`, nạp font qua `next/font/google`. Nó render `<QueryProvider>` và `<AuthProvider>` (đều là client) như children — đây là pattern chuẩn: *server layout bọc client provider*.
- Gần như mọi `page.tsx` khác đều có `'use client'` vì cần form, modal, TanStack Query.

**Đã áp dụng — metadata & font (chỉ làm được ở server component):**
```tsx
export const metadata: Metadata = {
  title: 'PetHub - Nền tảng quản lý dịch vụ chăm sóc thú cưng',
  description: '...',
}
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-plus-jakarta', ... })
```
`next/font` tự self-host font, tạo CSS variable → không FOUT, không request sang Google.

## 16. Điều hướng: `next/link` + `next/navigation`

```tsx
import Link from 'next/link'
<Link href="/pets/5">Chi tiết</Link>     // prefetch + client-side navigation
```

Hook điều hướng (**chỉ dùng trong client component**, import từ `next/navigation`):

| Hook | Trả về | Đã dùng ở |
|---|---|---|
| `useRouter()` | `push`, `replace`, `back`, `refresh` | `AuthContext`, `RoleGuard`, `login/page.tsx` (12 lần) |
| `usePathname()` | đường dẫn hiện tại | 3 shell để highlight menu (9 lần) |
| `useParams()` | tham số động `{ id }` | `staff/care/[id]`, `pets/[id]`, `bookings/[id]/timeline` (7 lần) |
| `useSearchParams()` | query string | — |

`push` thêm vào history (bấm Back quay lại được); `replace` **thay thế** entry hiện tại — dùng khi redirect vì không đủ quyền, để Back không rơi lại trang bị chặn.

**Đã áp dụng:** `RoleGuard` dùng `router.replace('/login')`; `AuthContext.login()` dùng `router.push(...)`.

**Đã áp dụng — lấy param động:**
```tsx
// staff/care/[id]/page.tsx
const params = useParams()
const bookingId = Number(params?.id)   // params luôn là string → phải ép số
```

**Đã áp dụng — highlight menu bằng longest-match** (`OwnerShell.tsx`):
```tsx
const activeRoute = menuItems
  .filter(item => pathname === item.route || pathname.startsWith(`${item.route}/`))
  .sort((a, b) => b.route.length - a.route.length)[0]?.route
```
Nếu chỉ dùng `startsWith` đơn thuần thì vào `/bookings/new` sẽ sáng cả mục `/bookings`. Lấy khớp dài nhất là cách xử lý.

## 17. Suspense & `cacheComponents` (Next 16)

`next.config.ts` của dự án bật:
```ts
cacheComponents: true,
partialPrefetching: true,
```

Với `cacheComponents`, component đọc dữ liệu động theo request (ví dụ `usePathname()`) **phải** nằm trong `<Suspense>`, nếu không Next sẽ báo lỗi build.

**Đã áp dụng:** `OwnerShell.tsx` tách riêng component `OwnerNav()` chỉ để chứa `usePathname()`, rồi bọc:
```tsx
<Suspense fallback={<nav className="space-y-1 h-80" />}>
  <OwnerNav />
</Suspense>
...
<Suspense fallback={<div>Đang tải...</div>}>{children}</Suspense>
```
Và `ActiveBookingStrip()` tách riêng để query "bé đang được chăm sóc" không làm re-render cả sidebar. → **Bài học: tách component theo nguồn dữ liệu, không chỉ theo giao diện.**

## 18. Bảo vệ route theo vai trò

Next App Router không có "route middleware trong component" như `auth.global.ts` của Nuxt. Dự án giải bằng một component guard dùng chung.

**Đã áp dụng:** `components/auth/RoleGuard.tsx`
```tsx
const allowedRoles = role === undefined ? null : Array.isArray(role) ? role : [role]
const allowed = isAuthenticated &&
  (allowedRoles === null || (!!currentRole && allowedRoles.includes(currentRole)))

useEffect(() => { if (!isLoading && !allowed) router.replace('/login') }, [isLoading, allowed, router])

if (isLoading || !allowed) return <div>Đang kiểm tra quyền truy cập...</div>
return <>{children}</>
```
Ba điểm thiết kế đáng nhớ:
1. Nhận một vai trò hoặc mảng vai trò; bỏ trống = chỉ cần đã đăng nhập (dùng cho `/profile`).
2. **Không render children khi `isLoading`** → chặn hiện tượng "nháy nội dung rồi mới redirect".
3. Chặn ở client nên chỉ là UX, không phải bảo mật — **phân quyền thật vẫn ở backend NestJS**.

---

# PHẦN III — TYPESCRIPT TRONG REACT

## 19. Những type phải biết

```tsx
React.ReactNode                      // children
React.FormEvent                      // onSubmit
React.ChangeEvent<HTMLInputElement>  // onChange của input
React.ChangeEvent<HTMLSelectElement> // onChange của select
React.MouseEvent                     // onClick
useRef<HTMLInputElement | null>(null)
useState<User | null>(null)
```

Union type thay enum cho dữ liệu từ API:
```ts
export type UserRole = 'OWNER' | 'STAFF' | 'ADMIN'
```
→ autocomplete đầy đủ, compile-time check, và `Record<UserRole, X>` buộc khai báo đủ mọi nhánh.

**Đã áp dụng:**
- `src/types/*.ts` mirror Prisma model của backend, `types/index.ts` re-export tất cả + interface `Pagination { total, page, limit, totalPages }`.
- `Record<UserRole, User>` cho `mockDemoUsers` trong `AuthContext` → thiếu một vai trò là TS báo lỗi ngay.
- `(['OWNER','STAFF','ADMIN'] as UserRole[]).map(...)` trong `UserEditModal` để render 3 nút chọn vai trò.
- `as const` trên query key để TS suy ra tuple literal thay vì `string[]`.

---

# PHẦN IV — TANSTACK QUERY V5 (server state)

## 20. Vì sao cần

`useState + useEffect + fetch` tự viết sẽ thiếu: cache, dedupe, loading/error state, refetch, invalidate sau mutation, retry. TanStack Query làm sẵn tất cả.

**Nguyên tắc của dự án:** dữ liệu server → TanStack Query. State UI (modal mở/đóng, giá trị form, trang hiện tại) → `useState`. Trạng thái đăng nhập → Context.

## 21. Setup

```tsx
// src/providers/QueryProvider.tsx
'use client'
const [queryClient] = useState(() => new QueryClient({
  defaultOptions: { queries: {
    staleTime: 1000 * 60,        // 1 phút coi dữ liệu còn tươi, không refetch
    retry: 1,
    refetchOnWindowFocus: false, // tắt refetch khi quay lại tab
  }},
}))
return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
```
⚠️ `useState(() => new QueryClient())` chứ **không** `new QueryClient()` trực tiếp trong thân component — nếu không, mỗi re-render tạo client mới và xóa sạch cache.

Thứ tự provider trong `app/layout.tsx`: `QueryProvider` **ngoài**, `AuthProvider` **trong** → `AuthProvider` dùng được query nếu cần.

## 22. `useQuery` — đọc dữ liệu

```tsx
const { data, isLoading, isError, error, refetch } = useQuery({
  queryKey: ['pets', 'list', params],   // định danh cache
  queryFn: () => petService.getAll(params),
  enabled: !!id,                        // query có điều kiện
})
```

**Query key là trung tâm:** key đổi → fetch lại; key giống → dùng chung cache. Vì vậy mọi tham số ảnh hưởng kết quả **phải** nằm trong key.

**Đã áp dụng — query key factory** (mỗi domain một object, cùng file với hook):
```ts
// src/hooks/useBookingQueries.ts
export const bookingKeys = {
  all: ['bookings'] as const,
  list: (params?: GetAllBookingParams) => ['bookings', 'list', params] as const,
  detail: (id: number) => ['bookings', 'detail', id] as const,
  availability: (params?: QueryAvailabilityParams) => ['bookings', 'availability', params] as const,
}
```
Key phân cấp để invalidate theo tiền tố: `bookings` là tiền tố của `bookings/list`, `bookings/detail` → invalidate `bookingKeys.all` là dọn hết.
(Lưu ý khác biệt với `pethub-app/`: bên Vue key tập trung ở `composables/queries/keys.ts`, bên React đặt cùng file hook.)

**Đã áp dụng — query phụ thuộc id:**
```ts
export function useBookingDetail(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: bookingKeys.detail(id || 0),
    queryFn: () => bookingsService.getById(id!),
    enabled: enabled && !!id,     // chưa có id thì không gọi API
  })
}
```

## 23. `useMutation` — ghi dữ liệu

```tsx
const mutation = useMutation({
  mutationFn: (dto: CreatePetDto) => petService.create(dto),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: petKeys.all }),
})

mutation.mutate(dto)                      // fire & forget, xử lý trong callback
await mutation.mutateAsync(dto)           // await được, dùng với try/catch
mutation.isPending                        // v5 (v4 gọi là isLoading)
```

**Đã áp dụng — `usePetQueries.ts`, đủ bộ CRUD + invalidate:**
```ts
export function useUpdatePet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePetDto }) => petService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: petKeys.all })
      queryClient.invalidateQueries({ queryKey: petKeys.detail(variables.id) })
    },
  })
}
```
`onSuccess(data, variables)` — tham số thứ hai là payload đã gửi, dùng để invalidate đúng bản ghi.

**Đã áp dụng — invalidate chéo domain** (ca hay nhất trong repo, `useBookingQueries.ts`):
```ts
export function useUpdateBookingStatus() {
  // ...
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: bookingKeys.all })
    queryClient.invalidateQueries({ queryKey: boardingRoomKeys.all })  // ⚠️
  }
}
```
Backend đổi `RoomStatus` trong cùng transaction (CHECKED_IN → OCCUPIED, COMPLETED/CANCELLED → AVAILABLE). Thiếu dòng invalidate phòng thì `/admin/boarding-rooms` hiển thị trạng thái cũ.
→ **Bài học: một mutation đổi dữ liệu của domain nào thì phải invalidate cache của domain đó.**

**Đã áp dụng — hai cách xử lý kết quả mutation:**
```tsx
// Cách 1: callback tại chỗ gọi (login/page.tsx)
loginMutation.mutate({ email, password }, {
  onSuccess: (response) => login(response),
  onError: (error: any) => setErrorMessage(error?.data?.message || error?.message || '...'),
})

// Cách 2: await + try/catch (UserEditModal.tsx)
try {
  await updateUserMutation.mutateAsync({ id: user.id, payload })
  setSuccessMessage('Cập nhật thông tin thành công!')
  onSuccess({ ...user, ...payload })
  setTimeout(onClose, 700)
} catch (err: any) {
  setErrorMessage(err?.data?.message || err?.message || 'Có lỗi xảy ra...')
}
```
Chuỗi fallback `err?.data?.message || err?.message || '<tiếng Việt>'` là convention xử lý lỗi của cả dự án — khớp với cách `pethubFetch` gắn `error.data` và `error.status`.

Dùng `isPending` để disable nút, chống double-submit:
```tsx
<button type="submit" disabled={updateUserMutation.isPending}>
  {updateUserMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
</button>
```

---

# PHẦN V — TẦNG API

## 24. Service layer

Mỗi domain một file, chỉ bọc endpoint — không chứa logic React:
```ts
// src/services/pets.service.ts
export const petService = {
  getMyPets: () => pethubFetch<Pet[]>('/pets/my-pets'),
  getAll: (params?: GetAllPetParams) =>
    pethubFetch<{ data: Pet[]; meta: Pagination }>('/pets', { query: params }),
  getById: (id: number) => pethubFetch<Pet>(`/pets/${id}`),
  create: (data: CreatePetDto) => pethubFetch<Pet>('/pets', { method: 'POST', body: toFormData(data) }),
  update: (id: number, data: UpdatePetDto) => pethubFetch<Pet>(`/pets/${id}`, { method: 'PATCH', body: toFormData(data) }),
  delete: (id: number) => pethubFetch<{ message: string }>(`/pets/${id}`, { method: 'DELETE' }),
}
```

## 25. `pethubFetch` — những kỹ thuật cần hiểu (`src/utils/api.ts`)

Đây là file "nhiều kiến thức nhất" của dự án. 7 bước:

1. **Build URL + query string** — bỏ qua giá trị `undefined/null/''` qua `URLSearchParams`.
2. **Headers** — tự chèn `Authorization: Bearer <token>` đọc từ cookie; luôn thêm `ngrok-skip-browser-warning`.
3. **Body thông minh** — nếu là `FormData` thì để nguyên (browser tự set boundary); nếu là object thì `JSON.stringify` + `Content-Type: application/json`.
   ⚠️ Upload file **không được** tự set `Content-Type: multipart/form-data` — sẽ thiếu boundary và backend parse lỗi.
4. **Gọi fetch.**
5. **Refresh token khi 401** — kỹ thuật quan trọng nhất:
   ```ts
   let refreshPromise: Promise<string | null> | null = null
   // ...
   if (!refreshPromise) {
     refreshPromise = refreshAccessToken().finally(() => { refreshPromise = null })
   }
   const newToken = await refreshPromise
   if (newToken) return pethubFetch<T>(endpoint, { ...options, headers: retryHeaders }, true)
   forceLogout()
   ```
   - Biến `refreshPromise` ở **module scope** (ngoài React) → 5 request cùng dính 401 chỉ gọi `/auth/refresh` **một lần**, các request còn lại `await` chung promise đó. Đây là pattern **single-flight / promise dedupe**.
   - Cờ `isRetry` chặn đệ quy vô hạn: chỉ thử lại đúng một lần.
   - Loại trừ `/auth/login` và `/auth/refresh` khỏi cơ chế này — 401 ở đó nghĩa là sai mật khẩu, không phải token hết hạn.
6. **Chuẩn hóa lỗi** — `throw` một `Error` có gắn thêm `error.status` và `error.data` để tầng UI bóc `err.data.message`.
7. **Parse** — `204 No Content` → trả `null`, còn lại `response.json()`.

Hai điểm "thực chiến" khác trong file:
- `forceLogout()` cố ý dùng `window.location.href = '/login'` (reload cả trang) thay vì `router` — vì `pethubFetch` nằm **ngoài cây React** nên không truy cập được router; hơn nữa reload buộc `AuthContext` và cache Query đọc lại từ cookie đã bị xóa.
- `typeof window !== 'undefined'` được kiểm tra trước khi đọc cookie — bắt buộc trong Next vì code có thể chạy ở server.

## 26. Lưu phiên bằng cookie (`src/utils/cookies.ts`)

```ts
Cookies.set(TOKEN_KEY, token, { expires: 7, sameSite: 'lax' })   // access: 7 ngày
Cookies.set(REFRESH_KEY, token, { expires: 30, sameSite: 'lax' }) // refresh: 30 ngày
```
Dùng cookie (thay `localStorage`) vì Next có thể đọc được ở server/middleware. `getUser()` bọc `JSON.parse` trong try/catch để cookie hỏng không làm sập app.

---

# PHẦN VI — TAILWIND CSS V4

## 27. Khác biệt so với v3

v4 bỏ `tailwind.config.ts`, cấu hình bằng CSS:
```css
@import "tailwindcss";       /* thay cho @tailwind base/components/utilities */

@theme {
  --color-brand-500: #14b8a6;   /* → sinh ra class bg-brand-500, text-brand-500... */
  --font-sans: var(--font-plus-jakarta), ...;
  --shadow-soft: 0 4px 20px -2px rgba(0,0,0,.05), ...;  /* → class shadow-soft */
}
```

**Đã áp dụng:** `src/app/globals.css` khai báo thang màu `brand-*` (teal) + `paw-*` (amber), 3 shadow token (`shadow-soft`, `shadow-card`, `shadow-glow`), và nối font variable của `next/font` vào `--font-sans` / `--font-display`. `next.config.ts` khai báo loader `@tailwindcss/turbopack` cho `*.css`.

⚠️ Tên utility đổi ở v4 — trong code dự án đã dùng dạng mới: `focus:outline-hidden` (v3: `outline-none`), `shadow-xs` (v3: `shadow-sm`), `backdrop-blur-xs`.

## 28. Pattern class động

```tsx
// Template literal + ternary
className={`px-3 py-2 rounded-xl ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}

// Map trạng thái → class (useFormatters.getStatusBadge)
PENDING:   { label: 'Chờ xác nhận', className: 'bg-amber-100 text-amber-800 border-amber-300' },
COMPLETED: { label: 'Hoàn thành',   className: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
```
Cách map này giúp màu trạng thái nhất quán toàn app và chỉ sửa một nơi.

---

# PHẦN VII — CÁC PATTERN CỦA DỰ ÁN

## 29. Modal pattern

Quy ước (xem 4 file `components/admin/User*Modal.tsx`):
- Cha giữ `isOpen` + bản ghi đang chọn; con nhận `{ isOpen, data, onClose, onSuccess }`.
- Con `return null` khi đóng (sau tất cả hook).
- `useEffect([isOpen, data])` nạp lại form mỗi lần mở.
- Overlay `onClick={onClose}`, panel `onClick={e => e.stopPropagation()}` → click ra ngoài thì đóng, click trong thì không.
- Thông báo lỗi/thành công bằng state cục bộ `errorMessage` / `successMessage`, đóng modal sau `setTimeout(onClose, 700)` để người dùng thấy dòng "thành công".

## 30. Trang danh sách pattern (`admin/users/page.tsx` là bản mẫu)

1. State: `page`, `limit`, `searchQuery`, filter.
2. `useMemo` gộp thành `queryParams`.
3. `useQuery` với key chứa `queryParams`.
4. Đọc `meta` phân trang từ response, có fallback: `metaPage?.totalPages ?? Math.max(1, Math.ceil(total / limit))`.
5. Mọi handler đổi filter/search/limit đều `setPage(1)` — nếu không, đang ở trang 5 mà lọc lại sẽ ra danh sách trống.
6. Stats lấy từ endpoint riêng (`useUserStats` → `GET /users/stats`) chứ **không** đếm trên trang hiện tại.
7. Toast tự tắt: `setToastMessage(msg); setTimeout(() => setToastMessage(''), 4000)`.

## 31. Pattern "UI theo máy trạng thái backend" (`staff/care/[id]/page.tsx`)

Tính sẵn các cờ cho phép hành động, khớp đúng state machine của backend:
```tsx
const canCheckIn      = booking?.status === 'CONFIRMED'
const canStartService = booking?.status === 'CHECKED_IN'
const canWorkOnSteps  = booking?.status === 'IN_PROGRESS'
const allStepsDone    = workSteps.length > 0 && workSteps.every(bs => bs.status === 'COMPLETED')
const canComplete     = booking?.status === 'IN_PROGRESS' && allStepsDone
```
Rồi `disabled={!canComplete}` trên nút. Backend vẫn là nơi chặn thật (BR-05), frontend chỉ disable trước để đỡ ăn lỗi.

---

# PHẦN VIII — CẠM BẪY & CHECKLIST

## 32. 12 lỗi hay gặp

| # | Lỗi | Cách đúng |
|---|---|---|
| 1 | Thiếu `'use client'` mà dùng `useState` | Thêm `'use client'` dòng đầu file |
| 2 | Sửa trực tiếp state | `setX({ ...x, f: v })` |
| 3 | Đọc state ngay sau `setState` | `setX(prev => ...)` |
| 4 | `useEffect` không mảng deps → loop | Khai báo đúng deps |
| 5 | Object làm query key không memo → refetch vô tận | `useMemo` cho params |
| 6 | `key={index}` trong list có sort/xóa | `key={item.id}` |
| 7 | `{count && <X/>}` in ra số 0 | `{count > 0 && <X/>}` |
| 8 | Quên `e.preventDefault()` trong `onSubmit` | Luôn gọi đầu handler |
| 9 | Hook sau early return | Mọi hook ở top level, trước `return null` |
| 10 | Tự set `Content-Type` khi gửi `FormData` | Để browser tự set boundary |
| 11 | Mutation xong không invalidate (cả domain liên quan) | `invalidateQueries` đủ các key bị ảnh hưởng |
| 12 | Đọc `window`/cookie ở thân component | Bọc `typeof window !== 'undefined'` hoặc đưa vào `useEffect` |

## 33. Checklist khi thêm một tính năng mới

1. `src/types/<domain>.ts` — khai báo interface + DTO, re-export ở `types/index.ts`.
2. `src/services/<domain>.service.ts` — hàm gọi endpoint qua `pethubFetch<T>`.
3. `src/hooks/use<Domain>Queries.ts` — `<domain>Keys` factory + `useQuery`/`useMutation`, nhớ `invalidateQueries` (kể cả domain liên quan).
4. `src/app/.../page.tsx` — `'use client'`, state UI, gọi hook, render.
5. Tách component vào `src/components/<nhóm>/` khi file dài hoặc cần dùng lại.
6. Thêm route vào `menuItems` của shell tương ứng nếu cần vào menu.
7. Bọc `RoleGuard` qua `layout.tsx` nếu là nhánh route mới.
8. **Port thay đổi tương ứng sang `pethub-app/` (Vue)** — hai frontend phải đồng bộ tính năng.
9. UI text tiếng Việt.

## 34. Lộ trình học (nếu cần ôn lại từ đầu)

- **Tuần 1:** JSX · component/props · `useState` · controlled form · list & key · conditional rendering → đọc hiểu `login/page.tsx`.
- **Tuần 2:** `useEffect` · `useMemo` · `useRef` · Rules of Hooks · custom hook → đọc `UserEditModal.tsx`, `useFormatters.ts`.
- **Tuần 3:** Context API · Next App Router (routing, layout, route group, server vs client component, `next/navigation`) → đọc `AuthContext.tsx`, `RoleGuard.tsx`, `OwnerShell.tsx`.
- **Tuần 4:** TanStack Query (query key, `useQuery`, `useMutation`, invalidate) · tầng service/fetch → đọc `useBookingQueries.ts`, `utils/api.ts`.
- **Tài liệu gốc:** react.dev/learn · nextjs.org/docs/app · tanstack.com/query/latest · tailwindcss.com/docs
