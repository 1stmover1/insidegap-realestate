import { Hono } from 'hono'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// --- Mock Data (이미지 및 급매/분양 데이터 강화) ---
// 이미지 URL은 Unsplash의 고화질 부동산 이미지를 사용
const NEWS_DATA = [
  { id: 1, title: '대전 도안 2단계, "마이너스피" 속출... 줍줍 기회인가?', category: '시장동향', date: '2025-05-12', img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' },
  { id: 2, title: '세종시 청약 경쟁률 100:1 재현, "역시 입지다"', category: '분양속보', date: '2025-05-10', img: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' },
  { id: 3, title: '충남 천안/아산 미분양 물량 30% 급감, 바닥 다졌나', category: '분양분석', date: '2025-05-08', img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' },
]

const PROPERTIES = [
  { 
    id: 1, type: 'presale', region: 'daejeon', status: '청약접수중', 
    title: '대전 힐스테이트 도안 리버파크', price: '분양가 6.8억', p_price: 'P 3,000', 
    desc: '호수공원 영구조망, 초품아, 2호선 트램 역세권 예정', 
    img: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    tags: ['핫플레이스', '트램역세권']
  },
  { 
    id: 2, type: 'urgent', region: 'sejong', status: '급매', 
    title: '세종 1생활권 범지기마을 10단지', price: '매매 5.2억', p_price: '-5,000 (급)', 
    desc: '집주인 해외이주 급매, 올수리 확장형, 로얄층', 
    img: 'https://images.unsplash.com/photo-1600596542815-e32cb141d3e6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    tags: ['마이너스피', '초급매']
  },
  { 
    id: 3, type: 'presale', region: 'chungcheong', status: '잔여세대', 
    title: '천안 불당 지웰시티 푸르지오', price: '분양가 5.5억', p_price: '계약금 1천만원', 
    desc: '회사보유분 특별분양, 중도금 무이자 혜택', 
    img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    tags: ['줍줍', '즉시입주']
  },
  { 
    id: 4, type: 'urgent', region: 'daejeon', status: '급급매', 
    title: '둔산동 크로바 아파트', price: '매매 11.5억', p_price: '최고가 대비 -3억', 
    desc: '학군 수요 꾸준, 갭투자 추천, 전세 안고 매매', 
    img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    tags: ['대장주', '갭투자']
  },
  { 
    id: 5, type: 'urgent', region: 'sejong', status: '경매임박', 
    title: '나성동 트리쉐이드 주상복합', price: '매매 8.8억', p_price: '시세 -1억', 
    desc: '세종 예술의전당 도보 3분, 뷰 최상, 개인사정 급처', 
    img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    tags: ['급처분', 'BRT라인']
  },
]

// --- Helper Functions ---
const getBadgeColor = (status: string) => {
    if (status.includes('급')) return 'bg-red-600 text-white';
    if (status.includes('청약')) return 'bg-blue-600 text-white';
    if (status.includes('잔여')) return 'bg-yellow-500 text-white';
    return 'bg-gray-600 text-white';
}

const getProfitColor = (p_price: string) => {
    if (p_price.includes('-') || p_price.includes('급')) return 'text-red-600'; // 하락/급매 강조
    if (p_price.includes('P')) return 'text-blue-600'; // 프리미엄
    return 'text-gray-800';
}

// --- Layout Component ---
const Layout = (title: string, content: string, activePage: string = '') => `
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title} | INSIDEGAP - 대전/세종/충청 분양&급매 정보</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700&display=swap" rel="stylesheet">
    <script>
      tailwind.config = {
        theme: {
          extend: {
            fontFamily: {
              sans: ['"Noto Sans KR"', 'sans-serif'],
            },
            colors: {
              brand: {
                dark: '#1e293b', // Slate 800
                main: '#334155', // Slate 700
                light: '#f1f5f9', // Slate 100
              },
              accent: {
                red: '#ef4444', // Red 500
                blue: '#2563eb', // Blue 600
              }
            }
          }
        }
      }
    </script>
    <style>
      .line-clamp-2 {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    </style>
</head>
<body class="bg-gray-50 font-sans text-gray-800 flex flex-col min-h-screen">

    <!-- Header -->
    <header class="bg-white shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div class="container mx-auto px-4">
            <div class="flex justify-between items-center h-18 py-3">
                <!-- Logo -->
                <a href="/" class="flex items-center group">
                    <div class="bg-brand-dark text-white p-2 rounded-lg mr-2 group-hover:bg-accent-red transition duration-300">
                        <i class="fas fa-chart-pie text-xl"></i>
                    </div>
                    <div class="flex flex-col">
                        <span class="text-xl font-bold text-gray-900 leading-none tracking-tight">INSIDE<span class="text-accent-red">GAP</span></span>
                        <span class="text-[10px] text-gray-500 font-medium tracking-widest">대전·세종·충청 분양/급매 플랫폼</span>
                    </div>
                </a>

                <!-- Desktop Nav -->
                <nav class="hidden md:flex space-x-1">
                    <a href="/presale" class="px-4 py-2 rounded-full font-medium transition ${activePage === 'presale' ? 'bg-brand-dark text-white' : 'text-gray-600 hover:bg-gray-100'}">분양정보</a>
                    <a href="/urgent" class="px-4 py-2 rounded-full font-medium transition ${activePage === 'urgent' ? 'bg-accent-red text-white shadow-md shadow-red-200' : 'text-gray-600 hover:text-accent-red hover:bg-red-50'}"><i class="fas fa-fire mr-1"></i>급매물</a>
                    <a href="/news" class="px-4 py-2 rounded-full font-medium transition ${activePage === 'news' ? 'bg-brand-dark text-white' : 'text-gray-600 hover:bg-gray-100'}">뉴스</a>
                    <a href="/analysis" class="px-4 py-2 rounded-full font-medium transition ${activePage === 'analysis' ? 'bg-brand-dark text-white' : 'text-gray-600 hover:bg-gray-100'}">시장분석</a>
                    <a href="/contact" class="px-4 py-2 rounded-full font-medium transition ${activePage === 'contact' ? 'bg-brand-dark text-white' : 'text-gray-600 hover:bg-gray-100'}">문의하기</a>
                </nav>

                <!-- Mobile Menu Icon -->
                <button class="md:hidden text-gray-800">
                    <i class="fas fa-bars text-2xl"></i>
                </button>
            </div>
        </div>
    </header>

    <!-- Main Content -->
    <main class="flex-grow">
        ${content}
    </main>

    <!-- Footer -->
    <footer class="bg-brand-dark text-gray-400 py-12">
        <div class="container mx-auto px-4">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                <div class="col-span-1 md:col-span-2">
                    <div class="flex items-center mb-4">
                        <i class="fas fa-chart-pie text-white text-2xl mr-2"></i>
                        <span class="text-2xl font-bold text-white">INSIDEGAP</span>
                    </div>
                    <p class="text-sm leading-relaxed mb-4 max-w-sm">
                        인사이드갭은 대전, 세종, 충청 지역의 분양 정보와 급매물을 선별하여 제공하는 전문 부동산 플랫폼입니다. 
                        허위매물 없는 정직한 정보로 투자의 틈(Gap)을 찾아드립니다.
                    </p>
                </div>
                <div>
                    <h4 class="text-white font-bold mb-4">서비스 바로가기</h4>
                    <ul class="space-y-2 text-sm">
                        <li><a href="/presale" class="hover:text-white transition">아파트 분양 일정</a></li>
                        <li><a href="/urgent" class="hover:text-white transition">마이너스피 급매</a></li>
                        <li><a href="/analysis" class="hover:text-white transition">KB시세 분석</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="text-white font-bold mb-4">고객센터</h4>
                    <p class="text-sm mb-2"><i class="fas fa-headset mr-2"></i> 042-888-9999</p>
                    <p class="text-sm mb-2"><i class="far fa-envelope mr-2"></i> help@insidegap.com</p>
                    <p class="text-xs text-gray-500 mt-4">평일 09:00 - 18:00 (주말/공휴일 휴무)</p>
                </div>
            </div>
            <div class="border-t border-gray-700 pt-8 text-center text-xs text-gray-500">
                &copy; 2025 INSIDEGAP Corp. All rights reserved. | 대전광역시 유성구 테크노중앙로 123
            </div>
        </div>
    </footer>
</body>
</html>
`

// --- Components ---
const PropertyCard = (p: any) => `
    <div class="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
        <div class="relative h-56 overflow-hidden">
            <img src="${p.img}" alt="${p.title}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110">
            <div class="absolute top-0 left-0 w-full h-full bg-gradient-to-t from-black/60 to-transparent opacity-60"></div>
            <div class="absolute top-3 left-3">
                <span class="${getBadgeColor(p.status)} text-xs px-2 py-1 rounded shadow-sm font-bold uppercase tracking-wider">${p.status}</span>
            </div>
            <div class="absolute bottom-3 left-3 text-white">
                <p class="text-xs opacity-90"><i class="fas fa-map-marker-alt mr-1"></i>${p.region === 'daejeon' ? '대전' : p.region === 'sejong' ? '세종' : '충청'}</p>
            </div>
            <div class="absolute bottom-3 right-3">
                 <button class="bg-white/90 hover:bg-white text-gray-800 rounded-full w-8 h-8 flex items-center justify-center transition shadow-lg">
                    <i class="far fa-heart"></i>
                </button>
            </div>
        </div>
        <div class="p-5">
            <h3 class="font-bold text-lg text-gray-800 mb-1 truncate leading-tight group-hover:text-brand-dark transition"><a href="/property/${p.id}">${p.title}</a></h3>
            <p class="text-sm text-gray-500 mb-3 line-clamp-1">${p.desc}</p>
            
            <div class="flex flex-wrap gap-1 mb-4">
                ${p.tags.map((t: string) => `<span class="bg-gray-100 text-gray-600 text-[10px] px-2 py-1 rounded">${t}</span>`).join('')}
            </div>

            <div class="border-t border-gray-100 pt-3 flex justify-between items-end">
                <div>
                    <p class="text-xs text-gray-400 mb-0.5">매매/분양가</p>
                    <p class="text-sm font-bold text-gray-700">${p.price}</p>
                </div>
                <div class="text-right">
                    <p class="text-xs text-gray-400 mb-0.5">프리미엄/갭</p>
                    <p class="text-lg font-extrabold ${getProfitColor(p.p_price)}">${p.p_price}</p>
                </div>
            </div>
        </div>
    </div>
`

// --- 1. Home Page ---
app.get('/', (c) => {
  const presaleList = PROPERTIES.filter(p => p.type === 'presale').map(PropertyCard).join('')
  const urgentList = PROPERTIES.filter(p => p.type === 'urgent').map(PropertyCard).join('')
  
  const newsCards = NEWS_DATA.map(n => `
    <div class="flex items-start space-x-4 p-4 hover:bg-gray-50 rounded-lg transition cursor-pointer group">
        <div class="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 bg-gray-200">
            <img src="${n.img}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt="News Thumbnail">
        </div>
        <div class="flex-grow">
            <span class="text-accent-blue text-xs font-bold mb-1 block">${n.category}</span>
            <h4 class="font-bold text-gray-800 leading-snug group-hover:text-brand-dark transition mb-2">${n.title}</h4>
            <div class="flex items-center text-xs text-gray-400">
                <span><i class="far fa-clock mr-1"></i>${n.date}</span>
                <span class="mx-2">•</span>
                <span>조회수 1.2k</span>
            </div>
        </div>
    </div>
  `).join('')

  return c.html(Layout('홈', `
    <!-- Hero Section -->
    <div class="relative bg-gray-900 h-[500px] flex items-center">
        <div class="absolute inset-0 z-0">
            <img src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80" alt="City Background" class="w-full h-full object-cover opacity-40">
            <div class="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent"></div>
        </div>
        
        <div class="container mx-auto px-4 relative z-10 text-center md:text-left">
            <div class="max-w-3xl">
                <span class="inline-block bg-accent-red text-white text-sm font-bold px-3 py-1 rounded mb-4 animate-pulse">HOT ISSUE</span>
                <h1 class="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
                    부동산 하락장,<br>
                    <span class="text-accent-red">기회의 갭(Gap)</span>을 찾으세요
                </h1>
                <p class="text-lg text-gray-300 mb-8 max-w-xl">
                    대전, 세종, 충청 지역의 미분양 줍줍 정보부터<br>
                    급매, 마이너스피 매물까지 인사이드갭이 분석해 드립니다.
                </p>
                
                <div class="bg-white p-2 rounded-xl shadow-2xl flex flex-col md:flex-row max-w-2xl">
                    <div class="flex-grow flex items-center px-4 border-b md:border-b-0 md:border-r border-gray-200 py-3 md:py-0">
                        <i class="fas fa-search text-gray-400 mr-3"></i>
                        <input type="text" placeholder="지역명, 아파트, 분양단지 검색" class="w-full outline-none text-gray-700 font-medium">
                    </div>
                    <button class="bg-brand-dark hover:bg-black text-white px-8 py-3 rounded-lg font-bold transition flex items-center justify-center mt-2 md:mt-0">
                        검색하기 <i class="fas fa-arrow-right ml-2"></i>
                    </button>
                </div>
                
                <div class="mt-6 flex flex-wrap gap-2 justify-center md:justify-start">
                    <span class="text-gray-400 text-sm mr-2">인기검색어:</span>
                    <a href="#" class="bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1 rounded backdrop-blur-sm transition">#도안신도시</a>
                    <a href="#" class="bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1 rounded backdrop-blur-sm transition">#마이너스피</a>
                    <a href="#" class="bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1 rounded backdrop-blur-sm transition">#세종급매</a>
                </div>
            </div>
        </div>
    </div>

    <!-- Main Sections -->
    <div class="container mx-auto px-4 -mt-20 relative z-20">
        
        <!-- Stats Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            <div class="bg-white p-6 rounded-xl shadow-lg border-b-4 border-brand-dark">
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <p class="text-gray-500 text-sm font-bold">오늘의 급매물</p>
                        <h3 class="text-3xl font-bold text-gray-800">124<span class="text-sm text-gray-400 ml-1">건</span></h3>
                    </div>
                    <div class="bg-red-50 p-3 rounded-lg text-accent-red"><i class="fas fa-fire text-xl"></i></div>
                </div>
                <div class="text-sm text-gray-500">전일 대비 <span class="text-accent-red font-bold">▲ 12건</span> 증가</div>
            </div>
            <div class="bg-white p-6 rounded-xl shadow-lg border-b-4 border-accent-blue">
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <p class="text-gray-500 text-sm font-bold">신규 분양/청약</p>
                        <h3 class="text-3xl font-bold text-gray-800">5<span class="text-sm text-gray-400 ml-1">곳</span></h3>
                    </div>
                    <div class="bg-blue-50 p-3 rounded-lg text-accent-blue"><i class="fas fa-building text-xl"></i></div>
                </div>
                <div class="text-sm text-gray-500">이번주 청약 접수 단지</div>
            </div>
            <div class="bg-white p-6 rounded-xl shadow-lg border-b-4 border-green-500">
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <p class="text-gray-500 text-sm font-bold">시장 심리지수</p>
                        <h3 class="text-3xl font-bold text-gray-800">42<span class="text-sm text-gray-400 ml-1">점</span></h3>
                    </div>
                    <div class="bg-green-50 p-3 rounded-lg text-green-600"><i class="fas fa-chart-line text-xl"></i></div>
                </div>
                <div class="text-sm text-gray-500">아직은 <span class="text-gray-800 font-bold">관망세</span> 우세</div>
            </div>
        </div>

        <!-- Section: Presale -->
        <div class="mb-16">
            <div class="flex justify-between items-end mb-8">
                <div>
                    <span class="text-accent-blue font-bold text-sm tracking-widest uppercase">New Project</span>
                    <h2 class="text-3xl font-bold text-gray-900 mt-1">주목할 분양 단지</h2>
                </div>
                <a href="/presale" class="text-gray-500 hover:text-brand-dark font-medium text-sm flex items-center">
                    전체보기 <i class="fas fa-arrow-right ml-2 text-xs"></i>
                </a>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                ${presaleList}
                <!-- Duplicate for demo -->
                ${presaleList} 
            </div>
        </div>

        <!-- Section: Urgent & News -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
            <div class="lg:col-span-2">
                <div class="flex justify-between items-end mb-8">
                    <div>
                        <div class="flex items-center space-x-2">
                            <i class="fas fa-bolt text-accent-red animate-pulse"></i>
                            <span class="text-accent-red font-bold text-sm tracking-widest uppercase">Urgent Sale</span>
                        </div>
                        <h2 class="text-3xl font-bold text-gray-900 mt-1">실시간 급매/마피</h2>
                    </div>
                    <a href="/urgent" class="text-gray-500 hover:text-brand-dark font-medium text-sm flex items-center">
                        더보기 <i class="fas fa-arrow-right ml-2 text-xs"></i>
                    </a>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    ${urgentList}
                </div>
            </div>
            
            <div class="lg:col-span-1">
                <div class="flex justify-between items-end mb-8">
                    <h2 class="text-2xl font-bold text-gray-900">부동산 뉴스</h2>
                    <a href="/news" class="text-gray-500 hover:text-brand-dark text-sm">더보기</a>
                </div>
                <div class="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                    ${newsCards}
                </div>
                
                <!-- Ad Banner -->
                <div class="mt-8 rounded-xl overflow-hidden shadow-sm relative group cursor-pointer">
                    <img src="https://images.unsplash.com/photo-1556910103-1c02745a30bf?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" class="w-full h-64 object-cover">
                    <div class="absolute inset-0 bg-brand-dark/80 flex flex-col justify-center items-center text-center p-6 text-white group-hover:bg-brand-dark/90 transition">
                        <i class="fas fa-file-invoice-dollar text-4xl mb-3 text-accent-red"></i>
                        <h3 class="text-xl font-bold mb-2">무료 세무 상담 이벤트</h3>
                        <p class="text-sm opacity-80 mb-4">양도세, 취득세 복잡하시죠?<br>인사이드갭 제휴 세무사가 도와드립니다.</p>
                        <span class="border border-white/50 px-4 py-2 rounded text-sm hover:bg-white hover:text-brand-dark transition">상담 신청하기</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
  `, 'home'))
})

// --- 2. Listings Pages (Presale & Urgent) ---
const renderListingPage = (title: string, type: 'presale' | 'urgent', active: string) => {
    const list = PROPERTIES.filter(p => p.type === type || type === 'all' as any).map(PropertyCard).join('')
    const bgImage = type === 'presale' 
        ? 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80'
        : 'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80';

    return Layout(title, `
        <!-- Page Header -->
        <div class="relative h-64 bg-gray-900 flex items-center mb-12">
            <div class="absolute inset-0">
                <img src="${bgImage}" class="w-full h-full object-cover opacity-50">
                <div class="absolute inset-0 bg-gradient-to-t from-gray-50 via-transparent to-transparent"></div>
            </div>
            <div class="container mx-auto px-4 relative z-10">
                <h1 class="text-4xl font-bold text-gray-900 mb-2">${title}</h1>
                <p class="text-gray-700 text-lg font-medium">
                    ${type === 'presale' ? '대전, 세종, 충청의 신규 분양 및 미분양 잔여세대 정보' : '급한 사정으로 나온 알짜배기 급매/마피 매물'}
                </p>
            </div>
        </div>

        <div class="container mx-auto px-4 mb-16">
            <!-- Filters -->
            <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div class="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
                    <button class="px-4 py-2 bg-brand-dark text-white rounded-lg text-sm font-bold whitespace-nowrap">전체지역</button>
                    <button class="px-4 py-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-bold whitespace-nowrap transition">대전</button>
                    <button class="px-4 py-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-bold whitespace-nowrap transition">세종</button>
                    <button class="px-4 py-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-bold whitespace-nowrap transition">충남/충북</button>
                </div>
                <div class="flex gap-4 w-full md:w-auto">
                    <select class="px-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-brand-dark">
                        <option>최신순</option>
                        <option>낮은가격순</option>
                        <option>할인율높은순</option>
                    </select>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                ${list}
                ${list} <!-- Demo Filler -->
            </div>
            
            <div class="mt-12 flex justify-center">
                <button class="px-6 py-3 border border-gray-300 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition">
                    더 많은 매물 보기
                </button>
            </div>
        </div>
    `, active)
}

app.get('/presale', (c) => c.html(renderListingPage('분양 정보', 'presale', 'presale')))
app.get('/urgent', (c) => c.html(renderListingPage('급매/마피', 'urgent', 'urgent')))


// --- 3. Property Detail Page ---
app.get('/property/:id', (c) => {
    const id = c.req.param('id')
    const property = PROPERTIES.find(p => p.id === parseInt(id))
    
    if (!property) return c.html(Layout('매물 없음', '<div class="py-20 text-center">매물을 찾을 수 없습니다.</div>'))

    return c.html(Layout(property.title, `
        <!-- Image Gallery Hero -->
        <div class="bg-gray-900 h-[400px] md:h-[500px] relative">
            <img src="${property.img}" class="w-full h-full object-cover opacity-90">
            <div class="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/80 to-transparent"></div>
            
            <div class="absolute bottom-0 left-0 w-full p-6 md:p-10">
                <div class="container mx-auto">
                    <div class="flex flex-col md:flex-row justify-between items-end">
                        <div>
                            <div class="flex gap-2 mb-3">
                                <span class="${getBadgeColor(property.status)} px-3 py-1 rounded text-sm font-bold shadow">${property.status}</span>
                                <span class="bg-white/20 backdrop-blur-md text-white px-3 py-1 rounded text-sm">${property.region.toUpperCase()}</span>
                            </div>
                            <h1 class="text-3xl md:text-5xl font-bold text-white mb-2 shadow-sm">${property.title}</h1>
                            <p class="text-gray-300 text-lg"><i class="fas fa-map-marker-alt mr-2"></i>대전광역시 유성구 도안동 일원</p>
                        </div>
                        <div class="mt-4 md:mt-0 text-right">
                             <p class="text-gray-400 text-sm mb-1">예상 프리미엄/할인</p>
                             <p class="text-4xl font-bold text-accent-red mb-1">${property.p_price}</p>
                             <p class="text-xl text-white font-medium">${property.price}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="container mx-auto px-4 py-12">
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-12">
                <!-- Main Info -->
                <div class="lg:col-span-2">
                    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
                        <h3 class="text-2xl font-bold text-gray-900 mb-6 border-b pb-4">매물 핵심 포인트</h3>
                        <div class="grid grid-cols-2 gap-6 mb-6">
                            <div class="flex items-start">
                                <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-accent-blue mr-4 flex-shrink-0">
                                    <i class="fas fa-won-sign"></i>
                                </div>
                                <div>
                                    <span class="block text-gray-500 text-sm mb-1">가격 조건</span>
                                    <span class="block font-bold text-gray-800">계약금 1천만원 정액제</span>
                                </div>
                            </div>
                            <div class="flex items-start">
                                <div class="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 mr-4 flex-shrink-0">
                                    <i class="fas fa-school"></i>
                                </div>
                                <div>
                                    <span class="block text-gray-500 text-sm mb-1">학군</span>
                                    <span class="block font-bold text-gray-800">초등학교 도보 3분</span>
                                </div>
                            </div>
                            <div class="flex items-start">
                                <div class="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600 mr-4 flex-shrink-0">
                                    <i class="fas fa-tree"></i>
                                </div>
                                <div>
                                    <span class="block text-gray-500 text-sm mb-1">환경</span>
                                    <span class="block font-bold text-gray-800">호수공원 조망권</span>
                                </div>
                            </div>
                            <div class="flex items-start">
                                <div class="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 mr-4 flex-shrink-0">
                                    <i class="fas fa-subway"></i>
                                </div>
                                <div>
                                    <span class="block text-gray-500 text-sm mb-1">교통</span>
                                    <span class="block font-bold text-gray-800">2호선 트램역 예정</span>
                                </div>
                            </div>
                        </div>
                        <div class="bg-gray-50 p-6 rounded-xl text-gray-700 leading-relaxed">
                            ${property.desc}<br><br>
                            본 매물은 현재 시장 상황 대비 저렴하게 나온 급매물로, 향후 트램 개통 시 시세 차익이 기대되는 단지입니다.
                            현재 주인 거주 중으로 관리 상태가 매우 우수하며, 입주 날짜 협의 가능합니다.
                            <br><br>
                            특히 거실 기준 정남향 배치로 일조량이 풍부하고, 앞동 간섭이 없는 로얄동입니다.
                        </div>
                    </div>

                    <!-- Gallery Grid -->
                    <h3 class="text-2xl font-bold text-gray-900 mb-6">단지 및 내부 사진</h3>
                    <div class="grid grid-cols-2 gap-4 mb-8">
                        <img src="https://images.unsplash.com/photo-1502005229762-cf1afd34cd75?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" class="rounded-xl h-48 object-cover">
                        <img src="https://images.unsplash.com/photo-1484154218962-a1c002085d2f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" class="rounded-xl h-48 object-cover">
                        <img src="https://images.unsplash.com/photo-1616486338812-3dadae4b4f9d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" class="rounded-xl h-48 object-cover">
                        <img src="https://images.unsplash.com/photo-1617806118233-18e1de247200?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" class="rounded-xl h-48 object-cover">
                    </div>
                </div>

                <!-- Contact Sidebar -->
                <div class="lg:col-span-1">
                    <div class="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sticky top-24">
                        <div class="text-center mb-6">
                            <div class="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-3 overflow-hidden">
                                <img src="https://images.unsplash.com/photo-1560250097-0b93528c311a?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80" class="w-full h-full object-cover">
                            </div>
                            <h4 class="font-bold text-xl">김인사 팀장</h4>
                            <p class="text-sm text-gray-500">인사이드갭 전속 중개사</p>
                        </div>
                        
                        <div class="space-y-3 mb-6">
                            <a href="tel:010-1234-5678" class="block w-full bg-brand-dark hover:bg-black text-white text-center py-4 rounded-xl font-bold text-lg transition shadow-lg transform hover:scale-105">
                                <i class="fas fa-phone-alt mr-2"></i> 전화 상담하기
                            </a>
                            <button class="block w-full bg-white border-2 border-brand-dark text-brand-dark hover:bg-gray-50 text-center py-3 rounded-xl font-bold transition">
                                <i class="far fa-comment-dots mr-2"></i> 문자 문의하기
                            </button>
                        </div>

                        <div class="bg-gray-50 rounded-xl p-4 text-xs text-gray-500">
                            <p class="mb-2"><i class="fas fa-info-circle mr-1"></i> 거래 시 중개수수료가 발생할 수 있습니다.</p>
                            <p><i class="fas fa-exclamation-triangle mr-1"></i> 본 정보는 참고용이며, 실제 거래 시 등기부등본 확인이 필요합니다.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `))
})

// --- Placeholder Pages ---
app.get('/news', (c) => c.html(Layout('뉴스', '<div class="container mx-auto px-4 py-12"><h1 class="text-3xl font-bold mb-4">부동산 뉴스</h1><p>준비중입니다.</p></div>', 'news')))
app.get('/analysis', (c) => c.html(Layout('시장분석', '<div class="container mx-auto px-4 py-12"><h1 class="text-3xl font-bold mb-4">시장 분석</h1><p>준비중입니다.</p></div>', 'analysis')))
app.get('/contact', (c) => c.html(Layout('문의하기', '<div class="container mx-auto px-4 py-12"><h1 class="text-3xl font-bold mb-4">문의하기</h1><p>준비중입니다.</p></div>', 'contact')))

app.use('/*', serveStatic({ root: './public' }))

export default app
