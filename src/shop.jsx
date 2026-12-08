import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  useStore, useCart, cartAdd, cartClear, placeOrder, findOrder, myOrderKeys, addFeedback,
  won, fmtDate, maskPhone, PAY_METHODS, STATUSES, GRADES,
} from './store.js'

export function Cover({ book, size = 'md' }) {
  return (
    <div className={'cover cover-' + size} style={{ '--c': book.color }}>
      <span className="cover-pub">{book.publisher}</span>
      <span className="cover-title">{book.title}</span>
      <span className="cover-sub">{book.subject} · {book.level}</span>
    </div>
  )
}

function useAcademy() {
  const { code } = useParams()
  const ac = useStore((s) => s.academies.find((a) => a.code === code))
  return ac
}

function Closed({ ac }) {
  return (
    <div className="shop"><div className="empty" style={{ marginTop: 80 }}>
      <div className="empty-ico">🔒</div>
      <p>{ac ? `${ac.name}의 주문 링크가 현재 닫혀 있습니다.` : '존재하지 않는 주문 링크입니다.'}</p>
      <p className="muted">학원에 새 링크를 문의해 주세요.</p>
      <Link className="btn ghost" to="/lookup">주문 조회하기</Link>
    </div></div>
  )
}

function ShopHeader({ ac, back, title }) {
  const nav = useNavigate()
  const cart = useCart(ac.id)
  const count = Object.values(cart.items).reduce((a, b) => a + b, 0)
  return (
    <header className="shop-head">
      {back ? <button className="icon-btn" onClick={() => nav(back === true ? -1 : back)} aria-label="뒤로">‹</button> : <span className="logo-dot" />}
      <div className="shop-head-t">
        <small>{ac.name}</small>
        <b>{title || '교재 주문'}</b>
      </div>
      <Link className="icon-btn cart-btn" to={`/a/${ac.code}/cart`} aria-label="장바구니">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="10" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /></svg>
        {count > 0 && <i>{count}</i>}
      </Link>
    </header>
  )
}

function RecentOrders() {
  const orders = useStore((s) => s.orders)
  const mine = myOrderKeys().map((k) => orders.find((o) => o.id === k.id && o.viewKey === k.key)).filter(Boolean)
  if (!mine.length) return null
  const o = mine[0]
  return (
    <Link to={`/o/${o.viewKey}`} className="recent">
      <div>
        <small>이 기기의 최근 주문</small>
        <b>{o.id} · {o.items.length}종</b>
      </div>
      <StatusPill s={o.status} />
      {mine.length > 1 && <span className="muted small">외 {mine.length - 1}건</span>}
    </Link>
  )
}

export function StatusPill({ s }) {
  const cls = { 결제완료: 'blue', 배송준비: 'amber', 배송중: 'violet', 배송완료: 'green', 환불완료: 'gray' }[s]
  return <span className={'pill ' + cls}>{s}</span>
}

// ---------- 학원 주문 첫 화면 ----------
export function AcademyHome() {
  const ac = useAcademy()
  const books = useStore((s) => s.books)
  const cart = useCart(ac?.id)
  const [sp, setSp] = useSearchParams()
  if (!ac || !ac.active) return <Closed ac={ac} />

  const grades = GRADES.filter((g) => ac.courses.some((c) => c.grade === g))
  const grade = sp.get('g') || null
  const courses = ac.courses.filter((c) => c.grade === grade)
  const courseId = sp.get('c') || (courses.length === 1 ? courses[0].id : null)
  const course = ac.courses.find((c) => c.id === courseId)
  const list = course ? course.bookIds.map((id) => books.find((b) => b.id === id)).filter(Boolean) : []
  const count = Object.values(cart.items).reduce((a, b) => a + b, 0)
  const total = Object.entries(cart.items).reduce((s, [id, q]) => s + (books.find((b) => b.id === id)?.price || 0) * q, 0)

  return (
    <div className="shop">
      <ShopHeader ac={ac} />
      <section className="hero">
        <span className="tag">학원 전용 주문 페이지</span>
        <h1>{ac.name}</h1>
        <p>학년과 강좌를 고르면 <b>선생님이 지정한 교재만</b> 보여 드려요. 로그인 없이 주문하고, 교재는 학원으로 일괄 배송됩니다.</p>
      </section>
      <RecentOrders />

      <section className="step">
        <h2><span>1</span>학년 선택</h2>
        <div className="chips">
          {grades.map((g) => (
            <button key={g} className={'chip' + (g === grade ? ' on' : '')} onClick={() => setSp({ g })}>{g}</button>
          ))}
        </div>
      </section>

      {grade && (
        <section className="step">
          <h2><span>2</span>강좌 선택</h2>
          <div className="course-list">
            {courses.map((c) => (
              <button key={c.id} className={'course' + (c.id === courseId ? ' on' : '')} onClick={() => setSp({ g: grade, c: c.id })}>
                <b>{c.name}</b>
                <small>지정 교재 {c.bookIds.length}권</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {course && (
        <section className="step">
          <h2><span>3</span>지정 교재 <em>{list.length}권</em></h2>
          {list.length === 0 && <p className="muted">아직 지정된 교재가 없습니다.</p>}
          <div className="book-list">
            {list.map((b) => {
              const inCart = cart.items[b.id] || 0
              const soldout = b.stock === '품절'
              return (
                <div key={b.id} className="book-row">
                  <Link to={`/a/${ac.code}/book/${b.id}?c=${course.id}`}><Cover book={b} size="sm" /></Link>
                  <div className="book-info">
                    <Link to={`/a/${ac.code}/book/${b.id}?c=${course.id}`} className="book-title">{b.title}</Link>
                    <small>{b.publisher}</small>
                    <div className="price">
                      {b.listPrice > b.price && <s>{won(b.listPrice)}</s>}
                      <b>{won(b.price)}</b>
                      {b.stock !== '판매중' && <span className={'stock ' + (soldout ? 'out' : 'low')}>{b.stock}</span>}
                    </div>
                  </div>
                  <button className={'add' + (inCart ? ' on' : '')} disabled={soldout}
                    onClick={() => cartAdd(ac.id, course.id, b.id, inCart ? -inCart : 1)}>
                    {soldout ? '품절' : inCart ? '✓ 담김' : '담기'}
                  </button>
                </div>
              )
            })}
          </div>
          {list.filter((b) => b.stock !== '품절').length > 1 && (
            <button className="btn ghost full" onClick={() => list.forEach((b) => b.stock !== '품절' && !cart.items[b.id] && cartAdd(ac.id, course.id, b.id, 1))}>
              지정 교재 한 번에 담기
            </button>
          )}
        </section>
      )}

      {!grade && <p className="hint">👆 자녀의 학년을 먼저 선택해 주세요.</p>}
      <div className="foot-space" />
      <footer className="shop-foot">
        <Link to="/lookup">주문 조회</Link>
        <span>·</span>
        <span>문의: 학원 또는 교재 공급처</span>
      </footer>
      {count > 0 && (
        <div className="bottom-bar">
          <Link className="btn primary full" to={`/a/${ac.code}/cart`}>
            장바구니 {count}권 · {won(total)} <span className="arrow">→</span>
          </Link>
        </div>
      )}
    </div>
  )
}

// ---------- 교재 상세 ----------
export function BookDetail() {
  const ac = useAcademy()
  const { bookId } = useParams()
  const [sp] = useSearchParams()
  const book = useStore((s) => s.books.find((b) => b.id === bookId))
  const cart = useCart(ac?.id)
  const nav = useNavigate()
  if (!ac || !ac.active) return <Closed ac={ac} />
  if (!book) return <Closed ac={ac} />
  const courseId = sp.get('c')
  const course = ac.courses.find((c) => c.id === courseId)
  const inCart = cart.items[book.id] || 0
  const soldout = book.stock === '품절'
  const off = Math.round((1 - book.price / book.listPrice) * 100)
  return (
    <div className="shop">
      <ShopHeader ac={ac} back title="교재 상세" />
      <div className="detail-cover"><Cover book={book} size="lg" /></div>
      <section className="detail">
        {course && <span className="tag">{course.name} 지정 교재</span>}
        <h1>{book.title}</h1>
        <p className="muted">{book.publisher} · {book.subject} · {book.level}</p>
        <div className="price big">
          {off > 0 && <em>{off}%</em>}
          <b>{won(book.price)}</b>
          {off > 0 && <s>{won(book.listPrice)}</s>}
        </div>
        {book.stock !== '판매중' && <p className={'stock-line ' + (soldout ? 'out' : 'low')}>{soldout ? '현재 품절입니다. 입고되면 학원을 통해 안내드려요.' : '재고가 얼마 남지 않았어요.'}</p>}
        <dl className="spec">
          <dt>출판사</dt><dd>{book.publisher}</dd>
          <dt>과목</dt><dd>{book.subject}</dd>
          <dt>쪽수</dt><dd>{book.pages}쪽</dd>
          <dt>배송</dt><dd>학원으로 일괄 배송 (배송비 없음)</dd>
        </dl>
        <h3>교재 소개</h3>
        <p className="desc">{book.desc}</p>
      </section>
      <div className="foot-space" />
      <div className="bottom-bar">
        {inCart ? (
          <div className="row gap">
            <button className="btn ghost" onClick={() => cartAdd(ac.id, courseId, book.id, -inCart)}>빼기</button>
            <Link className="btn primary grow" to={`/a/${ac.code}/cart`}>장바구니 보기 ({inCart}권 담김)</Link>
          </div>
        ) : (
          <button className="btn primary full" disabled={soldout} onClick={() => { cartAdd(ac.id, courseId, book.id, 1); nav(-1) }}>
            {soldout ? '품절' : `장바구니 담기 · ${won(book.price)}`}
          </button>
        )}
      </div>
    </div>
  )
}

// ---------- 장바구니 ----------
function useCartLines(ac) {
  const books = useStore((s) => s.books)
  const cart = useCart(ac?.id)
  const lines = Object.entries(cart.items).map(([id, qty]) => ({ book: books.find((b) => b.id === id), qty })).filter((l) => l.book)
  const total = lines.reduce((s, l) => s + l.book.price * l.qty, 0)
  const listTotal = lines.reduce((s, l) => s + l.book.listPrice * l.qty, 0)
  return { cart, lines, total, listTotal }
}

export function Cart() {
  const ac = useAcademy()
  const { cart, lines, total, listTotal } = useCartLines(ac)
  if (!ac || !ac.active) return <Closed ac={ac} />
  const course = ac.courses.find((c) => c.id === cart.courseId)
  return (
    <div className="shop">
      <ShopHeader ac={ac} back={`/a/${ac.code}`} title="장바구니" />
      {lines.length === 0 ? (
        <div className="empty">
          <div className="empty-ico">🛒</div>
          <p>장바구니가 비어 있어요.</p>
          <Link className="btn" to={`/a/${ac.code}`}>교재 고르러 가기</Link>
        </div>
      ) : (
        <>
          {course && <p className="cart-course">📘 {course.grade} · {course.name}</p>}
          <div className="cart-list">
            {lines.map(({ book, qty }) => (
              <div className="cart-row" key={book.id}>
                <Cover book={book} size="xs" />
                <div className="book-info">
                  <span className="book-title">{book.title}</span>
                  <small>{book.publisher}</small>
                  <b>{won(book.price * qty)}</b>
                </div>
                <div className="qty">
                  <button onClick={() => cartAdd(ac.id, null, book.id, -1)} aria-label="하나 빼기">−</button>
                  <span>{qty}</span>
                  <button onClick={() => cartAdd(ac.id, null, book.id, 1)} aria-label="하나 더">+</button>
                </div>
              </div>
            ))}
          </div>
          <div className="sum-box">
            <div><span>교재 정가</span><span>{won(listTotal)}</span></div>
            <div><span>할인</span><span className="minus">−{won(listTotal - total)}</span></div>
            <div><span>배송비</span><span>0원 (학원 일괄 배송)</span></div>
            <div className="total"><span>결제 예정 금액</span><b>{won(total)}</b></div>
          </div>
          <div className="foot-space" />
          <div className="bottom-bar">
            <Link className="btn primary full" to={`/a/${ac.code}/checkout`}>{won(total)} 주문하기</Link>
          </div>
        </>
      )}
    </div>
  )
}

// ---------- 주문서 + 데모 결제 ----------
export function Checkout() {
  const ac = useAcademy()
  const { cart, lines, total } = useCartLines(ac)
  const nav = useNavigate()
  const [f, setF] = useState({ studentName: '', buyerName: '', phone: '', memo: '', agree: false, payMethod: PAY_METHODS[0] })
  const [paying, setPaying] = useState(false)
  const [touched, setTouched] = useState(false)
  if (!ac || !ac.active) return <Closed ac={ac} />
  if (!lines.length && !paying) return <Cart />

  const phoneOk = /^01[016789]-?\d{3,4}-?\d{4}$/.test(f.phone.trim())
  const ok = f.studentName.trim() && f.buyerName.trim() && phoneOk && f.agree
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const fmtPhone = (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 11)
    setF({ ...f, phone: d.length > 7 ? `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d })
  }
  const pay = () => {
    setTouched(true)
    if (!ok) return
    setPaying(true)
    setTimeout(() => {
      const o = placeOrder({
        academyId: ac.id, courseId: cart.courseId,
        items: lines.map((l) => ({ bookId: l.book.id, qty: l.qty, price: l.book.price })),
        studentName: f.studentName.trim(), buyerName: f.buyerName.trim(), phone: f.phone.trim(),
        payMethod: f.payMethod, memo: f.memo.trim(),
      })
      cartClear(ac.id)
      nav(`/done/${o.viewKey}`, { replace: true })
    }, 1400)
  }
  return (
    <div className="shop">
      <ShopHeader ac={ac} back title="주문서" />
      <section className="form-sec">
        <h2>주문 교재 <em>{lines.length}종</em></h2>
        <ul className="mini-lines">
          {lines.map(({ book, qty }) => <li key={book.id}><span>{book.title} × {qty}</span><span>{won(book.price * qty)}</span></li>)}
        </ul>
      </section>
      <section className="form-sec">
        <h2>수강생·주문자 정보</h2>
        <label className="field"><span>수강생 이름</span>
          <input value={f.studentName} onChange={set('studentName')} placeholder="예: 김하늘" autoComplete="off" />
          {touched && !f.studentName.trim() && <i>수강생 이름을 입력해 주세요</i>}
        </label>
        <label className="field"><span>주문자(보호자) 이름</span>
          <input value={f.buyerName} onChange={set('buyerName')} placeholder="예: 김보호" autoComplete="off" />
          {touched && !f.buyerName.trim() && <i>주문자 이름을 입력해 주세요</i>}
        </label>
        <label className="field"><span>휴대폰 번호</span>
          <input value={f.phone} onChange={fmtPhone} placeholder="010-0000-0000" inputMode="numeric" autoComplete="off" />
          <small>주문 조회와 배송 안내에 쓰여요. (데모에서는 아무 번호나 입력해도 됩니다)</small>
          {touched && !phoneOk && <i>휴대폰 번호를 확인해 주세요</i>}
        </label>
        <label className="field"><span>요청 사항 <small>(선택)</small></span>
          <input value={f.memo} onChange={set('memo')} placeholder="예: 화요일 반으로 전달 부탁드려요" />
        </label>
        <div className="ship-note">📦 교재는 <b>{ac.name}</b>으로 일괄 배송되어 수업 시간에 전달됩니다.</div>
      </section>
      <section className="form-sec">
        <h2>결제 수단</h2>
        <div className="pay-grid">
          {PAY_METHODS.map((m) => (
            <button key={m} className={'pay' + (f.payMethod === m ? ' on' : '')} onClick={() => setF({ ...f, payMethod: m })}>{m}</button>
          ))}
        </div>
        <p className="muted small">실서비스에서는 포트원(PG)을 통해 위 결제수단으로 결제됩니다.</p>
      </section>
      <section className="form-sec">
        <label className="check">
          <input type="checkbox" checked={f.agree} onChange={set('agree')} />
          <span>주문 내용을 확인했으며 개인정보 수집·이용에 동의합니다. <small>(데모)</small></span>
        </label>
        {touched && !f.agree && <i className="err">동의가 필요합니다</i>}
      </section>
      <div className="sum-box"><div className="total"><span>최종 결제 금액</span><b>{won(total)}</b></div></div>
      <div className="foot-space" />
      <div className="bottom-bar">
        <button className="btn primary full" onClick={pay} disabled={paying}>
          <span className="demo-badge">데모 결제</span> {won(total)} 결제하기
        </button>
      </div>
      {paying && (
        <div className="overlay">
          <div className="paysheet">
            <div className="spinner" />
            <b>{f.payMethod} 결제 진행 중…</b>
            <p className="muted small">데모입니다. 실제 결제는 이뤄지지 않습니다.</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ---------- 주문 완료 ----------
export function Done() {
  const { key } = useParams()
  const o = useStore((s) => s.orders.find((x) => x.viewKey === key))
  const ac = useStore((s) => s.academies.find((a) => a.id === o?.academyId))
  const fb = useStore((s) => s.feedback.find((x) => x.orderId === o?.id))
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  if (!o) return <OrderView />
  const link = `${location.origin}${import.meta.env.BASE_URL}o/${o.viewKey}`
  return (
    <div className="shop">
      <section className="done">
        <div className="check-anim">✓</div>
        <h1>주문이 완료되었어요</h1>
        <p className="muted">{ac?.name}으로 배송되면 수업 시간에 받아 볼 수 있어요.</p>
        <div className="order-no">
          <small>주문번호</small>
          <b>{o.id}</b>
        </div>
        <p className="small muted">다른 기기에서는 <b>휴대폰 번호 + 주문번호</b>로 조회할 수 있어요.<br />이 기기로 다시 들어오면 최근 주문이 자동으로 보여요.</p>
        <div className="col gap">
          <Link className="btn primary full" to={`/o/${o.viewKey}`}>내 주문 보기</Link>
          <button className="btn ghost full" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true) }}>
            {copied ? '링크를 복사했어요' : '주문 확인 링크 복사'}
          </button>
          {ac && <Link className="btn text full" to={`/a/${ac.code}`}>교재 더 보기</Link>}
        </div>
      </section>
      <section className="feedback">
        {fb ? <p>소중한 의견 감사합니다 🙏</p> : (
          <>
            <b>주문은 편하셨나요?</b>
            <div className="stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)} aria-label={n + '점'}>★</button>
              ))}
            </div>
            {rating > 0 && (
              <div className="row gap">
                <input className="grow" value={text} onChange={(e) => setText(e.target.value)} placeholder="한 줄 의견 (선택)" />
                <button className="btn" onClick={() => addFeedback(o.id, rating, text.trim())}>보내기</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

// ---------- 주문 상세 (비로그인 열람) ----------
export function OrderView({ order }) {
  const { key } = useParams()
  const o = useStore((s) => order || s.orders.find((x) => x.viewKey === key))
  const ac = useStore((s) => s.academies.find((a) => a.id === o?.academyId))
  const books = useStore((s) => s.books)
  if (!o) return (
    <div className="shop"><div className="empty" style={{ marginTop: 80 }}>
      <p>주문을 찾을 수 없습니다.</p><Link className="btn" to="/lookup">주문 조회하기</Link>
    </div></div>
  )
  const course = ac?.courses.find((c) => c.id === o.courseId)
  const steps = STATUSES.slice(0, 4)
  const cur = steps.indexOf(o.status)
  return (
    <div className="shop">
      <header className="shop-head">
        <Link className="icon-btn" to={ac ? `/a/${ac.code}` : '/lookup'} aria-label="뒤로">‹</Link>
        <div className="shop-head-t"><small>{ac?.name}</small><b>주문 상세</b></div>
        <span style={{ width: 40 }} />
      </header>
      <section className="form-sec">
        <div className="row between">
          <div><small className="muted">주문번호</small><div className="mono">{o.id}</div></div>
          <StatusPill s={o.status} />
        </div>
        {o.status === '환불완료' ? (
          <div className="refund-note">환불이 완료되었습니다 · {fmtDate(o.refundedAt)}<br /><small>{o.payMethod} 결제가 취소되었습니다.</small></div>
        ) : (
          <ol className="timeline">
            {steps.map((s, i) => {
              const h = o.history.find((x) => x.status === s)
              return (
                <li key={s} className={i <= cur ? 'reached' : ''}>
                  <span className="dot" />
                  <b>{s}</b>
                  <small>{h ? fmtDate(h.at) : ''}</small>
                </li>
              )
            })}
          </ol>
        )}
      </section>
      <section className="form-sec">
        <h2>주문 교재</h2>
        <ul className="mini-lines">
          {o.items.map((it) => {
            const b = books.find((x) => x.id === it.bookId)
            return <li key={it.bookId}><span>{b?.title || '교재'} × {it.qty}</span><span>{won(it.price * it.qty)}</span></li>
          })}
          <li className="total"><span>결제 금액</span><b>{won(o.total)}</b></li>
        </ul>
      </section>
      <section className="form-sec">
        <dl className="spec">
          <dt>학원·강좌</dt><dd>{ac?.name}{course ? ` · ${course.name}` : ''}</dd>
          <dt>수강생</dt><dd>{o.studentName}</dd>
          <dt>주문자</dt><dd>{o.buyerName} · {maskPhone(o.phone)}</dd>
          <dt>결제</dt><dd>{o.payMethod} · {fmtDate(o.createdAt)}</dd>
          <dt>배송</dt><dd>학원으로 일괄 배송</dd>
        </dl>
      </section>
      <p className="hint small">환불·변경 문의는 학원 또는 교재 공급처로 연락해 주세요.</p>
    </div>
  )
}

// ---------- 주문 조회 ----------
export function Lookup() {
  const [phone, setPhone] = useState('')
  const [no, setNo] = useState('')
  const [err, setErr] = useState('')
  const [found, setFound] = useState(null)
  const orders = useStore((s) => s.orders)
  const academies = useStore((s) => s.academies)
  const mine = useMemo(() => myOrderKeys().map((k) => orders.find((o) => o.id === k.id && o.viewKey === k.key)).filter(Boolean), [orders])
  const nav = useNavigate()
  useEffect(() => { if (found) nav(`/o/${found.viewKey}`) }, [found, nav])
  const submit = (e) => {
    e.preventDefault()
    const o = findOrder(phone, no)
    if (!o) setErr('일치하는 주문이 없습니다. 휴대폰 번호와 주문번호를 다시 확인해 주세요.')
    else setFound(o)
  }
  return (
    <div className="shop">
      <header className="shop-head">
        <Link className="icon-btn" to="/" aria-label="처음으로">‹</Link>
        <div className="shop-head-t"><small>로그인 없이</small><b>주문 조회</b></div>
        <span style={{ width: 40 }} />
      </header>
      {mine.length > 0 && (
        <section className="form-sec">
          <h2>이 기기에서 주문한 내역</h2>
          <div className="my-orders">
            {mine.map((o) => (
              <Link key={o.id} to={`/o/${o.viewKey}`} className="my-order">
                <div><b>{o.id}</b><small>{academies.find((a) => a.id === o.academyId)?.name} · {fmtDate(o.createdAt, false)}</small></div>
                <StatusPill s={o.status} />
              </Link>
            ))}
          </div>
        </section>
      )}
      <form className="form-sec" onSubmit={submit}>
        <h2>휴대폰 번호 + 주문번호로 조회</h2>
        <p className="muted small">두 가지가 모두 맞아야 주문이 보여요. 다른 사람의 주문은 볼 수 없습니다.</p>
        <label className="field"><span>휴대폰 번호</span>
          <input value={phone} onChange={(e) => { setPhone(e.target.value); setErr('') }} placeholder="010-0000-0000" inputMode="numeric" />
        </label>
        <label className="field"><span>주문번호</span>
          <input value={no} onChange={(e) => { setNo(e.target.value); setErr('') }} placeholder="예: 261208-01234" />
        </label>
        {err && <i className="err">{err}</i>}
        <button className="btn primary full" disabled={!phone || !no}>조회하기</button>
        {orders.length > 0 && (
          <button type="button" className="btn text full" style={{ height: 40, fontSize: 14 }}
            onClick={() => { const s = orders[orders.length - 1]; setPhone(s.phone); setNo(s.id); setErr('') }}>
            데모: 샘플 주문 번호 채우기
          </button>
        )}
      </form>
    </div>
  )
}
