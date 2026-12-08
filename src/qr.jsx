import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function useQr(text, width = 512) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let live = true
    QRCode.toDataURL(text, { width, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#14243a', light: '#ffffff' } })
      .then((u) => live && setUrl(u))
    return () => { live = false }
  }, [text, width])
  return url
}

export function QrImg({ text, size = 120 }) {
  const url = useQr(text, size * 2)
  return url ? <img className="qr" src={url} width={size} height={size} alt="주문 페이지 QR 코드" /> : <span className="qr" style={{ width: size, height: size }} />
}

// 인쇄용 QR 카드(학원명 + QR + 주소) PNG 내려받기
export async function downloadQrCard(academy, link) {
  const qr = await QRCode.toDataURL(link, { width: 900, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14243a', light: '#ffffff' } })
  const img = new Image()
  img.src = qr
  await img.decode()
  const W = 1200, H = 1600
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#1f3a5f'; g.fillRect(0, 0, W, 220)
  g.fillStyle = '#ffffff'; g.textAlign = 'center'
  g.font = '700 64px Pretendard Variable, sans-serif'
  g.fillText(academy.name, W / 2, 120)
  g.font = '500 36px Pretendard Variable, sans-serif'
  g.fillText('교재 주문', W / 2, 180)
  g.drawImage(img, 150, 300, 900, 900)
  g.fillStyle = '#14243a'
  g.font = '700 52px Pretendard Variable, sans-serif'
  g.fillText('휴대폰 카메라로 찍어 주문하세요', W / 2, 1320)
  g.fillStyle = '#5a6b80'
  g.font = '500 34px Pretendard Variable, sans-serif'
  g.fillText('로그인 없이 · 학년별 지정 교재 · 학원으로 일괄 배송', W / 2, 1390)
  g.font = '500 28px ui-monospace, Menlo, monospace'
  g.fillText(link, W / 2, 1480)
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = `QR_${academy.name}_${academy.code}.png`
  a.click()
}
