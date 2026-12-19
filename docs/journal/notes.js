window.ORIHON_DATA = {
  versions: ['v1.0', 'v1.0.1', 'v1.1.0', 'v1.2.0'],
  dates: ['2026.12.10', '2026.12.11', '2026.12.13', '2026.12'],
  voices: [
    { text: '喵', lang: '简体中文', locale: 'zh-Hans' },
    { text: 'みゃあ', lang: '日本語', locale: 'ja' },
    { text: '야옹', lang: '한국어', locale: 'ko' },
    { text: 'mew', lang: 'English', locale: 'en' },
    { text: '喵嗚', lang: '繁體中文', locale: 'zh-Hant' }
  ],
  editions: {
    'zh-Hans': {
      code: '简',
      title: '成长手记',
      notesBtn: '更新记录',
      langAria: '切换语言',
      close: '关闭',
      notesHeading: '更新记录',
      menubarName: '茸茸',
      menubarRest: '暂歇中 · 点击唤回',
      menuItems: {
        tilt: '歪头听听',
        wave: '挥爪招呼',
        itch: '挠挠耳朵',
        rest: '去菜单栏暂歇',
        wake: '唤回石台'
      },
      sleepModes: [
        { id: 'curl', label: '蜷圆' },
        { id: 'side', label: '侧卧' },
        { id: 'stretch', label: '舒展' },
        { id: 'loaf', label: '揣手' }
      ],
      sleepStatus: {
        deep: '深眠 · 14 次 / 分',
        waking: '轻唤苏醒 · 迷糊抬头'
      },
      restingHint: '已在顶部菜单栏暂歇 · 点击上方唤回',
      liftBadge: 'v1.0 · 轻拎悬空',
      tiers: {
        level: '平步走过',
        step: '小幅迈上',
        hop: '轻跃登上',
        press: '搭沿撑上',
        down: '轻跳落下'
      },
      entries: [
        {
          short: '初临桌面',
          headline: '第一道很轻的脚印。',
          lead: '搬进 Mac 桌面的第一天，总爱隔着几寸追随你的光标。',
          items: [
            { id: 'follow', label: '追随光标', detail: '移动指针时，暖褐色的肉垫印迹会在指针后方踩着猫步悄悄跟上，停下即止。' },
            { id: 'lift', label: '轻拎悬空', detail: '在画面上按住不动，能感受到她被轻轻拎起时脱离纸面的失重感。' }
          ],
          notes: [
            '一只温文尔雅的索马里猫，安静地住进了你的 Mac 桌面。',
            '她沿着边沿踱步、顺着光标走一小段；拖动拎起时四只小爪子会在空中轻扑。'
          ]
        },
        {
          short: '四式安眠',
          headline: '学会了四种入睡的弧度。',
          lead: '先打一个长长的哈欠，再挑一种最舒服的姿势慢慢睡去。',
          items: [
            { id: 'postures', label: '四式睡姿', detail: '可在下方切换蜷圆、侧卧、舒展与揣手四种睡姿，每种都有自己的呼吸节律。' },
            { id: 'wake', label: '轻点唤醒', detail: '静候片刻听见深眠呼吸，轻点一下画面，她会迷糊抬头睁眼看你。' }
          ],
          notes: [
            '学会了先打一个长长的哈欠，再挑四种不同姿势慢慢睡去。',
            '睡着时轻点会被温柔叫醒，拎起时小爪子会轻轻扑腾。'
          ]
        },
        {
          short: '回应与暂歇',
          headline: '单击歪头，连点挥一挥爪。',
          lead: '午后窗光落在石台上，她学会了回应你的轻点与菜单邀约。',
          items: [
            { id: 'tilt', label: '单击歪头 · 五语', detail: '轻点一下茸茸，她会歪过脑袋看你，并轮流用简、日、韩、英、繁五种语言轻应。' },
            { id: 'wave', label: '双击挥爪', detail: '连续轻点两下，她便坐直身子，抬起一只前爪向你打招呼。' },
            { id: 'rest', label: '右键与菜单栏暂歇', detail: '右键点击或点画框右上角菜单栏，可邀她挠耳朵，或请她收身去顶部菜单栏暂歇。' }
          ],
          notes: [
            '轻点一下歪头看你，连点两下坐直挥爪；右键可邀请她换件事做或从菜单栏暂歇。',
            '学会了简繁日韩英五种语言，动作按需载入，在后台更加安静省电。'
          ]
        },
        {
          short: '认知窗口',
          headline: '感知窗与窗的高低差。',
          lead: '能认出相邻两扇窗的高低落差，自己选动作跨过去。',
          items: [
            { id: 'height', label: '高低差自主攀跃', detail: '上下拖动任一纸窗松手，或点击另一扇窗：她会先打量落差，再平步、迈上、轻跃、撑沿或跳下。' },
            { id: 'tap', label: '角落轻拍', detail: '点击窗口左上角那枚小圆点，她会走去并抬起爪子好奇地轻拍按钮。' }
          ],
          notes: [
            '能感知相邻窗口的高低差，直接轻跃、迈步或搭着边缘撑上去。',
            '路过窗口角落时，偶尔会好奇地伸爪轻拍一下按钮。'
          ]
        }
      ]
    },
    'zh-Hant': {
      code: '繁',
      title: '成長手記',
      notesBtn: '更新紀錄',
      langAria: '切換語言',
      close: '關閉',
      notesHeading: '更新紀錄',
      menubarName: '茸茸',
      menubarRest: '暫歇中 · 點擊喚回',
      menuItems: {
        tilt: '歪頭聽聽',
        wave: '揮爪招呼',
        itch: '撓撓耳朵',
        rest: '去選單列暫歇',
        wake: '喚回石台'
      },
      sleepModes: [
        { id: 'curl', label: '蜷圓' },
        { id: 'side', label: '側臥' },
        { id: 'stretch', label: '舒展' },
        { id: 'loaf', label: '揣手' }
      ],
      sleepStatus: {
        deep: '深眠 · 14 次 / 分',
        waking: '輕喚甦醒 · 迷糊抬頭'
      },
      restingHint: '已在頂部選單列暫歇 · 點擊上方喚回',
      liftBadge: 'v1.0 · 輕拎懸空',
      tiers: {
        level: '平步走過',
        step: '小幅邁上',
        hop: '輕躍登上',
        press: '搭沿撐上',
        down: '輕跳落下'
      },
      entries: [
        {
          short: '初臨桌面',
          headline: '第一道很輕的腳印。',
          lead: '搬進 Mac 桌面的第一天，總愛隔著幾寸追隨你的游標。',
          items: [
            { id: 'follow', label: '追隨游標', detail: '移動指標時，暖褐色腳印會在指標後方踩著貓步悄悄跟上，停下即止。' },
            { id: 'lift', label: '輕拎懸空', detail: '在畫面上按住不動，能感受到她被輕輕拎起時脫離紙面的失重感。' }
          ],
          notes: [
            '一隻溫文爾雅的索馬利貓，安靜地住進了你的 Mac 桌面。',
            '她沿著邊沿踱步、順著游標走一小段；拖動拎起時四隻小爪子會在空中輕撲。'
          ]
        },
        {
          short: '四式安眠',
          headline: '學會了四種入睡的弧度。',
          lead: '先打一個長長的哈欠，再挑一種最舒服的姿勢慢慢睡去。',
          items: [
            { id: 'postures', label: '四式睡姿', detail: '可在下方切換蜷圓、側臥、舒展與揣手四種睡姿，每種都有自己的呼吸節律。' },
            { id: 'wake', label: '輕點喚醒', detail: '靜候片刻聽見深眠呼吸，輕點一下畫面，她會迷糊抬頭睜眼看你。' }
          ],
          notes: [
            '學會了先打一個長長的哈欠，再挑四種不同姿勢慢慢睡去。',
            '睡著時輕點會被溫柔叫醒，拎起時小爪子會輕輕撲騰。'
          ]
        },
        {
          short: '回應與暫歇',
          headline: '單擊歪頭，連點揮一揮爪。',
          lead: '午後窗光落在石台上，她學會了回應你的輕點與選單邀約。',
          items: [
            { id: 'tilt', label: '單擊歪頭 · 五語', detail: '輕點一下茸茸，她會歪過腦袋看你，並輪流用五種語言輕聲回應。' },
            { id: 'wave', label: '雙擊揮爪', detail: '連續輕點兩下，她便坐直身子，抬起一隻前爪向你打招呼。' },
            { id: 'rest', label: '右鍵與選單列暫歇', detail: '右鍵點擊或點右上角選單列，可邀她撓耳朵，或請她去頂部選單列暫歇。' }
          ],
          notes: [
            '輕點一下歪頭看你，連點兩下坐直揮爪；右鍵可邀請她換件事做或暫歇。',
            '學會了簡繁日韓英五種語言，動作按需載入，在背景更加安靜省電。'
          ]
        },
        {
          short: '認知視窗',
          headline: '感知窗與窗的高低差。',
          lead: '能認出相鄰兩扇窗的高低落差，自己選動作跨過去。',
          items: [
            { id: 'height', label: '高低差自主攀躍', detail: '上下拖動任一紙窗鬆手，或點擊另一扇窗：她會先打量落差，再平步、邁上、輕躍、撐沿或跳下。' },
            { id: 'tap', label: '角落輕拍', detail: '點擊視窗左上角那枚小圓點，她會走去並抬起爪子好奇地輕拍按鈕。' }
          ],
          notes: [
            '能感知相鄰視窗的高低差，直接輕躍、邁步或搭著邊緣撐上去。',
            '路過視窗角落時，偶爾會好奇地伸爪輕拍一下按鈕。'
          ]
        }
      ]
    },
    'ja': {
      code: '日',
      title: '成長の記録',
      notesBtn: '更新履歴',
      langAria: '言語を切り替え',
      close: '閉じる',
      notesHeading: '更新履歴',
      menubarName: 'ロンロン',
      menubarRest: 'お休み中 · クリックで呼ぶ',
      menuItems: {
        tilt: '首をかしげる',
        wave: '前足を振る',
        itch: '耳をかく',
        rest: 'メニューバーで休む',
        wake: '窓辺へ呼ぶ'
      },
      sleepModes: [
        { id: 'curl', label: '丸まり' },
        { id: 'side', label: '横向き' },
        { id: 'stretch', label: '伸び寝' },
        { id: 'loaf', label: '香箱' }
      ],
      sleepStatus: {
        deep: '深い眠り · 14 回 / 分',
        waking: 'そっと目覚める'
      },
      restingHint: 'メニューバーでお休み中 · 上をクリックして呼び戻す',
      liftBadge: 'v1.0 · 持ち上げ',
      tiers: {
        level: '歩いて渡る',
        step: '軽く上がる',
        hop: 'ひょいと跳ぶ',
        press: '縁をよじ登る',
        down: '飛び降りる'
      },
      entries: [
        {
          short: '最初の足あと',
          headline: 'とても小さな、最初の足あと。',
          lead: 'Mac にやって来た日、\nカーソルのあとを数歩ついてきました。',
          items: [
            { id: 'follow', label: 'カーソル追従', detail: 'ポインタを動かすと、あたたかな足あとが後ろを静かについてきます。' },
            { id: 'lift', label: 'そっと持ち上げ', detail: '紙片を長押しすると、そっと持ち上げられた浮遊感が伝わります。' }
          ],
          notes: [
            '穏やかなソマリ猫が、Mac のデスクトップに住みつきました。',
            'カーソルのあとを追ったり、持ち上げられると宙で足をぱたぱたさせます。'
          ]
        },
        {
          short: '四つの眠り',
          headline: '四つの眠りかたを覚えた。',
          lead: '大きなあくびのあと、好きな姿勢でゆっくり眠ります。',
          items: [
            { id: 'postures', label: '四種の寝姿', detail: '丸まり・横向き・伸び寝・香箱を切り替えられ、それぞれの呼吸に変わります。' },
            { id: 'wake', label: 'そっと起こす', detail: '静止して呼吸の波紋が現れたあと、クリックすると目を覚まして顔を上げます。' }
          ],
          notes: [
            '大きなあくびのあと、四つの異なる姿勢でゆっくり眠ります。',
            '眠っているときに触れると優しく目を覚まします。'
          ]
        },
        {
          short: '挨拶と休憩',
          headline: '首をかしげて、小さく手を振る。',
          lead: '午後の陽だまりの中で、クリックの合図と五つのことばを覚えました。',
          items: [
            { id: 'tilt', label: 'クリックで首かしげ', detail: 'ロンロンを一度クリックすると首をかしげ、5つの言語で順番に小さく応えます。' },
            { id: 'wave', label: 'ダブルクリックで手振り', detail: '二度続けてクリックすると、背筋を伸ばして前足をそっと振ります。' },
            { id: 'rest', label: '右クリックと休憩', detail: '右クリックや上のメニューバーから、耳かきに誘ったり静かに休ませられます。' }
          ],
          notes: [
            'クリックで首をかしげ、ダブルクリックで前足を振ります。',
            '5つの言語に対応し、必要な動きだけを読み込む省エネ設計です。'
          ]
        },
        {
          short: '窓の認識',
          headline: '窓と窓の高低差をたどる。',
          lead: '隣り合う二つの窓の段差を見極めて、自分で渡り方を選びます。',
          items: [
            { id: 'height', label: '段差に合わせた跳躍', detail: 'どちらかの窓を上下に動かして離すと、高さを見上げて歩き・跳躍・よじ登りを使い分けます。' },
            { id: 'tap', label: '角の丸をつつく', detail: '窓の左上の小さな丸をクリックすると、近づいて前足でちょんと押します。' }
          ],
          notes: [
            '隣り合うウィンドウの高低差をたどり、軽やかに跳び移ります。',
            'ウィンドウの角を通るとき、前足でボタンをちょんとつつきます。'
          ]
        }
      ]
    },
    'ko': {
      code: '한',
      title: '성장 일기',
      notesBtn: '업데이트 기록',
      langAria: '언어 전환',
      close: '닫기',
      notesHeading: '업데이트 기록',
      menubarName: '룽룽',
      menubarRest: '쉬는 중 · 눌러서 부르기',
      menuItems: {
        tilt: '고개 갸웃하기',
        wave: '앞발 흔들기',
        itch: '귀 긁기',
        rest: '메뉴 막대에서 쉬기',
        wake: '다시 부르기'
      },
      sleepModes: [
        { id: 'curl', label: '동그랗게' },
        { id: 'side', label: '옆으로' },
        { id: 'stretch', label: '길게' },
        { id: 'loaf', label: '식빵' }
      ],
      sleepStatus: {
        deep: '깊은 잠 · 분당 14회',
        waking: '부드럽게 깨어남'
      },
      restingHint: '메뉴 막대에서 쉬는 중 · 상단을 눌러 불러오세요',
      liftBadge: 'v1.0 · 들어 올리기',
      tiers: {
        level: '나란히 걷기',
        step: '가볍게 디디기',
        hop: '폴짝 오르기',
        press: '짚고 오르기',
        down: '사뿐히 내려가기'
      },
      entries: [
        {
          short: '첫 발자국',
          headline: '아주 가벼운 첫 발자국.',
          lead: 'Mac 바탕화면에 이사 온 첫날, 커서 뒤를 몇 걸음 따라왔습니다.',
          items: [
            { id: 'follow', label: '커서 따라걷기', detail: '포인터를 움직이면 따뜻한 발자국이 뒤를 따라 조용히 걸어옵니다.' },
            { id: 'lift', label: '살며시 들어올리기', detail: '화면 위를 길게 누르면 종이와 함께 공중으로 살짝 들리는 느낌을 줍니다.' }
          ],
          notes: [
            '차분한 소말리 고양이 한 마리가 Mac 데스크톱에 자리 잡았습니다.',
            '커서를 따라 걷고, 들어 올릴 때 작은 발을 허공에서 파닥입니다.'
          ]
        },
        {
          short: '네 가지 잠',
          headline: '잠드는 네 가지 곡선을 익혔다.',
          lead: '길게 하품을 한 뒤 가장 편한 자세를 골라 잠듭니다.',
          items: [
            { id: 'postures', label: '네 가지 자세', detail: '아래에서 동그랗게·옆으로·길게·식빵 자세를 바꿔 보며 각각의 숨결을 볼 수 있습니다.' },
            { id: 'wake', label: '가볍게 깨우기', detail: '잠시 멈춰 숨결 파동이 피어난 뒤 클릭하면 눈을 뜨며 고개를 듭니다.' }
          ],
          notes: [
            '길게 하품한 뒤 네 가지 자세 중 하나를 골라 천천히 잠듭니다.',
            '잠든 사이 클릭하면 부드럽게 깨어납니다.'
          ]
        },
        {
          short: '인사와 휴식',
          headline: '고개를 갸웃하고, 앞발을 흔든다.',
          lead: '오후의 햇살 속에서 클릭 인사와 다섯 가지 언어를 배웠습니다.',
          items: [
            { id: 'tilt', label: '클릭 갸웃 · 5개 국어', detail: '룽룽을 한 번 누르면 고개를 갸웃하며 다섯 언어로 번갈아 대답합니다.' },
            { id: 'wave', label: '더블클릭 손인사', detail: '두 번 연속 누르면 반듯하게 앉아 앞발을 부드럽게 흔들어 줍니다.' },
            { id: 'rest', label: '우클릭과 메뉴 막대 휴식', detail: '우클릭이나 상단 메뉴 막대에서 귀 긁기를 권하거나 잠시 쉬게 할 수 있습니다.' }
          ],
          notes: [
            '한 번 클릭하면 고개를 갸웃하고, 두 번 클릭하면 앞발을 흔듭니다.',
            '다섯 가지 언어를 지원하며 필요한 움직임만 불러옵니다.'
          ]
        },
        {
          short: '창의 높이',
          headline: '창과 창 사이의 높이를 읽는다.',
          lead: '이웃한 두 창의 높낮이 차이를 가늠하고 스스로 건너갑니다.',
          items: [
            { id: 'height', label: '높낮이별 건너기', detail: '어느 창이든 위아래로 드래그해 놓으면 높이를 올려다본 뒤 걷거나 뛰어오릅니다.' },
            { id: 'tap', label: '모서리 점 톡', detail: '창 왼쪽 위의 작은 점을 누르면 다가가 앞발로 가볍게 톡 건드립니다.' }
          ],
          notes: [
            '이웃한 창의 높이 차이를 알아채고 가볍게 뛰어넘습니다.',
            '창 모서리를 지날 때 버튼을 가볍게 톡 건드리기도 합니다.'
          ]
        }
      ]
    },
    'en': {
      code: 'EN',
      title: 'Growth Journal',
      notesBtn: 'Release notes',
      langAria: 'Switch language',
      close: 'Close',
      notesHeading: 'Release notes',
      menubarName: 'RongRong',
      menubarRest: 'Resting · Click to call',
      menuItems: {
        tilt: 'Head tilt',
        wave: 'Wave paw',
        itch: 'Scratch ear',
        rest: 'Rest in menu bar',
        wake: 'Call back'
      },
      sleepModes: [
        { id: 'curl', label: 'Curl' },
        { id: 'side', label: 'Side' },
        { id: 'stretch', label: 'Stretch' },
        { id: 'loaf', label: 'Loaf' }
      ],
      sleepStatus: {
        deep: 'Deep rest · 14 breaths / min',
        waking: 'Waking softly'
      },
      restingHint: 'Resting in the top menu bar · Click above to call her back',
      liftBadge: 'v1.0 · Gently lifted',
      tiers: {
        level: 'Walk across',
        step: 'Step up',
        hop: 'Hop across',
        press: 'Climb rim',
        down: 'Hop down'
      },
      entries: [
        {
          short: 'First Imprint',
          headline: 'The lightest first imprint.',
          lead: 'On moving day, she trailed a few steps behind your cursor.',
          items: [
            { id: 'follow', label: 'Trailing steps', detail: 'Move your pointer and warm paw prints quietly step along behind you, pausing when you stop.' },
            { id: 'lift', label: 'Weightless lift', detail: 'Press and hold on the stone plate to feel her gently lifted off the desk surface.' }
          ],
          notes: [
            'A poised Somali cat quietly makes herself at home on your Mac desktop.',
            'Follows your cursor for a few steps and paddles her paws when lifted.'
          ]
        },
        {
          short: 'Four Naps',
          headline: 'Four quiet ways to drift off.',
          lead: 'Starts with an unhurried yawn before choosing how to curl or stretch.',
          items: [
            { id: 'postures', label: 'Four postures', detail: 'Switch between curled, side-lying, stretched, and loaf poses right on the warm stone.' },
            { id: 'wake', label: 'Tap to wake', detail: 'Wait in stillness for breathing ripples, then tap once to see her lift her head and open her eyes.' }
          ],
          notes: [
            'Starts with an unhurried yawn before choosing one of four sleeping poses.',
            'Wakes softly at a gentle click while asleep.'
          ]
        },
        {
          short: 'Hello & Rest',
          headline: 'A head tilt, and a little wave.',
          lead: 'In afternoon window light, she learned click greetings and five languages.',
          items: [
            { id: 'tilt', label: 'Click tilt · 5 tongues', detail: 'Click RongRong once to watch her tilt her head and answer softly across five languages.' },
            { id: 'wave', label: 'Double-click wave', detail: 'Double-click and she sits tall to lift one front paw in greeting.' },
            { id: 'rest', label: 'Right-click & menu rest', detail: 'Right-click or use the top menu bar on the frame to cue an ear scratch or let her rest quietly.' }
          ],
          notes: [
            'Click once for a head tilt, double-click for a paw wave, or right-click to rest.',
            'Speaks five languages and loads animations on demand for calm efficiency.'
          ]
        },
        {
          short: 'Window Sense',
          headline: 'Sensing the height between windows.',
          lead: 'Gauges elevation gaps between neighboring windows and picks how to cross.',
          items: [
            { id: 'height', label: 'Height-aware crossing', detail: 'Drag either window up or down and let go: she looks up to measure the gap, then walks, steps, hops, climbs, or jumps down.' },
            { id: 'tap', label: 'Corner tap', detail: 'Click the tiny dot at a window corner and she walks over to tap it with a curious paw.' }
          ],
          notes: [
            'Senses height differences between neighboring windows to leap or climb across.',
            'Occasionally pauses at a window corner to tap a button with curious paws.'
          ]
        }
      ]
    }
  }
};
