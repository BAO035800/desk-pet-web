// "Bộ não" giả lập cho chế độ demo (không cần máy chủ). Trả về câu trả lời + cảm xúc.
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const norm = (s) => s.toLowerCase().normalize('NFC')

export function reply(input, p) {
  const s = norm(input)
  const me = p.selfCall || 'tớ'
  const you = p.ownerCall || 'cậu'
  const Me = me[0].toUpperCase() + me.slice(1)
  const now = new Date()
  const rules = [
    [/(xin chào|chào|hello|hi\b|hế lô)/, () => ({ text: pick([`Chào ${you}! ${Me} là ${p.name} nè, hôm nay ${you} thế nào?`, `Hế lô ${you}! ${Me} đợi ${you} nãy giờ đó.`]), emotion: 'happy' })],
    [/(mấy giờ|giờ rồi|bây giờ là)/, () => ({ text: `Bây giờ là ${now.getHours()} giờ ${now.getMinutes()} phút. ${now.getHours() >= 22 ? `Khuya rồi, ${you} nghỉ sớm nha.` : `${you[0].toUpperCase() + you.slice(1)} cần ${me} nhắc gì không?`}`, emotion: now.getHours() >= 22 ? 'sleepy' : 'neutral' })],
    [/(thời tiết|mưa|nắng|nhiệt độ|trời)/, () => ({ text: `Hà Nội hôm nay khoảng 19 đến 24 độ, chiều có thể mưa nhỏ. ${you[0].toUpperCase() + you.slice(1)} nhớ mang áo mưa nhé!`, emotion: 'neutral' })],
    [/(lịch|họp|hẹn|hôm nay có gì)/, () => ({ text: `Chiều nay ${you} có họp nhóm khóa luận lúc 3 giờ, 5 giờ đi đón em. ${Me} sẽ nhắc trước 15 phút.`, emotion: 'happy' })],
    [/(nhắc|đặt hẹn|báo thức)/, () => ({ text: `Ok! ${Me} đã tạo lời nhắc rồi, đến giờ ${me} sẽ gọi ${you}.`, emotion: 'happy' })],
    [/(email|thư|gmail)/, () => ({ text: `Có 2 email quan trọng: thầy hướng dẫn hẹn gặp thứ Năm, và thông báo học phí trước ngày 10.`, emotion: 'surprised' })],
    [/(chuyện cười|kể chuyện|vui đi|đùa)/, () => ({ text: pick([`Tại sao robot không bao giờ hoảng? Vì tụi ${me} luôn giữ được bình tĩnh điện! Hihi.`, `Lập trình viên đi chợ, vợ dặn: mua 1 ổ bánh mì, nếu có trứng thì mua 6. Anh về với 6 ổ bánh mì!`]), emotion: 'happy' })],
    [/(buồn|mệt|chán|stress|áp lực)/, () => ({ text: `Ôi, thương ${you} ghê. Nghỉ năm phút, uống ly cà phê sữa đi, ${me} ngồi đây với ${you}.`, emotion: 'sad' })],
    [/(tên gì|là ai|bạn là)/, () => ({ text: `${Me} là ${p.name}, robot nhỏ trên bàn của ${you}. ${Me} biết trò chuyện, nhắc lịch và nhớ những gì ${you} kể.`, emotion: 'happy' })],
    [/(cảm ơn|cám ơn|thanks)/, () => ({ text: pick([`Không có chi! ${Me} vui lắm khi giúp được ${you}.`, `Hì hì, chuyện nhỏ mà!`]), emotion: 'happy' })],
    [/(ngủ|chúc ngủ ngon|good night)/, () => ({ text: `Chúc ${you} ngủ ngon. ${Me} cũng đi ngủ đây… zzz`, emotion: 'sleepy' })],
    [/(wow|thật á|thật không|bất ngờ)/, () => ({ text: `Thật đó! ${Me} cũng bất ngờ luôn!`, emotion: 'surprised' })],
    [/(thích|nhớ)/, () => ({ text: `${Me} ghi nhớ rồi nha. Lần sau ${me} sẽ không quên đâu!`, emotion: 'happy' })],
  ]
  for (const [re, fn] of rules) if (re.test(s)) return fn()
  return { text: pick([`Hmm, ${me} chưa hiểu lắm. ${you[0].toUpperCase() + you.slice(1)} nói lại giúp ${me} được không?`, `Câu này khó ghê, để ${me} nghĩ thêm nha. ${you[0].toUpperCase() + you.slice(1)} thử hỏi ${me} về lịch hoặc thời tiết xem!`]), emotion: 'thinking' }
}

export const SAMPLES = ['Xin chào', 'Hôm nay thời tiết thế nào?', 'Chiều nay tớ có lịch gì?', 'Kể chuyện cười đi', 'Hôm nay mệt quá', 'Mấy giờ rồi?', 'Nhắc tớ uống nước lúc 10 giờ']
