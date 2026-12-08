import { useSyncExternalStore } from 'react'

const KEY = 'tb-demo-v1'
const MINE = 'tb-demo-my-orders'

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
export function randCode(n = 6) {
  const a = new Uint32Array(n)
  crypto.getRandomValues(a)
  return Array.from(a, (x) => ALPHA[x % ALPHA.length]).join('')
}
const uid = (p) => p + '_' + randCode(8)

export const STATUSES = ['결제완료', '배송준비', '배송중', '배송완료', '환불완료']
export const PAY_METHODS = ['신용·체크카드', '카카오페이', '토스페이', '네이버페이', '계좌이체']
export const LEVELS = ['초등', '중등', '고등']
export const GRADES = ['초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3']

// ---------- 샘플 데이터 (모두 가상) ----------
const BOOKS = [
  ['수학 개념노트 5-2', '한결북스', '수학', '초등', 16000, 14400, '#3b6ea8'],
  ['초등 문해력 독해 6단계', '다온교육', '국어', '초등', 13000, 11700, '#c0583b'],
  ['리딩 스타트 Level 3', '새길출판', '영어', '초등', 15000, 13500, '#2f8a6b'],
  ['중학 수학 개념원칙 2-1', '한결북스', '수학', '중등', 17000, 15300, '#24507e'],
  ['중학 수학 유형 2000제 2-1', '한결북스', '수학', '중등', 18000, 16200, '#5b4a9e'],
  ['중학 수학 개념원칙 3-1', '한결북스', '수학', '중등', 17000, 15300, '#1d6c8c'],
  ['중등 영문법 핵심 2', '새길출판', '영어', '중등', 15000, 13500, '#2f8a6b'],
  ['중등 영어 독해 실전 2', '새길출판', '영어', '중등', 14000, 12600, '#3c7d4a'],
  ['중등 국어 문법 한 권', '다온교육', '국어', '중등', 14000, 12600, '#b0473a'],
  ['고1 공통수학1 개념편', '누리에듀', '수학', '고등', 19000, 17100, '#2b3f6b'],
  ['고1 공통수학1 실전편', '누리에듀', '수학', '고등', 20000, 18000, '#4b3a7a'],
  ['수능 영어 구문 독해', '새길출판', '영어', '고등', 17000, 15300, '#28705a'],
  ['고등 영단어 3000', '새길출판', '영어', '고등', 13000, 11700, '#3d8a7a'],
  ['고등 국어 문학 개념서', '다온교육', '국어', '고등', 18000, 16200, '#a34b2f'],
  ['수능 국어 비문학 기출', '다온교육', '국어', '고등', 19000, 17100, '#8c3d3d'],
]

const DESC = {
  수학: '개념 설명 → 대표 예제 → 단계별 연습문제 순서로 구성되어, 학원 수업 진도에 맞춰 사용하기 좋습니다. 정답과 해설은 별책으로 제공됩니다.',
  영어: '단원별 핵심 구문과 어휘를 먼저 익힌 뒤 실전 지문으로 확인하는 구성입니다. 듣기 음원은 QR로 제공됩니다.',
  국어: '갈래별 핵심 개념과 기출 지문을 함께 담아, 개념 학습과 실전 연습을 한 권으로 끝낼 수 있습니다.',
}

function seed() {
  const books = BOOKS.map(([title, publisher, subject, level, listPrice, price, color], i) => ({
    id: 'b' + (i + 1),
    title, publisher, subject, level, listPrice, price, color,
    stock: i === 4 ? '품절임박' : i === 12 ? '품절' : '판매중',
    desc: DESC[subject],
    pages: 180 + ((i * 37) % 120),
  }))
  const b = (n) => 'b' + n
  const academies = [
    {
      id: 'ac1', code: 'k7Q2mX', name: '푸른숲 수학학원', region: '서울 강남구', active: true,
      createdAt: daysAgo(40),
      courses: [
        { id: 'c11', grade: '중2', name: '중2 내신 정규반', bookIds: [b(4), b(5)] },
        { id: 'c12', grade: '중3', name: '중3 선행반', bookIds: [b(6)] },
        { id: 'c13', grade: '고1', name: '고1 공통수학 정규반', bookIds: [b(10), b(11)] },
        { id: 'c14', grade: '초5', name: '초5 사고력반', bookIds: [b(1)] },
      ],
    },
    {
      id: 'ac2', code: 'Rw4tNp', name: '별빛 영어학원', region: '서울 서초구', active: true,
      createdAt: daysAgo(32),
      courses: [
        { id: 'c21', grade: '초6', name: '초6 리딩반', bookIds: [b(3)] },
        { id: 'c22', grade: '중2', name: '중2 문법·독해반', bookIds: [b(7), b(8)] },
        { id: 'c23', grade: '고2', name: '고2 수능 독해반', bookIds: [b(12), b(13)] },
      ],
    },
    {
      id: 'ac3', code: 'Hc9vLe', name: '온새미 국어논술', region: '서울 송파구', active: true,
      createdAt: daysAgo(20),
      courses: [
        { id: 'c31', grade: '초6', name: '초6 독해논술반', bookIds: [b(2)] },
        { id: 'c32', grade: '중1', name: '중1 문법반', bookIds: [b(9)] },
        { id: 'c33', grade: '고3', name: '고3 수능 국어반', bookIds: [b(14), b(15)] },
      ],
    },
  ]
  // 주문 샘플 — 이름·번호 모두 가상
  const last = '김이박최정강조윤장임한오서신권황안송류홍'
  const first = ['서연', '민준', '지우', '하준', '서윤', '도윤', '하은', '시우', '지민', '예준', '수아', '주원', '채원', '건우', '다은', '유찬', '소율', '지호', '나윤', '은우', '서아', '현우']
  let r = 7
  const rnd = (n) => { r = (r * 9301 + 49297) % 233280; return Math.floor((r / 233280) * n) }
  const orders = []
  for (let i = 0; i < 26; i++) {
    const ac = academies[rnd(3)]
    const co = ac.courses[rnd(ac.courses.length)]
    const items = co.bookIds.filter((id) => books.find((x) => x.id === id).stock !== '품절')
      .filter((_, j) => j === 0 || rnd(2)).map((id) => ({ bookId: id, qty: 1, price: books.find((x) => x.id === id).price }))
    if (!items.length) continue
    const age = 13 - Math.floor(i / 2)
    const created = daysAgo(age, 9 + rnd(12), rnd(60))
    const st = age > 9 ? (i % 9 === 0 ? '환불완료' : '배송완료') : age > 5 ? '배송중' : age > 2 ? '배송준비' : '결제완료'
    const sname = last[rnd(last.length)] + first[rnd(first.length)]
    orders.push(makeOrder({
      academyId: ac.id, courseId: co.id, items,
      studentName: sname, buyerName: sname[0] + first[rnd(first.length)].slice(0, 1) + '숙',
      phone: '010-' + String(2000 + rnd(7000)).padStart(4, '0') + '-' + String(1000 + rnd(8999)).padStart(4, '0'),
      payMethod: PAY_METHODS[rnd(PAY_METHODS.length)], createdAt: created, status: st,
    }))
  }
  orders.forEach((o) => { if (o.status === '환불완료') o.refundedAt = o.createdAt + 86400000 })
  const feedback = [
    { id: 'f1', orderId: orders[3]?.id, academyId: orders[3]?.academyId, rating: 5, text: '학원에서 받은 QR로 바로 주문하니 편하네요.', createdAt: daysAgo(10) },
    { id: 'f2', orderId: orders[8]?.id, academyId: orders[8]?.academyId, rating: 4, text: '교재가 학년별로 나와서 헷갈리지 않았어요.', createdAt: daysAgo(7) },
    { id: 'f3', orderId: orders[15]?.id, academyId: orders[15]?.academyId, rating: 5, text: '주문 조회가 번호만으로 돼서 좋아요.', createdAt: daysAgo(3) },
  ]
  return { books, academies, orders, feedback, seededAt: Date.now() }
}

function daysAgo(d, h = 10, m = 0) {
  const t = new Date()
  t.setDate(t.getDate() - d)
  t.setHours(h, m, 0, 0)
  return t.getTime()
}

function orderNo(ts) {
  const d = new Date(ts)
  const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
  const n = new Uint32Array(1); crypto.getRandomValues(n)
  return ymd + '-' + String(n[0] % 100000).padStart(5, '0')
}

function makeOrder({ academyId, courseId, items, studentName, buyerName, phone, payMethod, createdAt = Date.now(), status = '결제완료', memo = '' }) {
  const total = items.reduce((s, it) => s + it.price * it.qty, 0)
  return {
    id: orderNo(createdAt), viewKey: randCode(16), academyId, courseId, items,
    studentName, buyerName, phone, payMethod, total, status, memo, createdAt,
    history: [{ status: '결제완료', at: createdAt }].concat(
      STATUSES.slice(1, STATUSES.indexOf(status) + 1).filter((s) => s !== '환불완료' || status === '환불완료')
        .map((s, i) => ({ status: s, at: createdAt + (i + 1) * 86400000 }))
    ),
  }
}

// ---------- 저장소 ----------
let state
function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* 저장소 차단 시 메모리로 */ }
  const s = seed()
  persist(s)
  return s
}
function persist(s) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* noop */ } }

const listeners = new Set()
state = load()
function set(fn) {
  state = { ...state, ...fn(state) }
  persist(state)
  listeners.forEach((l) => l())
}
export function useStore(sel = (s) => s) {
  return sel(useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state))
}
export const getState = () => state

export function resetDemo() {
  state = seed()
  persist(state)
  try { localStorage.removeItem(MINE) } catch { /* noop */ }
  cart = {}
  saveCart()
  listeners.forEach((l) => l())
}

// ---------- 학원 ----------
export function addAcademy({ name, region }) {
  const codes = new Set(state.academies.map((a) => a.code))
  let code
  do code = randCode(6); while (codes.has(code))
  const ac = { id: uid('ac'), code, name, region, active: true, createdAt: Date.now(), courses: [] }
  set((s) => ({ academies: [...s.academies, ac] }))
  return ac
}
export function updateAcademy(id, patch) {
  set((s) => ({ academies: s.academies.map((a) => (a.id === id ? { ...a, ...patch } : a)) }))
}
export function addCourse(acId, { grade, name }) {
  const co = { id: uid('c'), grade, name, bookIds: [] }
  set((s) => ({ academies: s.academies.map((a) => (a.id === acId ? { ...a, courses: [...a.courses, co] } : a)) }))
  return co
}
export function removeCourse(acId, coId) {
  set((s) => ({ academies: s.academies.map((a) => (a.id === acId ? { ...a, courses: a.courses.filter((c) => c.id !== coId) } : a)) }))
}
export function toggleCourseBook(acId, coId, bookId) {
  set((s) => ({
    academies: s.academies.map((a) => a.id !== acId ? a : {
      ...a,
      courses: a.courses.map((c) => c.id !== coId ? c : {
        ...c, bookIds: c.bookIds.includes(bookId) ? c.bookIds.filter((x) => x !== bookId) : [...c.bookIds, bookId],
      }),
    }),
  }))
}

// ---------- 교재 ----------
const COLORS = ['#3b6ea8', '#2f8a6b', '#c0583b', '#5b4a9e', '#24507e', '#8c3d3d', '#3d8a7a']
export function saveBook(book) {
  if (book.id) {
    set((s) => ({ books: s.books.map((b) => (b.id === book.id ? { ...b, ...book } : b)) }))
  } else {
    const nb = { ...book, id: uid('b'), color: COLORS[state.books.length % COLORS.length], pages: 200, desc: book.desc || DESC[book.subject] || '' }
    set((s) => ({ books: [...s.books, nb] }))
  }
}

// ---------- 주문 ----------
export function placeOrder(input) {
  const o = makeOrder(input)
  set((s) => ({ orders: [...s.orders, o] }))
  rememberMine(o)
  return o
}
export function setOrderStatus(ids, status) {
  const now = Date.now()
  set((s) => ({
    orders: s.orders.map((o) => !ids.includes(o.id) || o.status === '환불완료' || o.status === status ? o
      : { ...o, status, history: [...o.history, { status, at: now }] }),
  }))
}
export function refundOrder(id, reason) {
  const now = Date.now()
  set((s) => ({
    orders: s.orders.map((o) => o.id !== id ? o
      : { ...o, status: '환불완료', refundedAt: now, refundReason: reason, history: [...o.history, { status: '환불완료', at: now }] }),
  }))
}
export function findOrder(phone, no) {
  const p = phone.replace(/\D/g, '')
  return state.orders.find((o) => o.id === no.trim() && o.phone.replace(/\D/g, '') === p)
}
export function addFeedback(orderId, rating, text) {
  const o = state.orders.find((x) => x.id === orderId)
  set((s) => ({
    feedback: [...s.feedback.filter((f) => f.orderId !== orderId),
      { id: uid('f'), orderId, academyId: o?.academyId, rating, text, createdAt: Date.now() }],
  }))
}

// 이 기기에서 주문한 내역(주문번호 + 열람키만 기억)
export function myOrderKeys() {
  try { return JSON.parse(localStorage.getItem(MINE) || '[]') } catch { return [] }
}
function rememberMine(o) {
  try {
    const list = myOrderKeys().filter((x) => x.id !== o.id)
    localStorage.setItem(MINE, JSON.stringify([{ id: o.id, key: o.viewKey }, ...list].slice(0, 10)))
  } catch { /* noop */ }
}

// ---------- 장바구니 (학원별) ----------
const CART = 'tb-demo-cart'
let cart = (() => { try { return JSON.parse(localStorage.getItem(CART) || '{}') } catch { return {} } })()
const cartListeners = new Set()
function saveCart() {
  try { localStorage.setItem(CART, JSON.stringify(cart)) } catch { /* noop */ }
  cartListeners.forEach((l) => l())
}
export function useCart(acId) {
  const c = useSyncExternalStore((l) => { cartListeners.add(l); return () => cartListeners.delete(l) }, () => cart)
  return c[acId] || { courseId: null, items: {} }
}
export function cartAdd(acId, courseId, bookId, qty = 1) {
  const cur = cart[acId] || { courseId, items: {} }
  const items = { ...cur.items, [bookId]: Math.max(0, (cur.items[bookId] || 0) + qty) }
  if (!items[bookId]) delete items[bookId]
  cart = { ...cart, [acId]: { courseId: courseId || cur.courseId, items } }
  saveCart()
}
export function cartClear(acId) {
  const { [acId]: _, ...rest } = cart
  cart = rest
  saveCart()
}

// ---------- 유틸 ----------
export const won = (n) => n.toLocaleString('ko-KR') + '원'
export const fmtDate = (t, time = true) => {
  const d = new Date(t)
  const s = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  return time ? s + ` ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : s
}
export const maskPhone = (p) => p.replace(/(\d{3})-?(\d{3,4})-?(\d{4})/, (_, a, b, c) => `${a}-${'*'.repeat(b.length)}-${c}`)
export const orderUrl = (code) => `${location.origin}${import.meta.env.BASE_URL}a/${code}`
