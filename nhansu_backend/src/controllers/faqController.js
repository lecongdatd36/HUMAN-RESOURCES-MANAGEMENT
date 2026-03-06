const ApiResponse = require('../utils/response');
const faqs = require('../data/faq.json');
const departmentRepo = require('../repositories/departmentRepo');

const normalize = (text = '') =>
  text
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // bỏ dấu để tìm tốt hơn

// Từ đồng nghĩa/viết tắt
const synonyms = {
  'nghi phep': ['nghỉ phép', 'xin nghi', 'don nghi', 'nghi'],
  'cham cong': ['chấm công', 'checkin', 'checkout', 'qr', 'quét'],
  'luong': ['lương', 'salary', 'payroll', 'bang luong', 'tien luong'],
  'chat': ['tin nhan', 'nhắn', 'tro chuyen', 'message'],
  'thong bao': ['notification', 'chuong', 'badge'],
  'profile': ['hồ sơ', 'thong tin', 'ca nhan'],
  'admin': ['quan ly', 'hr', 'manager'],
  'loi': ['error', 'bug', 'sai', 'khong duoc'],
};

// Mở rộng từ khóa với synonyms
const expandTerms = (terms) => {
  const expanded = new Set(terms);
  terms.forEach((term) => {
    Object.keys(synonyms).forEach((key) => {
      if (synonyms[key].includes(term) || term.includes(key)) {
        synonyms[key].forEach((syn) => expanded.add(syn));
        expanded.add(key);
      }
    });
  });
  return Array.from(expanded);
};

// Tính điểm match (fuzzy)
const calculateScore = (text, terms) => {
  const normalized = normalize(text);
  let score = 0;
  
  terms.forEach((term) => {
    // Exact match = điểm cao nhất
    if (normalized.includes(term)) {
      score += 10;
    }
    // Partial match (chứa một phần)
    else if (term.length > 2) {
      for (let i = 0; i <= normalized.length - term.length; i++) {
        const substr = normalized.substring(i, i + term.length);
        if (substr === term) {
          score += 5;
          break;
        }
      }
    }
  });
  
  return score;
};

exports.search = async (req, res) => {
  try {
    const q = normalize(req.query.q || '');
    const terms = q.split(/\s+/).filter(Boolean);
    
    // Xử lý câu hỏi chào hỏi/ngắn
    if (terms.length === 0 || (terms.length === 1 && ['chao', 'xin chao', 'hello', 'hi'].includes(terms[0]))) {
      const greeting = faqs.find((f) => f.id === 61) || faqs[0];
      return ApiResponse.success(res, [greeting], 'Tìm FAQ thành công');
    }
    
    if (['cam on', 'thank', 'thanks'].some((w) => q.includes(w))) {
      const thanks = faqs.find((f) => f.id === 62) || faqs[0];
      return ApiResponse.success(res, [thanks], 'Tìm FAQ thành công');
    }

    // 🆕 Xử lý câu hỏi về phòng ban (từ database)
    const deptKeywords = [
      'phong ban', 'department', 'phong', 'ban',
      'so phong ban', 'co bao nhieu phong ban', 'cong ty co bao nhieu phong ban',
      'danh sach phong ban', 'cac phong ban', 'phong ban nao',
      'bao nhieu phong', 'so luong phong ban', 'co may phong ban'
    ];
    const isDeptQuestion = deptKeywords.some((keyword) => q.includes(keyword)) ||
      (q.includes('bao nhieu') && (q.includes('phong') || q.includes('ban'))) ||
      (q.includes('co may') && (q.includes('phong') || q.includes('ban'))) ||
      (q.includes('danh sach') && (q.includes('phong') || q.includes('ban')));
    
    if (isDeptQuestion) {
      try {
        const departments = await departmentRepo.getAll();
        const count = departments.length;
        
        let answer = '';
        if (count > 0) {
          answer = `Công ty hiện có ${count} phòng ban: `;
          const deptNames = departments.map((d) => d.name).join(', ');
          answer += deptNames + '.';
          
          // Thêm thông tin trưởng phòng nếu có
          const deptsWithManager = departments.filter((d) => d.manager_name);
          if (deptsWithManager.length > 0) {
            answer += '\n\nTrưởng phòng: ';
            const managerInfo = deptsWithManager
              .map((d) => `${d.name} - ${d.manager_name}`)
              .join(', ');
            answer += managerInfo + '.';
          }
        } else {
          answer = 'Hiện tại chưa có phòng ban nào trong hệ thống.';
        }
        
        const dynamicAnswer = {
          id: 1000,
          question: 'Công ty có bao nhiêu phòng ban?',
          answer: answer,
          tags: ['phong ban', 'department', 'so luong', 'danh sach'],
        };
        return ApiResponse.success(res, [dynamicAnswer], 'Tìm FAQ thành công');
      } catch (deptErr) {
        console.error('❌ Error getting departments:', deptErr);
        // Fallback về tìm kiếm FAQ thông thường
      }
    }

    // Mở rộng từ khóa
    const expandedTerms = expandTerms(terms);

    let results = faqs.map((f) => {
      // Tính điểm cho question (quan trọng nhất)
      const questionScore = calculateScore(f.question, expandedTerms) * 3;
      
      // Tính điểm cho tags
      const tagsText = (f.tags || []).join(' ');
      const tagsScore = calculateScore(tagsText, expandedTerms) * 2;
      
      // Tính điểm cho answer
      const answerScore = calculateScore(f.answer, expandedTerms);
      
      // Tổng điểm
      const totalScore = questionScore + tagsScore + answerScore;
      
      return { ...f, score: totalScore };
    });

    // Lọc kết quả có điểm > 0
    results = results.filter((r) => r.score > 0);

    // Sắp xếp theo điểm giảm dần
    results.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.id - b.id;
    });

    // Trả về top 5 kết quả tốt nhất
    const topResults = results.slice(0, 5).map(({ score, ...rest }) => rest);

    // Nếu không có kết quả, trả về câu trả lời mặc định
    if (topResults.length === 0) {
      const defaultAnswer = {
        id: 999,
        question: 'Không tìm thấy câu trả lời',
        answer: 'Xin lỗi, tôi chưa hiểu câu hỏi của bạn. Hãy thử hỏi về: nghỉ phép, chấm công, lương, chat, thông báo, hoặc hồ sơ. Hoặc liên hệ Admin để được hỗ trợ.',
        tags: ['help', 'support', 'admin'],
      };
      return ApiResponse.success(res, [defaultAnswer], 'Tìm FAQ thành công');
    }

    return ApiResponse.success(res, topResults, 'Tìm FAQ thành công');
  } catch (err) {
    console.error('❌ faq search:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};





