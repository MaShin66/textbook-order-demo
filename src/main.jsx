import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import './styles.css'
import Home from './Home.jsx'
import { AcademyHome, BookDetail, Cart, Checkout, Done, OrderView, Lookup } from './shop.jsx'
import Admin from './admin.jsx'

function DemoBar() {
  return (
    <div className="demobar" role="note">
      <b>데모</b> — 결제는 실제로 이뤄지지 않습니다<span className="long"> · 학원·교재·주문은 모두 가상의 샘플입니다</span>
    </div>
  )
}

function NotFound() {
  return (
    <div className="shop"><div className="empty" style={{ marginTop: 80 }}>
      <p>페이지를 찾을 수 없습니다.</p><Link className="btn" to="/">처음으로</Link>
    </div></div>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <DemoBar />
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/a/:code" element={<AcademyHome />} />
      <Route path="/a/:code/book/:bookId" element={<BookDetail />} />
      <Route path="/a/:code/cart" element={<Cart />} />
      <Route path="/a/:code/checkout" element={<Checkout />} />
      <Route path="/done/:key" element={<Done />} />
      <Route path="/o/:key" element={<OrderView />} />
      <Route path="/lookup" element={<Lookup />} />
      <Route path="/admin/*" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
)
