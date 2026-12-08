import { useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import {
  useStore, addAcademy, updateAcademy, addCourse, removeCourse, toggleCourseBook, saveBook,
  setOrderStatus, refundOrder, resetDemo, won, fmtDate, orderUrl, STATUSES, GRADES, LEVELS,
} from './store.js'
import { QrImg, downloadQrCard } from './qr.jsx'
import { Cover, StatusPill } from './shop.jsx'

export default function Admin() {
  const nav = useNavigate()
  const newOrders = useStore((s) => s.orders.filter((o) => o.status === '결제완료').length)
  return (
    <div className="admin">
      <aside className="side">
        <Link to="/" className="brand"><span className="logo-dot" /> 총판 관리자 <em>데모</em></Link>
        <nav>
          <NavLink end to="/admin">주문 집계{newOrders > 0 && <i>{newOrders}</i>}</NavLink>
          <NavLink to="/admin/academies">학원·QR</NavLink>
          <NavLink to="/admin/books">교재</NavLink>
          <NavLink to="/admin/feedback">주문 피드백</NavLink>
        </nav>
        <div className="side-foot">
          <p>실서비스는 관리자 로그인과 동작 단위 권한(조회만/수정 가능)이 붙습니다.</p>
          <button className="btn small ghost" onClick={() => { if (confirm('샘플 데이터로 되돌릴까요? 이 브라우저에서 만든 학원·주문이 지워집니다.')) { resetDemo(); nav('/admin') } }}>데모 데이터 초기화</button>
        </div>
      </aside>
      <main className="admin-main">
        <Routes>
          <Route index element={<Orders />} />
          <Route path="academies" element={<Academies />} />
          <Route path="academies/:id" element={<AcademyEdit />} />
          <Route path="books" element={<Books />} />
          <Route path="feedback" element={<Feedback />} />
        </Routes>
      </main>
    </div>
  )
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <div className="modal-h"><b>{title}</b><button className="icon-btn" onClick={onClose} aria-label="닫기">×</button></div>
        {children}
      </div>
    </div>
  )
}

function Toast({ msg }) {
  return msg ? <div className="toast">{msg}</div> : null
}
function useToast() {
  const [msg, setMsg] = useState('')
  const show = (m) => { setMsg(m); clearTimeout(window.__t); window.__t = setTimeout(() => setMsg(''), 2200) }
  return [msg, show]
}

// ================= 주문 집계 =================
const PERIODS = [['all', '전체'], ['today', '오늘'], ['7', '최근 7일'], ['30', '최근 30일']]

function Orders() {
  const { orders, academies, books } = useStore()
  const [f, setF] = useState({ ac: '', period: 'all', status: '', q: '' })
  const [view, setView] = useState('orders')
  const [sel, setSel] = useState([])
  const [bulk, setBulk] = useState('배송준비')
  const [open, setOpen] = useState(null)
  const [msg, toast] = useToast()

  const acName = (id) => academies.find((a) => a.id === id)?.name || '-'
  const bookOf = (id) => books.find((b) => b.id === id)
  const courseOf = (o) => academies.find((a) => a.id === o.academyId)?.courses.find((c) => c.id === o.courseId)

  const list = useMemo(() => {
    const now = new Date()
    const start = f.period === 'today' ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      : f.period === 'all' ? 0 : Date.now() - Number(f.period) * 86400000
    const q = f.q.trim().replace(/-/g, '')
    return orders.filter((o) => (!f.ac || o.academyId === f.ac) && o.createdAt >= start && (!f.status || o.status === f.status)
      && (!q || (o.studentName + o.buyerName + o.phone.replace(/-/g, '') + o.id.replace(/-/g, '')).includes(q)))
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [orders, f])

  const paid = list.filter((o) => o.status !== '환불완료')
  const sum = paid.reduce((s, o) => s + o.total, 0)
  const qty = paid.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0)
  const refunded = list.filter((o) => o.status === '환불완료').reduce((s, o) => s + o.total, 0)

  const byBook = useMemo(() => {
    const m = new Map()
    paid.forEach((o) => o.items.forEach((it) => {
      const k = o.academyId + '|' + it.bookId
      const cur = m.get(k) || { ac: o.academyId, book: it.bookId, qty: 0, amount: 0, students: [] }
      cur.qty += it.qty; cur.amount += it.qty * it.price; cur.students.push(o.studentName)
      m.set(k, cur)
    }))
    return [...m.values()].sort((a, b) => acName(a.ac).localeCompare(acName(b.ac)) || b.qty - a.qty)
  }, [paid])

  const allChecked = list.length > 0 && list.every((o) => sel.includes(o.id))
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])

  const csv = () => {
    const rows = [['주문번호', '주문일시', '학원', '강좌', '수강생', '주문자', '연락처', '교재', '출판사', '수량', '판매가', '금액', '결제수단', '상태']]
    list.forEach((o) => o.items.forEach((it) => {
      const b = bookOf(it.bookId)
      rows.push([o.id, fmtDate(o.createdAt), acName(o.academyId), courseOf(o)?.name || '', o.studentName, o.buyerName, o.phone,
        b?.title || '', b?.publisher || '', it.qty, it.price, it.qty * it.price, o.payMethod, o.status])
    }))
    const body = '﻿' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }))
    const acPart = f.ac ? '_' + acName(f.ac) : ''
    a.download = `주문집계${acPart}_${fmtDate(Date.now(), false).replace(/\./g, '')}.csv`
    a.click()
    toast(`${rows.length - 1}줄을 엑셀(CSV)로 내려받았습니다`)
  }

  const applyBulk = () => {
    const n = sel.filter((id) => list.find((o) => o.id === id && o.status !== '환불완료')).length
    setOrderStatus(sel, bulk)
    setSel([])
    toast(`${n}건을 '${bulk}'(으)로 변경했습니다`)
  }

  const order = orders.find((o) => o.id === open)

  return (
    <>
      <div className="page-h">
        <div><h1>주문 집계</h1><p className="muted">학원·기간·상태로 걸러 보고, 학원에 넘길 명단을 엑셀로 내려받습니다.</p></div>
        <button className="btn" onClick={csv} disabled={!list.length}>⬇ 엑셀(CSV) 다운로드</button>
      </div>

      <div className="filters">
        <select value={f.ac} onChange={(e) => { setF({ ...f, ac: e.target.value }); setSel([]) }}>
          <option value="">전체 학원</option>
          {academies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <div className="seg">
          {PERIODS.map(([k, l]) => <button key={k} className={f.period === k ? 'on' : ''} onClick={() => setF({ ...f, period: k })}>{l}</button>)}
        </div>
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="">전체 상태</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input className="grow" placeholder="수강생·주문자·연락처·주문번호 검색" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      </div>

      <div className="kpis">
        <div><small>주문</small><b>{paid.length}<em>건</em></b></div>
        <div><small>결제 금액</small><b>{won(sum)}</b></div>
        <div><small>교재 수량</small><b>{qty}<em>권</em></b></div>
        <div><small>환불</small><b className="muted">{won(refunded)}</b></div>
      </div>

      <div className="tabs">
        <button className={view === 'orders' ? 'on' : ''} onClick={() => setView('orders')}>주문별 ({list.length})</button>
        <button className={view === 'books' ? 'on' : ''} onClick={() => setView('books')}>학원·교재별 수량</button>
      </div>

      {view === 'orders' ? (
        <>
          {sel.length > 0 && (
            <div className="bulkbar">
              <b>{sel.length}건 선택</b>
              <span>배송 상태를</span>
              <select value={bulk} onChange={(e) => setBulk(e.target.value)}>
                {STATUSES.slice(0, 4).map((s) => <option key={s}>{s}</option>)}
              </select>
              <button className="btn primary small" onClick={applyBulk}>(으)로 일괄 변경</button>
              <button className="btn text small" onClick={() => setSel([])}>선택 해제</button>
            </div>
          )}
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th className="ck"><input type="checkbox" checked={allChecked} onChange={() => setSel(allChecked ? [] : list.map((o) => o.id))} aria-label="전체 선택" /></th>
                  <th>주문번호 · 일시</th><th>학원 · 강좌</th><th>수강생</th><th>주문자 · 연락처</th><th>교재</th><th className="r">금액</th><th>상태</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id} className={sel.includes(o.id) ? 'sel' : ''} onClick={() => setOpen(o.id)}>
                    <td className="ck" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={sel.includes(o.id)} onChange={() => toggle(o.id)} aria-label="선택" /></td>
                    <td><span className="mono">{o.id}</span><small>{fmtDate(o.createdAt)}</small></td>
                    <td>{acName(o.academyId)}<small>{courseOf(o)?.name}</small></td>
                    <td><b>{o.studentName}</b></td>
                    <td>{o.buyerName}<small className="mono">{o.phone}</small></td>
                    <td className="books-cell">{o.items.map((it) => <span key={it.bookId}>{bookOf(it.bookId)?.title} ×{it.qty}</span>)}</td>
                    <td className="r">{won(o.total)}</td>
                    <td><StatusPill s={o.status} /></td>
                  </tr>
                ))}
                {!list.length && <tr><td colSpan={8} className="empty-row">조건에 맞는 주문이 없습니다.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>학원</th><th>교재</th><th>출판사</th><th className="r">수량</th><th className="r">금액</th><th>수강생</th></tr></thead>
            <tbody>
              {byBook.map((r) => (
                <tr key={r.ac + r.book} className="static">
                  <td>{acName(r.ac)}</td><td><b>{bookOf(r.book)?.title}</b></td><td>{bookOf(r.book)?.publisher}</td>
                  <td className="r"><b>{r.qty}</b>권</td><td className="r">{won(r.amount)}</td>
                  <td className="students">{r.students.join(', ')}</td>
                </tr>
              ))}
              {!byBook.length && <tr><td colSpan={6} className="empty-row">집계할 주문이 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {order && <OrderDrawer order={order} acName={acName} course={courseOf(order)} bookOf={bookOf} onClose={() => setOpen(null)} toast={toast} />}
      <Toast msg={msg} />
    </>
  )
}

function OrderDrawer({ order: o, acName, course, bookOf, onClose, toast }) {
  const [refunding, setRefunding] = useState(false)
  const [reason, setReason] = useState('단순 변심')
  const approval = 'DEMO-' + o.viewKey.slice(0, 8).toUpperCase()
  return (
    <Modal title={`주문 ${o.id}`} onClose={onClose} wide>
      <div className="drawer">
        <div className="row between"><StatusPill s={o.status} /><span className="muted small">{fmtDate(o.createdAt)} 주문</span></div>
        <div className="grid2">
          <div>
            <h4>주문 정보</h4>
            <dl className="spec">
              <dt>학원</dt><dd>{acName(o.academyId)}</dd>
              <dt>강좌</dt><dd>{course?.name || '-'}</dd>
              <dt>수강생</dt><dd>{o.studentName}</dd>
              <dt>주문자</dt><dd>{o.buyerName}</dd>
              <dt>연락처</dt><dd className="mono">{o.phone}</dd>
              {o.memo && <><dt>요청</dt><dd>{o.memo}</dd></>}
            </dl>
          </div>
          <div>
            <h4>결제 내역</h4>
            <dl className="spec">
              <dt>결제수단</dt><dd>{o.payMethod}</dd>
              <dt>결제금액</dt><dd><b>{won(o.total)}</b></dd>
              <dt>승인번호</dt><dd className="mono">{approval}</dd>
              <dt>PG</dt><dd>포트원 (데모 — 실제 승인 없음)</dd>
              {o.refundedAt && <><dt>환불</dt><dd>{fmtDate(o.refundedAt)} · {o.refundReason || '-'}</dd></>}
            </dl>
          </div>
        </div>
        <h4>교재</h4>
        <ul className="mini-lines">
          {o.items.map((it) => <li key={it.bookId}><span>{bookOf(it.bookId)?.title} × {it.qty}</span><span>{won(it.price * it.qty)}</span></li>)}
        </ul>
        <h4>처리 이력</h4>
        <ul className="hist">
          {o.history.map((h, i) => <li key={i}><StatusPill s={h.status} /> <span className="muted small">{fmtDate(h.at)}</span></li>)}
        </ul>
        {o.status !== '환불완료' && (
          <div className="drawer-actions">
            <div className="row gap wrap">
              {STATUSES.slice(0, 4).map((s) => (
                <button key={s} className={'btn small' + (o.status === s ? ' primary' : ' ghost')} onClick={() => { setOrderStatus([o.id], s); toast(`'${s}'(으)로 변경했습니다`) }}>{s}</button>
              ))}
            </div>
            {!refunding ? (
              <button className="btn small danger" onClick={() => setRefunding(true)}>환불 처리</button>
            ) : (
              <div className="refund-box">
                <b>{won(o.total)} 전액 환불</b>
                <select value={reason} onChange={(e) => setReason(e.target.value)}>
                  {['단순 변심', '수강 취소', '중복 주문', '교재 파손·오배송'].map((r) => <option key={r}>{r}</option>)}
                </select>
                <button className="btn small danger" onClick={() => { refundOrder(o.id, reason); setRefunding(false); toast('환불 처리했습니다 (데모 — 실제 결제 취소 없음)') }}>환불 확정</button>
                <button className="btn small text" onClick={() => setRefunding(false)}>취소</button>
                <p className="muted small">실서비스에서는 포트원 결제 취소 API로 카드 승인 취소·부분 환불까지 처리합니다.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

// ================= 학원 · QR =================
function Academies() {
  const { academies, orders } = useStore()
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [created, setCreated] = useState(null)
  const [msg, toast] = useToast()
  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const ac = addAcademy({ name: name.trim(), region: region.trim() || '-' })
    setName(''); setRegion('')
    setCreated(ac.id)
  }
  const createdAc = academies.find((a) => a.id === created)
  const copy = (t) => { navigator.clipboard?.writeText(t); toast('주소를 복사했습니다') }
  return (
    <>
      <div className="page-h"><div><h1>학원 · 전용 주소 · QR</h1><p className="muted">학원을 등록하면 무작위 코드 주소와 인쇄용 QR이 바로 만들어집니다.</p></div></div>
      <form className="card add-ac" onSubmit={submit}>
        <b>새 학원 등록</b>
        <input placeholder="학원명 (예: 다솜 과학학원)" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="지역 (선택)" value={region} onChange={(e) => setRegion(e.target.value)} />
        <button className="btn primary" disabled={!name.trim()}>등록하고 QR 만들기</button>
      </form>
      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>QR</th><th>학원</th><th>전용 주소</th><th className="r">강좌</th><th className="r">주문</th><th>링크</th><th></th></tr></thead>
          <tbody>
            {academies.map((a) => (
              <tr key={a.id} className={'static' + (a.active ? '' : ' off')}>
                <td><QrImg text={orderUrl(a.code)} size={56} /></td>
                <td><b>{a.name}</b><small>{a.region} · {fmtDate(a.createdAt, false)} 등록</small></td>
                <td><code className="url">{orderUrl(a.code).replace(/^https?:\/\//, '')}</code></td>
                <td className="r">{a.courses.length}</td>
                <td className="r">{orders.filter((o) => o.academyId === a.id).length}</td>
                <td>
                  <label className="switch"><input type="checkbox" checked={a.active} onChange={() => { updateAcademy(a.id, { active: !a.active }); toast(a.active ? '주문 링크를 껐습니다 — 접속 시 안내 화면이 나옵니다' : '주문 링크를 켰습니다') }} /><span />{a.active ? '켜짐' : '꺼짐'}</label>
                </td>
                <td className="actions">
                  <button className="btn small ghost" onClick={() => downloadQrCard(a, orderUrl(a.code))}>QR 받기</button>
                  <button className="btn small ghost" onClick={() => copy(orderUrl(a.code))}>주소 복사</button>
                  <Link className="btn small ghost" to={`/a/${a.code}`} target="_blank">열기</Link>
                  <Link className="btn small" to={`/admin/academies/${a.id}`}>강좌·교재 지정</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {createdAc && (
        <Modal title="학원이 등록되었습니다" onClose={() => setCreated(null)}>
          <div className="created">
            <QrImg text={orderUrl(createdAc.code)} size={200} />
            <b>{createdAc.name}</b>
            <code className="url">{orderUrl(createdAc.code)}</code>
            <p className="muted small">코드 <b className="mono">{createdAc.code}</b>는 순번이 아닌 무작위 값이라, 다른 학원 주소를 짐작해 들어갈 수 없습니다.</p>
            <div className="row gap wrap center">
              <button className="btn primary" onClick={() => downloadQrCard(createdAc, orderUrl(createdAc.code))}>인쇄용 QR 내려받기</button>
              <button className="btn ghost" onClick={() => copy(orderUrl(createdAc.code))}>주소 복사</button>
              <Link className="btn" to={`/admin/academies/${createdAc.id}`}>다음: 강좌·교재 지정 →</Link>
            </div>
          </div>
        </Modal>
      )}
      <Toast msg={msg} />
    </>
  )
}

function AcademyEdit() {
  const { id } = useParams()
  const ac = useStore((s) => s.academies.find((a) => a.id === id))
  const books = useStore((s) => s.books)
  const [grade, setGrade] = useState('중2')
  const [cname, setCname] = useState('')
  const [openC, setOpenC] = useState(null)
  if (!ac) return <p>학원을 찾을 수 없습니다. <Link to="/admin/academies">목록으로</Link></p>
  const sorted = [...ac.courses].sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade))
  const cur = openC || sorted[0]?.id
  const course = ac.courses.find((c) => c.id === cur)
  const add = (e) => {
    e.preventDefault()
    const co = addCourse(ac.id, { grade, name: cname.trim() || `${grade} 정규반` })
    setCname(''); setOpenC(co.id)
  }
  return (
    <>
      <div className="page-h">
        <div>
          <Link to="/admin/academies" className="muted small">‹ 학원 목록</Link>
          <h1>{ac.name} <small className="muted">강좌·교재 지정</small></h1>
          <p className="muted">교재는 한 번만 등록하고, 여기서 <b>학년 × 강좌</b>별로 연결만 합니다. 학부모 화면에는 연결된 교재만 보입니다.</p>
        </div>
        <Link className="btn ghost" to={`/a/${ac.code}`} target="_blank">학부모 화면 미리보기 ↗</Link>
      </div>
      <div className="assign">
        <div className="card course-col">
          <b>강좌</b>
          <ul>
            {sorted.map((c) => (
              <li key={c.id} className={c.id === cur ? 'on' : ''} onClick={() => setOpenC(c.id)}>
                <span className="grade">{c.grade}</span>
                <span className="grow">{c.name}</span>
                <small>{c.bookIds.length}권</small>
              </li>
            ))}
            {!sorted.length && <li className="muted small">아직 강좌가 없습니다.</li>}
          </ul>
          <form onSubmit={add} className="add-course">
            <select value={grade} onChange={(e) => setGrade(e.target.value)}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select>
            <input placeholder="강좌명 (예: 내신 정규반)" value={cname} onChange={(e) => setCname(e.target.value)} />
            <button className="btn small primary">강좌 추가</button>
          </form>
        </div>
        <div className="card book-col">
          {course ? (
            <>
              <div className="row between">
                <b>{course.grade} · {course.name} — 지정 교재 {course.bookIds.length}권</b>
                <button className="btn small text danger-t" onClick={() => { if (confirm('이 강좌를 삭제할까요?')) { removeCourse(ac.id, course.id); setOpenC(null) } }}>강좌 삭제</button>
              </div>
              {LEVELS.map((lv) => (
                <div key={lv} className="lv-group">
                  <small className="muted">{lv}</small>
                  <div className="pick-grid">
                    {books.filter((b) => b.level === lv).map((b) => {
                      const on = course.bookIds.includes(b.id)
                      return (
                        <label key={b.id} className={'pick' + (on ? ' on' : '')}>
                          <input type="checkbox" checked={on} onChange={() => toggleCourseBook(ac.id, course.id, b.id)} />
                          <Cover book={b} size="xs" />
                          <span><b>{b.title}</b><small>{b.publisher} · {won(b.price)}{b.stock !== '판매중' ? ' · ' + b.stock : ''}</small></span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}
            </>
          ) : <p className="muted">왼쪽에서 강좌를 추가하세요.</p>}
        </div>
      </div>
    </>
  )
}

// ================= 교재 =================
const EMPTY = { title: '', publisher: '', subject: '수학', level: '중등', listPrice: 15000, price: 13500, stock: '판매중', desc: '' }

function Books() {
  const { books, academies } = useStore()
  const [edit, setEdit] = useState(null)
  const [msg, toast] = useToast()
  const usedBy = (id) => academies.filter((a) => a.courses.some((c) => c.bookIds.includes(id)))
  return (
    <>
      <div className="page-h">
        <div><h1>교재</h1><p className="muted">정가·판매가·재고 상태를 바꾸면 이 교재를 쓰는 모든 학원 화면에 바로 반영됩니다.</p></div>
        <button className="btn primary" onClick={() => setEdit(EMPTY)}>+ 교재 등록</button>
      </div>
      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th></th><th>교재명</th><th>과목 · 과정</th><th className="r">정가</th><th className="r">판매가</th><th>재고 상태</th><th>사용 학원</th><th></th></tr></thead>
          <tbody>
            {books.map((b) => {
              const u = usedBy(b.id)
              return (
                <tr key={b.id} className="static">
                  <td><Cover book={b} size="xs" /></td>
                  <td><b>{b.title}</b><small>{b.publisher}</small></td>
                  <td>{b.subject} · {b.level}</td>
                  <td className="r muted">{won(b.listPrice)}</td>
                  <td className="r"><b>{won(b.price)}</b></td>
                  <td>
                    <select className={'stock-sel ' + (b.stock === '품절' ? 'out' : b.stock === '품절임박' ? 'low' : '')} value={b.stock}
                      onChange={(e) => { saveBook({ id: b.id, stock: e.target.value }); toast(`'${b.title}' → ${e.target.value} (학원 ${u.length}곳에 반영)`) }}>
                      {['판매중', '품절임박', '품절'].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>{u.length ? <span title={u.map((a) => a.name).join(', ')}>{u.length}곳</span> : <span className="muted">-</span>}</td>
                  <td><button className="btn small ghost" onClick={() => setEdit(b)}>수정</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {edit && <BookForm book={edit} onClose={() => setEdit(null)} onSaved={(t) => { setEdit(null); toast(t) }} />}
      <Toast msg={msg} />
    </>
  )
}

function BookForm({ book, onClose, onSaved }) {
  const [f, setF] = useState(book)
  const set = (k, num) => (e) => setF({ ...f, [k]: num ? Number(e.target.value.replace(/\D/g, '')) : e.target.value })
  const ok = f.title.trim() && f.publisher.trim() && f.price > 0
  return (
    <Modal title={book.id ? '교재 수정' : '교재 등록'} onClose={onClose}>
      <form className="bookform" onSubmit={(e) => { e.preventDefault(); if (!ok) return; saveBook({ ...f, title: f.title.trim(), publisher: f.publisher.trim() }); onSaved(book.id ? '교재를 수정했습니다' : '교재를 등록했습니다 — 학원·강좌에 지정하면 학부모 화면에 보입니다') }}>
        <label className="field"><span>교재명</span><input value={f.title} onChange={set('title')} autoFocus /></label>
        <label className="field"><span>출판사</span><input value={f.publisher} onChange={set('publisher')} /></label>
        <div className="row gap">
          <label className="field grow"><span>과목</span><select value={f.subject} onChange={set('subject')}>{['국어', '영어', '수학', '과학', '사회'].map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="field grow"><span>과정</span><select value={f.level} onChange={set('level')}>{LEVELS.map((s) => <option key={s}>{s}</option>)}</select></label>
        </div>
        <div className="row gap">
          <label className="field grow"><span>정가</span><input inputMode="numeric" value={f.listPrice} onChange={set('listPrice', 1)} /></label>
          <label className="field grow"><span>판매가</span><input inputMode="numeric" value={f.price} onChange={set('price', 1)} /></label>
          <label className="field grow"><span>재고 상태</span><select value={f.stock} onChange={set('stock')}>{['판매중', '품절임박', '품절'].map((s) => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label className="field"><span>소개</span><textarea rows={3} value={f.desc} onChange={set('desc')} /></label>
        <div className="row gap end"><button type="button" className="btn ghost" onClick={onClose}>취소</button><button className="btn primary" disabled={!ok}>저장</button></div>
      </form>
    </Modal>
  )
}

// ================= 피드백 =================
function Feedback() {
  const { feedback, academies } = useStore()
  const list = [...feedback].sort((a, b) => b.createdAt - a.createdAt)
  const avg = list.length ? (list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(1) : '-'
  return (
    <>
      <div className="page-h"><div><h1>주문 피드백</h1><p className="muted">주문 완료 화면에서 학부모가 남긴 별점과 한 줄 의견입니다.</p></div></div>
      <div className="kpis"><div><small>평균 별점</small><b>★ {avg}</b></div><div><small>의견</small><b>{list.length}<em>건</em></b></div></div>
      <div className="fb-list">
        {list.map((f) => (
          <div key={f.id} className="card fb">
            <span className="stars-s">{'★'.repeat(f.rating)}<span className="muted">{'★'.repeat(5 - f.rating)}</span></span>
            <p>{f.text || <span className="muted">(의견 없음)</span>}</p>
            <small className="muted">{academies.find((a) => a.id === f.academyId)?.name} · 주문 {f.orderId} · {fmtDate(f.createdAt)}</small>
          </div>
        ))}
      </div>
    </>
  )
}
