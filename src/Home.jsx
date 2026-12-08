import { Link } from 'react-router-dom'
import { useStore, orderUrl } from './store.js'
import { QrImg } from './qr.jsx'

export default function Home() {
  const academies = useStore((s) => s.academies.filter((a) => a.active))
  return (
    <div className="home">
      <header className="home-head">
        <span className="brand"><span className="logo-dot" /> 학원 교재 주문몰 <em>데모</em></span>
        <Link to="/admin" className="btn small ghost">관리자 화면</Link>
      </header>
      <section className="home-hero">
        <h1>QR 한 번이면, 우리 학원 교재만.</h1>
        <p>학원마다 전용 주소와 QR이 만들어지고, 학부모는 로그인 없이 학년·강좌별 지정 교재를 골라 주문합니다. 주문은 관리자 집계표로 모이고, 배송 상태를 바꾸면 학부모 조회 화면에 바로 반영됩니다.</p>
        <ol className="flow">
          <li><b>1</b>휴대폰으로 아래 QR을 찍거나 링크를 눌러 학부모 화면 열기</li>
          <li><b>2</b>학년 → 강좌 → 교재 담기 → <span className="demo-badge">데모 결제</span></li>
          <li><b>3</b><Link to="/admin">관리자 화면</Link>에서 방금 주문 확인 → 배송 상태 변경</li>
          <li><b>4</b>다시 학부모 화면의 ‘내 주문 보기’에서 상태 변화 확인</li>
        </ol>
      </section>

      <h2 className="home-h2">학부모 주문 화면 <small>— 샘플 학원 {academies.length}곳</small></h2>
      <div className="ac-cards">
        {academies.map((a) => (
          <div className="ac-card" key={a.id}>
            <QrImg text={orderUrl(a.code)} size={132} />
            <div className="ac-card-b">
              <b>{a.name}</b>
              <small>{a.region} · 강좌 {a.courses.length}개</small>
              <code>/a/{a.code}</code>
              <Link className="btn primary small" to={`/a/${a.code}`}>주문 화면 열기</Link>
            </div>
          </div>
        ))}
      </div>

      <div className="home-grid">
        <Link to="/admin" className="home-tile">
          <b>관리자(총판) 화면 →</b>
          <span>학원 등록하면 주소·QR 즉시 생성 · 교재를 학원×학년×강좌로 지정 · 주문 집계표와 엑셀(CSV) · 배송 상태 일괄 변경 · 환불 처리</span>
        </Link>
        <Link to="/lookup" className="home-tile">
          <b>비로그인 주문 조회 →</b>
          <span>휴대폰 번호 + 주문번호로 조회. 같은 기기로 다시 들어오면 최근 주문이 자동으로 보입니다.</span>
        </Link>
      </div>

      <footer className="home-foot">
        이 페이지는 제안용 데모입니다. 학원·교재·출판사·주문자는 모두 가상의 샘플이며, 결제는 실제로 이뤄지지 않습니다.
        데이터는 이 브라우저에만 저장되어 다른 사람과 공유되지 않습니다.
        <br />실서비스 구성: React(Next.js) · Node.js · PostgreSQL · 포트원(PG) · AWS
      </footer>
    </div>
  )
}
