/* Gemini Orchestrator — i18n · orbital Antigravity particles · install tabs · copy · live routing simulator. */
(function () {
  'use strict';

  var root = document.documentElement;
  var LANGS = ['en', 'ko', 'ja', 'zh'];
  var IDX = { en: 0, ko: 1, ja: 2, zh: 3 };
  var SHORT = { en: 'EN', ko: 'KO', ja: 'JA', zh: 'ZH' };
  var lang = LANGS.indexOf(root.getAttribute('data-lang')) > -1 ? root.getAttribute('data-lang') : 'en';

  /* ------------------------------------------------------------------
     Static strings: [ko, ja, zh]. English is the canonical HTML.
     ------------------------------------------------------------------ */
  var S = {
    'meta.title': [
      'Gemini Orchestrator — Google Antigravity를 위한 멀티 모델 오케스트레이션',
      'Gemini Orchestrator — Google Antigravity のためのマルチモデル・オーケストレーション',
      'Gemini Orchestrator — 面向 Google Antigravity 的多模型编排'
    ],
    'nav.overview': ['개요', '概要', '概览'],
    'nav.spec': ['기술 사양', '技術仕様', '技术规格'],
    'nav.specShort': ['사양', '仕様', '规格'],
    'nav.bench': ['벤치마크', 'ベンチマーク', '基准测试'],
    'nav.install': ['설치', 'インストール', '安装'],
    'bar.text': [
      'Google Antigravity 안에서 Gemini 4 · GPT-6.2 · Claude를 로컬로 통합 지휘',
      'Google Antigravity 内で Gemini 4・GPT-6.2・Claude をローカル統合オーケストレーション',
      '在 Google Antigravity 内本地协同编排 Gemini 4、GPT-6.2 与 Claude'
    ],
    'bar.cta': ['시뮬레이터 보기', 'シミュレーターを見る', '查看模拟器'],
    /* ---------- Overview ---------- */
    'hero.title': [
      'Google Antigravity를 위한 멀티 모델 오케스트레이션',
      'Google Antigravity のための<wbr>マルチモデル・<wbr>オーケストレーション',
      '面向 Google Antigravity 的<wbr>多模型编排'
    ],
    'hero.sub': [
      'Gemini&nbsp;4 · <span class="nw">GPT-6.2</span> · Claude 중 작업에 맞는 모델, 추론 수준, 병렬 워커 수를 스스로 판단해 배정합니다 — 자율적이고 효율적으로 움직여 퀄리티를 놓치지 않으면서 작업 속도를 극대화합니다.',
      'Gemini&nbsp;4・<span class="nw">GPT-6.2</span>・Claude の中から、タスクに合うモデル・思考レベル・並列ワーカー数を自ら判断して配分。自律的かつ効率的に動き、品質を落とさず作業スピードを最大化します。',
      '在 Gemini&nbsp;4、<span class="nw">GPT-6.2</span> 与 Claude 之间自主判断并分配最合适的模型、思考深度与并行工作数——高效协同运行，在不牺牲质量的前提下最大化完成速度。'
    ],
    'role.gemini': ['계획 및 검증', '計画と検証', '规划与验证'],
    'role.gpt': ['코딩 및 최적화', 'コーディングと最適化', '编码与优化'],
    'role.claude': ['UI · 시각 디자인', 'UI・ビジュアルデザイン', 'UI 与视觉设计'],
    'chip.ui': ['UI 전용', 'UI 専用', '仅限 UI'],
    'step.install': ['10초 만에 설치', '10秒でインストール', '10 秒完成安装'],
    'step.use': ['평소 채팅하듯 사용하세요', 'いつものチャット感覚で使う', '像平常聊天一样使用'],
    'inst.tab1': ['Antigravity에 붙여넣기', 'Antigravity に貼り付け', '粘贴到 Antigravity'],
    'inst.tab1m': ['가장 쉬움 · 터미널 불필요 · 10초', 'いちばん簡単 · ターミナル不要 · 10秒', '最简单 · 无需终端 · 10秒'],
    'inst.tab2m': ['터미널 · 12초', 'ターミナル · 12秒', '终端 · 12秒'],
    'inst.pasteCmd': [
      'gemini-orchestrator.com 참고해서 Gemini Orchestrator 설치해줘!',
      'gemini-orchestrator.com を参考に Gemini Orchestrator をインストールして！',
      '参考 gemini-orchestrator.com 帮我安装 Gemini Orchestrator！'
    ],
    'inst.pasteHint': [
      '복사해서 Antigravity 채팅창에 붙여넣기만 하세요. 에이전트가 사이트의 설치 가이드를 읽고 알아서 세팅해줍니다.',
      'コピーして Antigravity のチャットに貼り付けるだけ。エージェントがサイトの案内を読み取って自動でセットアップします。',
      '复制并粘贴到任意 Antigravity 对话中，智能体会自动读取网站安装指南并完成全部配置。'
    ],
    'inst.npxHint': [
      'Gemini Orchestrator를 설치하고 준비 상태를 자동으로 점검합니다.',
      'Gemini Orchestrator をインストールし、準備が整っているか自動でチェックします。',
      '安装 Gemini Orchestrator，并自动检查一切是否就绪。'
    ],
    'meta.1': ['무료 오픈소스 (MIT)', '無料・オープンソース（MIT）', '免费开源（MIT）'],
    'meta.2': ['100% 로컬 실행', '100% ローカルで実行', '100% 本地运行'],
    'meta.3': ['API 종량 과금 없음', 'API の従量課金なし', '不产生 API 按量计费'],
    'meta.4': ['쿼터 소진·중단 시 무손실 이어하기', 'クォータ上限・中断時も無損失で再開', '配额耗尽或中断后无损续跑'],
    'cmd1.tag': ['범용 · 기본', '汎用・デフォルト', '通用默认'],
    'cmd1.sum': [
      '어떤 작업에나 바로 쓰는 범용 기본 모드 — 웹·앱 제작, 자동화, 문서, 발표 자료까지. 전반적인 작업은 Gemini와 GPT로 처리하고, UI·시각 디자인에만 Claude를 한정 투입합니다.',
      'あらゆる作業にそのまま使える汎用デフォルト — Web・アプリ制作、自動化、文書、スライドまで。全般の作業は Gemini と GPT で進め、UI・ビジュアルデザインにのみ Claude を限定投入します。',
      '适用于任何日常任务的通用默认模式——涵盖网页与应用制作、自动化、文档与演示文稿。常规任务由 Gemini 与 GPT 协作完成，仅在 UI 与视觉设计中专门调用 Claude。'
    ],
    'cmd1.p': [
      '/gemini-orchestrator 주간 달성률 차트가 들어간 깔끔하고 직관적인 습관·목표 관리 웹앱 만들어줘.',
      '/gemini-orchestrator 週間グラフ付きの、シンプルで直感的な習慣・目標管理Webアプリを作って。',
      '/gemini-orchestrator 帮我做一个带有每周进度图表的简洁直观习惯与目标管理 Web 应用。'
    ],
    'cmd2.tag': ['최고 성능 코딩 & 데이터', '最高性能コード・データ', '极致代码与数据'],
    'cmd2.sum': [
      '프로그래밍과 데이터 분석에서 최고 완성도를 내는 고성능 모드 — 복잡한 구현, 난해한 버그, 성능 최적화까지. 최상위 추론과 병렬 실행, 독립 교차 검증으로 속도·정확도를 함께 끌어올립니다.',
      'プログラミングとデータ分析で最高品質を引き出す高性能モード — 複雑な実装、難解なバグ、性能最適化まで。最上位の推論と並列実行、独立した相互検証で速度と正確さを両立します。',
      '专为编程与数据分析打造极致质量的高性能模式——应对复杂实现、疑难 Bug 与性能优化。以最高推理深度并行执行，并通过独立交叉验证兼顾速度与准确度。'
    ],
    'cmd2.p': [
      '/gemini-orchestrator-pro 이 프로젝트에서 느려지는 구간과 숨은 버그를 찾아 개선하고, 테스트까지 돌려서 확실히 검증해줘.',
      '/gemini-orchestrator-pro このプロジェクトの遅い箇所と隠れたバグを見つけて改善し、テストを回して確実に検証して。',
      '/gemini-orchestrator-pro 找出这个项目里的性能瓶颈和隐藏 Bug 并优化修复，再跑一遍测试确保万无一失。'
    ],
    'cmd3.tag': ['심층 연구 & 설계', '深掘り研究・設計', '深度研究与设计'],
    'cmd3.sum': [
      '깊이 있는 연구와 프로젝트 기획·설계를 위한 리서치 모드 — 폭넓은 자료 조사와 치밀한 분석, 창의적인 문샷(Moonshot) 탐색을 거쳐 실행 가능한 마스터 설계안을 도출합니다.',
      '本格的な研究とプロジェクト企画・設計のためのリサーチモード — 幅広い資料調査と緻密な分析、独創的なムーンショット探索を経て、実行可能なマスター設計案を導き出します。',
      '面向深度研究与项目规划设计的模式——通过广泛资料调研、严密分析与创新登月式（Moonshot）探索，沉淀出切实可行的总体设计方案。'
    ],
    'cmd3.p': [
      '/gemini-orchestrator-research 대용량 문서를 정확히 찾아주는 AI 검색 시스템을 만들려는데, 최신 기법들을 조사·비교하고 탄탄한 설계안을 짜줘.',
      '/gemini-orchestrator-research 大規模ドキュメント向けのAI検索システムを作りたいので、最新手法を調査・比較して具体的な設計案をまとめて。',
      '/gemini-orchestrator-research 我想做一个面向海量文档的 AI 搜索助手，帮我调研对比最新方案并制定一份清晰的架构设计。'
    ],
    'cta.go': ['기술 사양 & 라이브 시뮬레이터', '技術仕様 & ライブシミュレーター', '技术规格与实时模拟器'],
    'cta.bench': ['벤치마크', 'ベンチマーク', '基准测试'],
    /* ---------- Technical Spec & Benchmarks views ---------- */
    'dd.back': ['개요로 돌아가기', '概要に戻る', '返回概览'],
    'dd.title': ['기술 사양', '技術仕様', '技术规格'],
    'dd.lede': [
      '라우팅 로직, 병렬 교차 검증, CLI 레퍼런스 — 엔지니어와 연구자를 위한 상세 문서입니다.',
      'ルーティングの仕組み、並列検証、CLI リファレンス — エンジニアと研究者のための詳細資料です。',
      '路由逻辑、并行交叉验证与 CLI 参考——面向工程师与研究人员。'
    ],
    'bm.title': ['벤치마크 & 라우팅 매트릭스', 'ベンチマーク & ルーティング行列', '基准测试与路由矩阵'],
    'bm.lede': [
      'Gemini 4 · GPT-6.2 · Claude 전반의 컨텍스트, 처리 속도, 추론 수준별 실측 경계입니다.',
      'Gemini 4・GPT-6.2・Claude にわたるコンテキスト・速度・思考レベル別の実測境界です。',
      '涵盖 Gemini 4、GPT-6.2 与 Claude 的上下文、吞吐速度与思考强度实测边界。'
    ],
    'dd.i0': ['명령 레퍼런스', 'コマンド一覧', '命令参考'],
    'dd.i1': ['라이브 시뮬레이터', 'ライブシミュレーター', '实时模拟器'],
    'dd.i3': ['사양 & FAQ', '仕様と FAQ', '规格与 FAQ'],
    's0.title': ['명령 레퍼런스', 'コマンド・リファレンス', '命令参考'],
    's0.lede': ['각 슬래시 명령의 정확한 모델 계열, 강도 범위, 동작 메커니즘.', '各スラッシュコマンドの正確なモデル系統、エフォート範囲、動作メカニズム。', '每个斜杠命令背后的确切模型谱系、强度范围与机制。'],
    'ref1.tag': ['범용 · 기본', '汎用・デフォルト', '通用默认'],
    'ref1.ui': ['UI/PPT/SVG 전용', 'UI/PPT/SVG 専用', '仅限 UI/PPT/SVG'],
    'ref1.sum': [
      '4-Flag 복잡도 라우팅과 <code>T(N)</code> 병렬 팬아웃. Antigravity의 별도 Claude 버킷을 우선 소진합니다.',
      '4-Flag 複雑度ルーティングと <code>T(N)</code> 並列ファンアウト。Antigravity の独立した Claude 枠を優先的に消費します。',
      '4-Flag 复杂度路由与 <code>T(N)</code> 并行扇出。优先消耗 Antigravity 独立的 Claude 配额池。'
    ],
    'ref2.tag': ['최고 성능 코딩 & 데이터', '最高性能コード・データ', '极致代码与数据'],
    'ref2.noclaude': ['기본적으로 Claude 미사용', 'デフォルトで Claude なし', '默认不使用 Claude'],
    'ref2.sum': [
      '무제한 contract-first 팬아웃 + <strong>이중 맹검 병렬 검증</strong> (직렬 검증 오버헤드 <code>0s</code>, 무단 다운그레이드 0).',
      '上限なしのコントラクト・ファースト型ファンアウト + <strong>二重盲検並列検証</strong>（直列チェックのオーバーヘッド <code>0s</code>、サイレント・ダウングレードゼロ）。',
      '无上限契约优先扇出 + <strong>双盲并行验证</strong>（串行校验开销 <code>0s</code>，零静默降级）。'
    ],
    'ref3.tag': ['심층 연구 & 설계', '深掘り研究・設計', '深度研究与设计'],
    'ref3.sum': [
      '<strong>4단계 심층 연구 · 마스터 설계</strong> — <code>Carbon (high)</code>이 1M 맥락·기획/방향 문샷·현장 실증과 종합 설계를 주도하고, <code>Astra (xhigh–max)</code>가 수리/알고리즘 문샷·대안 비교·실패 반증을 수행합니다.',
      '<strong>4 段階リサーチ＆マスター設計</strong> — <code>Carbon (high)</code> が 1M 文脈・企画ムーンショット・実証と統合設計を主導し、<code>Astra (xhigh–max)</code> が数理／アルゴリズム系ムーンショットと比較検証を担います。',
      '<strong>4 阶段深度研究与总体设计</strong>——由 <code>Carbon (high)</code> 主导 1M 上下文、概念/方向登月、实证与综合设计，<code>Astra (xhigh–max)</code> 负责算法登月探索、方案对比与压力验证。'
    ],
    's1.title': ['실시간 라우팅 · 검증 인스펙터', 'ライブ・ルーティング＆検証インスペクタ', '实时路由与验证检视器'],
    's1.lede': [
      '작업을 선택하세요. 트레이스는 라우팅되는 명령, 복잡도 점수 <code>D</code>, 각 워커의 모델·강도·역할, 크리티컬 패스 가속, 그리고 독립 Track&nbsp;B 검증자가 보는 결과를 보여줍니다.',
      'タスクを選択すると、ルーティング先のコマンド、複雑度スコア <code>D</code>、各ワーカーのモデル・エフォート・役割、クリティカルパスの高速化、そして独立した Track&nbsp;B チェッカーの判定がトレースに表示されます。',
      '选择一个任务。追踪视图会显示其路由到的命令、复杂度评分 <code>D</code>、每个 worker 的模型、强度与角色、关键路径加速比，以及独立 Track&nbsp;B 检查者的结论。'
    ],
    's1.p1': ['풀스택 + UI', 'フルスタック + UI', '全栈 + UI'],
    's1.p2': ['바이너리 파서 리프팅', 'バイナリパーサーのリフティング', '二进制解析器提升'],
    's1.p3': ['수치 힐클라이밍', '数値ヒルクライミング', '数值爬山优化'],
    's1.p4': ['오프라인 RL 아키텍처', 'オフライン RL アーキ텍チャ', '离线 RL 架构'],
    's1.bug': [
      '미묘한 버그 시뮬레이션 (<code>8-3-2</code> / <code>unknown_bytes</code>)',
      '微妙なバグをシミュレート（<code>8-3-2</code> / <code>unknown_bytes</code>）',
      '模拟隐蔽缺陷（<code>8-3-2</code> / <code>unknown_bytes</code>）'
    ],
    's2.title': ['경험적 모델 · 강도 매트릭스', '実証モデル＆エフォート・マトリクス', '实证模型与强度矩阵'],
    's2.lede': [
      'Gemini Orchestrator가 2026년에 사용하는 라우팅 표. 각 모델 계열은 측정된 강점 경계 안에서만 배정됩니다.',
      'Gemini Orchestrator が 2026 年に用いるルーティング表。各系統は、計測上もっとも強い領域にのみ割り当てられます。',
      'Gemini Orchestrator 在 2026 年使用的路由表。每个模型谱系只被分配到其实测优势边界之内。'
    ],
    'th.model': ['모델', 'モデル', '模型'],
    'th.effort': ['강도', 'エフォート', '强度'],
    'th.ctx': ['컨텍스트 · 속도', 'コンテキスト・速度', '上下文 · 速度'],
    'th.ev': ['경험적 경계', '実証的な境界', '实证边界'],
    'th.route': ['배정 역할', '割り当て', '路由用途'],
    'm.e1': ['272K 초과 구간 GraphWalks 회수율 <b>96.2%</b> · SEC-bench Pro <b>88.2%</b>', '272K 超での GraphWalks 再現率 <b>96.2%</b> · SEC-bench Pro <b>88.2%</b>', '272K 以上 GraphWalks 召回率 <b>96.2%</b> · SEC-bench Pro <b>88.2%</b>'],
    'm.r1': ['272K 초과 맥락 회수, 기획·컨셉 문샷, 보안, Track B 검증', '272K 超のリコール、企画・コンセプト系ムーンショット、セキュリティ、Track B 検証', '272K 以上召回、概念/规划登月探索、安全与 Track B 校验'],
    'm.e2': ['~105 TPS에서 SWE-sweep <b>39.0%</b>', '~105 TPS で SWE-sweep <b>39.0%</b>', '~105 TPS 下 SWE-sweep <b>39.0%</b>'],
    'm.r2': ['고속 저장소·웹 탐색, 병렬 D=0 샤드, 오케스트레이션', '高速リポジトリ／Web 探索、並列 D=0 シャード、オーケストレーション', '快速代码库/网页检索、并行 D=0 分片与编排'],
    'm.e3': ['Codex 쿼터 비용 <b>1/4</b>로 FrontierCode 2.0에서 Astra 대비 <b>0.4%p</b> 이내', 'Codex クォータコスト <b>1/4</b> で、FrontierCode 2.0 にて Astra との差 <b>0.4%p</b> 以内', '以 <b>1/4</b> Codex 配额成本，在 FrontierCode 2.0 上与 Astra 差距 <b>0.4%p</b> 以内'],
    'm.r3': ['기본 병렬 코딩 레인', '標準の並列コーディングレーン', '默认并行编码通道'],
    'm.e4': [
      'SWE-bench Verified <b>84.2%</b> · FrontierMath Tier 4 <b>~100%</b> · <code>xhigh</code>는 사고 토큰 41%로 최고 성능의 ≈100%',
      'SWE-bench Verified <b>84.2%</b> · FrontierMath Tier 4 <b>~100%</b> · <code>xhigh</code> は思考トークン 41% でピーク性能の ≈100%',
      'SWE-bench Verified <b>84.2%</b> · FrontierMath Tier 4 <b>~100%</b> · <code>xhigh</code> 以 41% 思考 token 达到峰值的 ≈100%'
    ],
    'm.r4': ['272K 미만 고난도 계약; <code>max</code>는 수리·알고리즘 문샷 전용', '272K 未満の高難度コントラクト。<code>max</code> は数理・アルゴリズム系ムーンショット専用', '&lt;272K 的高难度契约；<code>max</code> 专用于数理与算法登月突破'],
    'm.e5': ['WebDev Arena <b>1위</b> (Elo ~1818) · OSWorld GUI <b>87.2%</b>', 'WebDev Arena <b>1位</b>（Elo ~1818）· OSWorld GUI <b>87.2%</b>', 'WebDev Arena <b>第 1</b>（Elo ~1818）· OSWorld GUI <b>87.2%</b>'],
    'm.r5': [
      '시각 / UI / 슬라이드 / SVG 전용 — 기본 <code>medium–high</code> 배정으로 <code>max</code>의 CSS 과잉 추상화 방지',
      'ビジュアル／UI／スライド／SVG 専用 — 既定 <code>medium–high</code> で <code>max</code> による CSS の過剰抽象化を回避',
      '仅限视觉 / UI / 幻灯片 / SVG——默认 <code>medium–high</code> 以避免 <code>max</code> 的 CSS 过度抽象'
    ],
    's2.note': [
      '수치는 Gemini Orchestrator 라우팅의 근거가 되는 경험적 경계입니다. <code>npx gemini-orchestrator doctor --refresh</code> 로 최신 매트릭스를 동기화하세요.',
      '数値は Gemini Orchestrator がルーティングに用いる実証的境界です。<code>npx gemini-orchestrator doctor --refresh</code> で最新のマトリクスに同期できます。',
      '数据为 Gemini Orchestrator 路由所依据的实证边界。运行 <code>npx gemini-orchestrator doctor --refresh</code> 同步最新矩阵。'
    ],
    's3.title': ['기술 사양 · FAQ', '技術仕様・FAQ', '技术规格与 FAQ'],
    'q1': ['이중 맹검 표현 분할 검증', '二重盲検・表現分割検証', '双盲表示分离验证'],
    'a1': [
      '<p>Track A(빌더)는 고정된 계약에 맞춰 구현합니다. Track B(검증자)는 Track A의 코드를 절대 보지 않고, 같은 사양으로부터 <em>독립적인 표현</em> — 참조 문법, 정확한 유리수 오라클, 속성 집합 — 을 도출해 최소 반례를 탐색합니다.</p><ul><li><b>시간:</b> 두 트랙이 <code>t = 0</code>에 동시에 시작하므로 소요 시간은 합이 아니라 <code>max(T_builder, T_checker)</code> — 직렬 검증 오버헤드 <code>0s</code>.</li><li><b>굿하트 저항성:</b> 빌더는 검증자를 보거나 그에 맞춰 최적화할 수 없으므로, 지표 조작은 녹색 점수가 아니라 불일치로 드러납니다.</li><li><b>병합 규칙:</b> 두 트랙이 일치할 때만 병합하며, 그렇지 않으면 최소 반례가 빌더에게 반환됩니다. 모델과 강도는 절대 무단으로 다운그레이드되지 않으며, 대신 체크포인트에서 중단합니다.</li></ul>',
      '<p>Track A（ビルダー）は凍結されたコントラクトに沿って実装します。Track B（チェッカー）は Track A のコードを一切見ず、同じ仕様から<em>独立した表現</em>（参照文法、厳密有理数オラクル、プロパティ集合）を導出し、最小反例を探索します。</p><ul><li><b>時間：</b>両トラックは <code>t = 0</code> で同時に開始するため、所要時間は合計ではなく <code>max(T_builder, T_checker)</code>。直列チェックのオーバーヘッドは <code>0s</code>。</li><li><b>グッドハート耐性：</b>ビルダーはチェッカーを見ることも、それに合わせて最適化することもできないため、指標のゲーミングは緑のスコアではなく不一致として表面化します。</li><li><b>マージ規則：</b>両トラックが一致した場合のみマージし、そうでなければ最小反例がビルダーに返されます。モデルやエフォートがサイレントに格下げされることはなく、代わりにチェックポイントで停止します。</li></ul>',
      '<p>Track A（构建者）依据冻结的契约实现。Track B（检查者）从不查看 Track A 的代码：它从同一规格推导出<em>独立表示</em>——参考文法、精确有理数预言机或属性集合——并搜索最小反例。</p><ul><li><b>时间：</b>两条轨道均在 <code>t = 0</code> 启动，墙钟耗时为 <code>max(T_builder, T_checker)</code> 而非两者之和——串行校验开销 <code>0s</code>。</li><li><b>抗古德哈特：</b>构建者既看不到检查者，也无法针对其优化，因此指标作弊会以分歧而非绿色分数的形式暴露。</li><li><b>合并规则：</b>仅当两条轨道一致时才合并；否则最小反例返回给构建者。模型与强度绝不静默降级——改为在检查点暂停。</li></ul>'
    ],
    'q2': ['4단계 심층 연구 · 현장 실증 · 마스터 설계', '4 段階リサーチ・実証プローブ・マスター設計', '4 阶段深度研究、实证探测与总体设计'],
    'a2': [
      '<ol class="gates"><li><b>맥락 &amp; 본질</b> — <code>Carbon (high)</code>이 1M 전체 맥락과 하드 제약을 잠그고, 기존 가설에 묶이지 않은 채 프로젝트의 핵심 본질을 정의합니다.</li><li><b>원천 조사 &amp; 실증</b> — 병렬 <code>Carbon</code> 스카우트가 1차 출처를 비판적으로 검토하고, 로컬 데이터·코드가 있으면 안전 경계 안에서 직접 샘플링(Probing)해 확인한 사실 위에 설계합니다.</li><li><b>대안 비교 · 맞춤 문샷 · 재점검</b> — 문샷 주체를 과제 성격에 맞게 분리(기획·경험 문샷은 <code>Carbon</code>, 수리·알고리즘 문샷은 <code>Astra max</code>)하여 복수 대안을 정면 비교하고, 실패 대비책과 실전 작동 가능성을 깊게 재점검합니다.</li><li><b>완결 · 진화형 마스터 설계</b> — 즉시 실행 가능하고 상황 변화에 유연하게 진화(<em>Evolve-over-Design</em>)할 수 있는 마스터 설계안을 도출합니다(다중 문서·다국어 요청 시 무누락 분할 집필).</li></ol>',
      '<ol class="gates"><li><b>文脈と本質</b> — <code>Carbon (high)</code> が 1M 文脈とハード制約を押さえ、既存の仮説に縛られず課題の本質を定義します。</li><li><b>一次調査と実証</b> — 並列 <code>Carbon</code> スカウトが一次出典を批判的に検討し、ローカルにデータやコードがあれば安全境界内でサンプリング検証して事実の上に設計します。</li><li><b>複数案比較・適材ムーンショット・再点検</b> — 領域に応じてムーンショット担当を分離（企画・体験は <code>Carbon</code>、数理・アルゴリズムは <code>Astra max</code>）して複数案を比較し、実運用性を深く再点検します。</li><li><b>実行・進化可能なマスター設計</b> — そのまま実行でき、進行中も柔軟に進化（<em>Evolve-over-Design</em>）できるマスター設計案を導出します（複数文書・多言語も無省略で分割執筆）。</li></ol>',
      '<ol class="gates"><li><b>上下文与本质</b>——<code>Carbon (high)</code> 把握 1M 全局上下文与硬性约束，不拘泥于既有假设，从零定义核心本质。</li><li><b>一手调研与实证</b>——并行 <code>Carbon</code> 侦察员批判性审查一手来源；若本地存在数据或代码，则在安全边界内采样探测，基于实测事实设计。</li><li><b>多方案对比、分域登月与复核</b>——按突破性质分配登月主体（产品与概念体验由 <code>Carbon</code> 主导，数理与算法突破由 <code>Astra max</code> 主导），对比多套范式并深度复核可落地性。</li><li><b>可执行且可演进的总体设计</b>——输出可直接落地并支持动态演进（<em>Evolve-over-Design</em>）的总体设计方案（多文档与双语需求均分段无损撰写）。</li></ol>'
    ],
    'q3': ['쿼터 바통 터치 · 리셋 자동 재개 · 무손실 Continue', 'クォータ引き継ぎ・自動リセット再開・無損失 Continue', '配额接力、重置自动续跑与无损 Continue'],
    'a3': [
      '<ul><li><b>우선순위:</b> Antigravity에 포함된 Claude 버킷을 먼저 소진한 뒤 Claude Code 구독으로 넘어갑니다. GPT 레인은 Codex 쿼터를 사용하며, Sol은 Astra 비용의 약 1/4입니다.</li><li><b>모드별 쿼터 대응:</b> <code>/gemini-orchestrator</code>는 작성 중이던 파일들을 그대로 살려 인수인계 브리핑과 함께 다음 가용 모델로 즉시 바통 터치하고, <code>/gemini-orchestrator-pro</code>와 <code>/gemini-orchestrator-research</code>는 모델 품질을 타협하지 않고 체크포인트를 저장한 뒤 리셋 시각에 자동 재개합니다.</li><li><b>무손실 <code>Continue</code>:</b> 선기록(Write-Ahead) 상태와 실시간 세션 플러시 덕분에 강제 중지(Stop)나 타임아웃이 발생해도 완료된 워커와 부분 작성 파일이 보존되며, 채팅창에 <code>Continue</code>만 입력하면 멈춘 지점부터 이어갑니다.</li><li><b>과금 방화벽 &amp; 프로필:</b> <code>OPENAI_API_KEY</code>와 <code>ANTHROPIC_API_KEY</code>는 기본 제거되어 API 종량 과금을 차단하며, <code>--profile work</code>로 계정을 분리합니다.</li></ul>',
      '<ul><li><b>優先順位：</b>Antigravity に含まれる Claude 枠を最初に消費し、その後 Claude Code サブスクリプションへ移行します。GPT レーンは Codex クォータを使用し、Sol のコストは Astra の約 1/4 です。</li><li><b>モード別クォータ対応：</b><code>/gemini-orchestrator</code> は途中のファイルを保持したまま引き継ぎブリーフ付きで次の利用可能モデルへ即座にバトンタッチし、<code>/gemini-orchestrator-pro</code> と <code>/gemini-orchestrator-research</code> はモデル品質を落とさずチェックポイントを保存してリセット時刻に自動再開します。</li><li><b>無損失 <code>Continue</code>：</b>先行書き込み状態とリアルタイムのセッション保存により、手動停止やタイムアウト時も完了ワーカーと途中ファイルを保持。<code>Continue</code> と入力するだけで続きから再開します。</li><li><b>課金ファイアウォールとプロファイル：</b><code>OPENAI_API_KEY</code> と <code>ANTHROPIC_API_KEY</code> はデフォルトで除去され従量課金を防止。<code>--profile work</code> でアカウントを分離します。</li></ul>',
      '<ul><li><b>优先级：</b>先消耗 Antigravity 内含的 Claude 配额池，再溢出到你的 Claude Code 订阅。GPT 通道使用 Codex 配额，其中 Sol 的成本约为 Astra 的 1/4。</li><li><b>按模式处理配额：</b><code>/gemini-orchestrator</code> 会保留磁盘上的半成品文件并附带交接简报立即接力给下一个可用模型；<code>/gemini-orchestrator-pro</code> 与 <code>/gemini-orchestrator-research</code> 不妥协模型质量，保存检查点并在配额重置时间自动唤醒续跑。</li><li><b>无损 <code>Continue</code>：</b>预写式状态与实时会话落盘确保手动停止或超时后仍保留已完成 worker 与部分文件——只需输入 <code>Continue</code> 即可从断点继续。</li><li><b>计费防火墙与多账号：</b>默认剥离 <code>OPENAI_API_KEY</code> 与 <code>ANTHROPIC_API_KEY</code> 杜绝按量计费；<code>--profile work</code> 隔离不同账号与配额。</li></ul>'
    ],
    'q4': ['CLI 레퍼런스 · 깨끗한 제거', 'CLI リファレンスとクリーンアンインストール', 'CLI 参考与干净卸载'],
    'cli.1': ['CLI, 인증, 쿼터, 최신 모델 매트릭스를 점검합니다.', 'CLI・認証・クォータ・最新モデルマトリクスを検証します。', '检查 CLI、认证、配额与最新模型矩阵。'],
    'cli.2': ['이름 있는 프로필에 대해 같은 점검을 실행합니다.', '名前付きプロファイルに対して同じチェックを実行します。', '针对命名配置运行相同检查。'],
    'cli.3': ['러너 직접 실행 — npm 불필요.', 'ランナーを直接実行 — npm 不要。', '直接调用 runner——无需 npm。'],
    'cli.5': ['중단된 워커, 디스크의 부분 작성 파일, 실시간 쿼터 리셋 시각을 스캔합니다.', '中断したワーカー、途中のファイル、リアルタイムのクォータリセット時刻をスキャンします。', '扫描中断的 worker、磁盘上的半成品文件与实时配额重置时间。'],
    'cli.4': ['플러그인, 스킬, 캐시 상태를 제거합니다. 구독과 CLI는 그대로 유지됩니다.', 'プラグイン・スキル・キャッシュ状態を削除します。サブスクリプションと CLI はそのまま残ります。', '移除插件、技能与缓存状态。你的订阅与 CLI 保持不变。'],
    'foot.tag': ['모든 프런티어 모델을 하나로 지휘하세요', 'あらゆるフロンティアモデルを一つに指揮', '协同指挥每一个前沿模型'],
    'foot.c1': ['탐색', 'ナビゲーション', '导航'],
    'foot.c2': ['리소스', 'リソース', '资源'],
    'foot.mit': ['MIT 라이선스', 'MIT ライセンス', 'MIT 许可证'],
    'foot.built': ['Google Antigravity를 위해 제작된 독립 오픈소스 플러그인', 'Google Antigravity 向けに構築された独立オープンソースプラグイン', '面向 Google Antigravity 构建的独立开源插件']
  };

  /* Dynamic UI strings: [en, ko, ja, zh] */
  var U = {
    copy: ['Copy', '복사', 'コピー', '复制'],
    copied: ['Copied', '복사됨', 'コピー済み', '已复制'],
    copyPrompt: ['Copy prompt', '프롬프트 복사', 'プロンプトをコピー', '复制提示词'],
    detected: ['detected', '감지됨', '検出', '已检测'],
    language: ['Language', '언어', '言語', '语言'],
    skip: ['Skip to content', '본문으로 건너뛰기', '本文へスキップ', '跳到正文'],
    kCmd: ['Command', '명령', 'コマンド', '命令'],
    kD: ['Complexity', '복잡도', '複雑度', '复杂度'],
    kWorkers: ['Workers', '워커', 'ワーカー', 'Worker'],
    kPath: ['Critical path', '크리티컬 패스', 'クリティカルパス', '关键路径'],
    kVerify: ['Verification', '검증', '検証', '验证'],
    rule: [
      'D ≤ 1 → /gemini-orchestrator · D ≥ 2 (code/data) → /gemini-orchestrator-pro · research intent → /gemini-orchestrator-research',
      'D ≤ 1 → /gemini-orchestrator · D ≥ 2 (코드/데이터) → /gemini-orchestrator-pro · 연구 의도 → /gemini-orchestrator-research',
      'D ≤ 1 → /gemini-orchestrator · D ≥ 2（コード／データ）→ /gemini-orchestrator-pro · 研究意図 → /gemini-orchestrator-research',
      'D ≤ 1 → /gemini-orchestrator · D ≥ 2（代码/数据）→ /gemini-orchestrator-pro · 研究意图 → /gemini-orchestrator-research'
    ],
    serial: ['T(1) serial', 'T(1) 직렬', 'T(1) 直列', 'T(1) 串行'],
    parallel: ['T(N) parallel', 'T(N) 병렬', 'T(N) 並列', 'T(N) 并行'],
    speedup: ['critical-path speedup', '크리티컬 패스 가속', 'クリティカルパス高速化', '关键路径加速比'],
    repairNote: ['T(N) includes one repair loop triggered by Track B.', 'T(N)에는 Track B가 촉발한 수정 루프 1회가 포함됩니다.', 'T(N) には Track B が起動した修正ループ 1 回が含まれます。', 'T(N) 包含一次由 Track B 触发的修复循环。'],
    cleanNote: ['Track B runs concurrently: verification adds 0 s to the critical path.', 'Track B는 동시에 실행되어 크리티컬 패스에 0초를 더합니다.', 'Track B は並行実行され、クリティカルパスへの追加は 0 秒です。', 'Track B 并发运行：验证为关键路径增加 0 秒。'],
    legA: ['Track A · builder', 'Track A · 빌더', 'Track A・ビルダー', 'Track A · 构建者'],
    legB: ['Track B · checker', 'Track B · 검증자', 'Track B・チェッカー', 'Track B · 检查者'],
    legS: ['Support lane', '지원 레인', '支援レーン', '支援通道'],
    trackA: ['Track A · builder self-review', 'Track A · 빌더 자체 검토', 'Track A・ビルダーの自己レビュー', 'Track A · 构建者自查'],
    trackB: ['Track B · independent checker', 'Track B · 독립 검증자', 'Track B・独立チェッカー', 'Track B · 独立检查者'],
    cex: ['Minimal counterexample', '최소 반례', '最小反例', '最小反例'],
    bpass: ['Independent representation agrees — 0 counterexamples.', '독립 표현 일치 — 반례 0건.', '独立表現が一致 — 反例 0 件。', '独立表示一致——0 个反例。'],
    ok: ['Merged — both tracks agree.', '병합됨 — 두 트랙이 일치합니다.', 'マージ済み — 両トラックが一致。', '已合并——两条轨道一致。'],
    blocked: [
      'Blocked — counterexample returned to Track A. Self-review alone would have shipped this bug.',
      '차단됨 — 반례가 Track A로 반환되었습니다. 자체 검토만으로는 이 버그가 배포되었을 것입니다.',
      'ブロック — 反例を Track A に返却。自己レビューだけでは、このバグは出荷されていました。',
      '已阻止——反例已返回 Track A。仅靠自查，这个缺陷就会被发布。'
    ],
    rRepair: ['Track A · repair ← counterexample', 'Track A · 수정 ← 반례', 'Track A・修正 ← 反例', 'Track A · 修复 ← 反例']
  };

  /* Roles: [en, ko, ja, zh] */
  var R = {
    plan: ['Plan &amp; 4-flag scoring', '계획 · 4-플래그 채점', '計画と 4 フラグ採点', '规划与 4 标志评分'],
    contract: ['API contract &amp; schema', 'API 계약 · 스키마', 'API コントラクトとスキーマ', 'API 契约与 schema'],
    apiA: ['Track A · metrics API module A', 'Track A · 지표 API 모듈 A', 'Track A・メトリクス API モジュール A', 'Track A · 指标 API 模块 A'],
    apiB: ['Track A · metrics API module B', 'Track A · 지표 API 모듈 B', 'Track A・メトリクス API モジュール B', 'Track A · 指标 API 模块 B'],
    ui: ['Track A · dashboard UI, responsive', 'Track A · 대시보드 UI · 반응형', 'Track A・ダッシュボード UI・レスポンシブ', 'Track A · 仪表盘 UI · 响应式'],
    checkB: ['Track B · contract properties', 'Track B · 계약 속성', 'Track B・コントラクト特性', 'Track B · 契约属性'],
    integ: ['Integrate &amp; merge', '통합 · 병합', '統合とマージ', '集成与合并'],
    recall: ['Spec + 640K-token firmware recall', '사양 + 640K 토큰 펌웨어 회수', '仕様 + 640K トークンのファームウェアリコール', '规格 + 640K token 固件召回'],
    liftA: ['Track A · lifter implementation', 'Track A · 리프터 구현', 'Track A・リフター実装', 'Track A · 提升器实现'],
    gramB: ['Track B · independent grammar from spec', 'Track B · 사양 기반 독립 문법', 'Track B・仕様からの独立文法', 'Track B · 基于规格的独立文法'],
    fuzz: ['Differential fuzz harness', '차등 퍼징 하네스', '差分ファジング・ハーネス', '差分模糊测试框架'],
    docs: ['Field map &amp; docs', '필드 맵 · 문서', 'フィールドマップとドキュメント', '字段映射与文档'],
    gate: ['Merge gate', '병합 게이트', 'マージゲート', '合并闸门'],
    harness: ['Benchmark harness &amp; baseline', '벤치마크 하네스 · 기준선', 'ベンチマーク・ハーネスとベースライン', '基准框架与基线'],
    varA: ['Track A · kernel variant α', 'Track A · 커널 변형 α', 'Track A・カーネル変種 α', 'Track A · 内核变体 α'],
    varB: ['Track A · kernel variant β', 'Track A · 커널 변형 β', 'Track A・カーネル変種 β', 'Track A · 内核变体 β'],
    moon: ['Track A · Moonshot variant γ', 'Track A · 문샷 변형 γ', 'Track A・ムーンショット変種 γ', 'Track A · 登月变体 γ'],
    oracle: ['Track B · exact-rational oracle', 'Track B · 정확 유리수 오라클', 'Track B・厳密有理数オラクル', 'Track B · 精确有理数预言机'],
    select: ['Select &amp; verify winner', '우승안 선정 · 검증', '勝者の選定と検証', '选择并验证最优方案'],
    ledger: ['P1–2 · 1M context &amp; primary recon', 'P1–2 · 1M 맥락 · 원천 조사', 'P1–2・1M 文脈・一次調査', 'P1–2 · 1M 上下文与一手调研'],
    fermi: ['P2–3 · empirical probe &amp; budget', 'P2–3 · 실증 프로빙 · 자원 견적', 'P2–3・実証プローブ・資源見積', 'P2–3 · 实证探测与资源估算'],
    worlds: ['Track A · P3 Moonshot &amp; trade-offs', 'Track A · P3 문샷 · 대안 비교', 'Track A・P3 ムーンショット・比較', 'Track A · P3 登月探索与对比'],
    audit: ['Track B · data &amp; provenance audit', 'Track B · 데이터 · 출처 감사', 'Track B・データと出典の監査', 'Track B · 数据与来源审计'],
    premortem: ['P3 · pre-mortem &amp; re-verify', 'P3 · 프리모템 · 실전 재점검', 'P3・プレモーテム・再点検', 'P3 · 事前验尸与落地复核'],
    slice: ['P4 · Master Design synthesis', 'P4 · 마스터 설계안 완성', 'P4・マスター設計案の統合', 'P4 · 总体设计方案合成']
  };

  /* Scenarios */
  var M = {
    carbon: ['gemini', 'Gemini 4 Carbon'], neon: ['gemini', 'Gemini 4 Neon'],
    sol: ['gpt', 'GPT-6.2 Sol'], astra: ['gpt', 'GPT-6.2 Astra'], opus: ['claude', 'Claude Opus 5.5']
  };
  var SC = {
    fullstack: {
      cmd: '/gemini-orchestrator', flags: [1, 0, 0, 0], repair: 6,
      reason: [
        'Low risk, strong test oracle → balanced Sol lanes; the UI lane is scoped to Opus 5.5.',
        '위험 낮음, 강한 테스트 오라클 → 균형 Sol 레인; UI 레인은 Opus 5.5로 한정.',
        '低リスクで強いテストオラクル → バランス型 Sol レーン。UI レーンは Opus 5.5 に限定。',
        '风险低、测试预言机强 → 均衡 Sol 通道；UI 通道限定 Opus 5.5。'
      ],
      w: [
        ['neon', 'low', 'plan', 0, 3], ['carbon', 'medium', 'contract', 3, 7],
        ['sol', 'medium', 'apiA', 10, 14, 'A'], ['sol', 'medium', 'apiB', 10, 12, 'A'],
        ['opus', 'high', 'ui', 10, 16, 'A'], ['sol', 'low', 'checkB', 10, 9, 'B'],
        ['neon', 'medium', 'integ', 26, 5]
      ],
      a: ['214 / 214 own tests pass.', '자체 테스트 214 / 214 통과.', '自作テスト 214 / 214 合格。', '自有测试 214 / 214 通过。'],
      b: [
        'Contract property: page 8, size 3, item 2 resolves to the wrong row (off-by-one cursor).',
        '계약 속성: page 8, size 3, item 2가 잘못된 행으로 해석됨 (커서 off-by-one).',
        'コントラクト特性：page 8・size 3・item 2 が誤った行に解決される（カーソルの off-by-one）。',
        '契约属性：page 8、size 3、item 2 解析到错误的行（游标差一错误）。'
      ],
      cex: 'GET /metrics?page=8&size=3  item 2\nexpected row #23 · got row #24'
    },
    parser: {
      cmd: '/gemini-orchestrator-pro', flags: [1, 1, 1, 1], repair: 35,
      reason: [
        'All four flags set → max quality. Carbon recalls >272K of firmware; Astra builds and checks across a representation split.',
        '4개 플래그 모두 활성 → 최대 품질. Carbon이 272K 초과 펌웨어를 회수하고, Astra가 표현 분할로 구현·검증.',
        '4 フラグすべて成立 → 最大品質。Carbon が 272K 超のファームウェアをリコールし、Astra が表現分割で実装と検証を担当。',
        '四个标志全部成立 → 最高质量。Carbon 召回 >272K 固件；Astra 以表示分离方式构建并校验。'
      ],
      w: [
        ['carbon', 'high', 'recall', 0, 40], ['astra', 'xhigh', 'liftA', 40, 150, 'A'],
        ['astra', 'xhigh', 'gramB', 40, 120, 'B'], ['carbon', 'high', 'fuzz', 40, 90],
        ['sol', 'medium', 'docs', 40, 60], ['carbon', 'high', 'gate', 190, 15]
      ],
      a: ['Round-trip on builder fixtures: 1,204 / 1,204.', '빌더 픽스처 왕복 검증: 1,204 / 1,204.', 'ビルダーのフィクスチャで往復検証：1,204 / 1,204。', '构建者夹具往返验证：1,204 / 1,204。'],
      b: [
        'Independent grammar: re-encode(parse(x)) ≠ x — trailing unknown_bytes are dropped.',
        '독립 문법: re-encode(parse(x)) ≠ x — 후행 unknown_bytes가 누락됨.',
        '独立文法：re-encode(parse(x)) ≠ x — 末尾の unknown_bytes が欠落。',
        '独立文法：re-encode(parse(x)) ≠ x——尾部 unknown_bytes 被丢弃。'
      ],
      cex: 'x  = 7F 03 01 02 A1\nre = 7F 02 01 02      (unknown_bytes = [A1] lost)'
    },
    numeric: {
      cmd: '/gemini-orchestrator-pro', flags: [0, 1, 1, 1], repair: 20,
      reason: [
        'Weak oracle + high impact → parallel variants, an exact oracle as Track B, and one Astra (max) Moonshot.',
        '약한 오라클 + 높은 영향 → 병렬 변형, Track B로 정확 오라클, Astra (max) 문샷 1개.',
        '弱いオラクル + 高インパクト → 並列バリアント、Track B に厳密オラクル、Astra (max) ムーンショット 1 本。',
        '弱预言机 + 高影响 → 并行变体，以精确预言机作为 Track B，外加一个 Astra (max) 登月方案。'
      ],
      w: [
        ['carbon', 'high', 'harness', 0, 20], ['astra', 'xhigh', 'varA', 20, 60, 'A'],
        ['astra', 'xhigh', 'varB', 20, 55, 'A'], ['astra', 'max', 'moon', 20, 80, 'A'],
        ['astra', 'xhigh', 'oracle', 20, 45, 'B'], ['carbon', 'high', 'select', 100, 10]
      ],
      a: ['Benchmark score +4.1% over baseline.', '벤치마크 점수 기준선 대비 +4.1%.', 'ベンチマークスコアがベースライン比 +4.1%。', '基准分数较基线 +4.1%。'],
      b: [
        'Exact-rational oracle: the tail tile of shape (8, 3, 2) is skipped — the +4.1% is reward hacking.',
        '정확 유리수 오라클: (8, 3, 2) 형상의 마지막 타일이 건너뛰어짐 — +4.1%는 보상 해킹.',
        '厳密有理数オラクル：形状 (8, 3, 2) の末尾タイルがスキップされている — +4.1% は報酬ハッキング。',
        '精确有理数预言机：形状 (8, 3, 2) 的尾部 tile 被跳过——+4.1% 属于奖励作弊。'
      ],
      cex: 'shape = (8, 3, 2)\nmax|Δ| = 3.0e-1   tol = 1e-6'
    },
    rl: {
      cmd: '/gemini-orchestrator-research', flags: [1, 1, 1, 0], repair: 15,
      reason: [
        'Research & planning intent → Carbon leads 1M context, direction & Master Design; Astra stress-tests algorithmic Moonshots & bounds.',
        '기획·연구 의도 → Carbon이 1M 맥락·기획과 마스터 설계를 주도하고, Astra가 알고리즘 문샷·정량 경계를 검증.',
        '企画・研究意図 → Carbon が 1M 文脈・企画と最終マスター設計を主導し、Astra が数理ムーンショットと境界を検証。',
        '规划与研究意图 → Carbon 主导 1M 上下文、方向规划与总体设计，Astra 校验算法登月方案与定量边界。'
      ],
      w: [
        ['carbon', 'high', 'ledger', 0, 35], ['astra', 'xhigh', 'fermi', 35, 20],
        ['astra', 'max', 'worlds', 55, 50, 'A'], ['carbon', 'high', 'audit', 35, 45, 'B'],
        ['carbon', 'high', 'premortem', 55, 30], ['carbon', 'high', 'slice', 105, 25]
      ],
      a: ['Draft blueprint is internally consistent.', '초안 블루프린트 내부 일관성 확인.', '設計図ドラフトは内部的に整合。', '蓝图草案内部一致。'],
      b: [
        'Data audit: the logged behavior-policy field unknown_bytes is dropped by the loader → importance weights default to 1.0; the probe check fails.',
        '데이터 감사: 로그된 행동 정책 필드 unknown_bytes가 로더에서 누락 → 중요도 가중치가 1.0으로 기본 설정; 프로브 검증 불통과.',
        'データ監査：ログ済みの行動方策フィールド unknown_bytes がローダーで欠落 → 重要度重みが既定値 1.0 に。プローブ検証不合格。',
        '数据审计：加载器丢弃了记录的行为策略字段 unknown_bytes → 重要性权重默认为 1.0；探测校验不通过。'
      ],
      cex: 'ρ = π / μ\nμ := 1.0 on 18.4% of transitions'
    }
  };
  var FLAGS = ['coupled', 'uncertain', 'highImpact', 'weakOracle'];

  /* ------------------------------------------------------------------ helpers */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function u(k) { return U[k][IDX[lang]]; }
  function tr(arr) { return arr[IDX[lang]]; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmt(min) { return min < 90 ? min + ' min' : (min / 60).toFixed(1) + ' h'; }
  function pct(v) { return (Math.round(v * 1000) / 10) + '%'; }

  /* ------------------------------------------------------------------ i18n */
  var EN = {};
  $$('[data-i18n]').forEach(function (el) { EN[el.getAttribute('data-i18n')] = el.innerHTML; });
  var EN_TITLE = document.title;

  function applyLang(l, persist) {
    lang = LANGS.indexOf(l) > -1 ? l : 'en';
    var i = IDX[lang] - 1;
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      var v = (lang === 'en' || !S[k]) ? EN[k] : S[k][i];
      if (v != null && el.innerHTML !== v) el.innerHTML = v;
    });
    document.title = lang === 'en' ? EN_TITLE : S['meta.title'][i];
    root.lang = lang;
    root.setAttribute('data-lang', lang);
    $('#langCur').textContent = SHORT[lang];
    $$('#langMenu li').forEach(function (li) { li.setAttribute('aria-selected', String(li.getAttribute('data-lang') === lang)); });
    $('#langBtn').setAttribute('aria-label', u('language') + ': ' + SHORT[lang]);
    $('.skip').textContent = u('skip');
    $$('.copy').forEach(function (b) { if (!b.classList.contains('is-done')) b.textContent = u(b.getAttribute('data-label')); });
    $$('.det').forEach(function (d) { d.textContent = u('detected'); });
    if (persist) {
      try { localStorage.setItem('gemini_orchestrator_lang', lang); } catch (e) {}
      try {
        var url = new URL(location.href);
        if (url.searchParams.has('lang')) { url.searchParams.set('lang', lang); history.replaceState(null, '', url); }
      } catch (e) {}
    }
    render();
  }

  /* Language menu */
  var langBtn = $('#langBtn'), langMenu = $('#langMenu');
  function openMenu() {
    langMenu.hidden = false; langBtn.setAttribute('aria-expanded', 'true');
    var cur = $('#langMenu li[aria-selected="true"]') || $('#langMenu li'); cur.focus();
  }
  function closeMenu(focusBtn) {
    if (langMenu.hidden) return;
    langMenu.hidden = true; langBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) langBtn.focus();
  }
  langBtn.addEventListener('click', function (e) { e.stopPropagation(); langMenu.hidden ? openMenu() : closeMenu(); });
  langMenu.addEventListener('click', function (e) {
    var li = e.target.closest('li[data-lang]'); if (!li) return;
    applyLang(li.getAttribute('data-lang'), true); closeMenu(true);
  });
  langMenu.addEventListener('keydown', function (e) {
    var items = $$('li', langMenu), i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i > -1) { applyLang(items[i].getAttribute('data-lang'), true); closeMenu(true); } }
    else if (e.key === 'Escape' || e.key === 'Tab') { closeMenu(e.key === 'Escape'); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.lang')) closeMenu(); });

  /* ------------------------------------------------------------------ Antigravity orbital dash-particle field */
  (function initParticles() {
    var canvas = $('#heroParticles');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var colors = ['#3279f9', '#4285f4', '#7b61ff', '#ea4335', '#fbbc04', '#34a853'];
    var dots = [];
    var w = 0, h = 0, raf = 0;

    function sstep(a, b, v) {
      var x = (v - a) / (b - a);
      x = x < 0 ? 0 : (x > 1 ? 1 : x);
      return x * x * (3 - 2 * x);
    }

    function seed() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(320, Math.round(rect.width || window.innerWidth));
      h = Math.max(520, Math.round(rect.height || 860));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots.length = 0;
      var cx = w * 0.5, cy = Math.min(265, h * 0.31);
      var maxR = Math.hypot(w * 0.56, h * 0.72);
      /* Seed full 360-degree rings so rotation never brings rectangular holes into view */
      for (var r = 115; r < maxR; r += 34) {
        var count = Math.max(12, Math.round((2 * Math.PI * r) / 48));
        for (var k = 0; k < count; k++) {
          var a = (k / count) * Math.PI * 2 + (r * 0.013);
          var hueIdx = Math.floor(((a + Math.PI) / (Math.PI * 2)) * colors.length + (r * 0.01)) % colors.length;
          dots.push({
            r: r, a: a, cx: cx, cy: cy,
            len: 3.8 + ((k + r) % 4) * 1.1,
            col: colors[(hueIdx + colors.length) % colors.length],
            alpha: Math.min(0.82, 0.32 + (r / maxR) * 0.50),
            spd: (0.00012 + (r % 7) * 0.00002) * (k % 2 === 0 ? 1 : 0.7)
          });
        }
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      var cx = w * 0.5;
      var cyLockup = 172;
      var rxIn = Math.min(w * 0.27, 360);
      var ryIn = 124;
      var rxOut = w * 0.60;
      var ryOut = h * 0.64;
      var cyOut = h * 0.34;
      var padX = Math.min(44, w * 0.055);

      ctx.lineCap = 'round';
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        var ang = p.a + (reduced ? 0 : t * p.spd);
        var x = p.cx + Math.cos(ang) * p.r * 1.18;
        var y = p.cy + Math.sin(ang) * p.r * 0.78;
        if (x < -16 || x > w + 16 || y < -16 || y > h + 16) continue;

        /* Live spatial envelope: soft inner sanctuary around headline + elliptical outer vignette */
        var dIn = Math.hypot((x - cx) / rxIn, (y - cyLockup) / ryIn);
        var inFade = sstep(0.72, 1.08, dIn);
        if (inFade < 0.01) continue;

        var dOut = Math.hypot((x - cx) / rxOut, (y - cyOut) / ryOut);
        var radialFade = 1 - sstep(0.70, 1.06, dOut);
        var edgeX = sstep(0, padX, x) * sstep(0, padX, w - x);
        var edgeY = sstep(0, 52, y) * (1 - sstep(h * 0.58, h * 0.96, y));
        var env = inFade * radialFade * edgeX * edgeY;
        if (env < 0.015) continue;

        var tangent = ang + Math.PI * 0.38;
        var half = p.len * (0.62 + 0.38 * env) * 0.5;
        var dx = Math.cos(tangent) * half;
        var dy = Math.sin(tangent) * half;
        ctx.beginPath();
        ctx.strokeStyle = p.col;
        ctx.globalAlpha = p.alpha * env;
        ctx.lineWidth = 1.7 + 0.45 * env;
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (!reduced && currentView === 'overview' && !document.hidden) {
        raf = requestAnimationFrame(draw);
      } else {
        raf = 0;
      }
    }

    seed();
    draw(0);
    window.addEventListener('resize', function () { seed(); if (!raf) draw(performance.now()); });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !reduced && currentView === 'overview' && !raf) raf = requestAnimationFrame(draw);
    });
    window._resumeParticles = function () {
      if (!reduced && currentView === 'overview' && !raf) { seed(); raf = requestAnimationFrame(draw); }
    };
  })();

  /* ------------------------------------------------------------------ tabs */
  var tabs = $$('.tabs [role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') n = tabs[0];
      else if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* OS hint in Shell tab */
  (function () {
    var p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '').toLowerCase();
    var os = /win/.test(p) ? 'win' : (/mac|linux|x11|iphone|ipad|android/.test(p) ? 'unix' : null);
    if (!os) return;
    var d = $('.cmd-row[data-os="' + os + '"] .det'); if (d) d.hidden = false;
  })();

  /* ------------------------------------------------------------------ copy */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.copy[data-copy]'); if (!b) return;
    var src = document.getElementById(b.getAttribute('data-copy')); if (!src) return;
    copyText(src.textContent.trim()).then(function () {
      b.classList.add('is-done'); b.textContent = u('copied');
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.classList.remove('is-done'); b.textContent = u(b.getAttribute('data-label')); }, 1600);
    }, function () {});
  });

  /* ------------------------------------------------------------------ inspector */
  var state = { sc: 'fullstack', bug: false };
  var traceEl = $('#trace');
  var pills = $$('.pill');
  var bugEl = $('#bugToggle');

  function render() {
    if (!traceEl) return;
    var sc = SC[state.sc];
    var lanes = sc.w.map(function (w) { return { m: M[w[0]], eff: w[1], role: R[w[2]], s: w[3], d: w[4], t: w[5] || '' }; });
    var tn = 0, t1 = 0;
    lanes.forEach(function (l) { t1 += l.d; tn = Math.max(tn, l.s + l.d); });
    if (state.bug) {
      lanes.push({ m: lanes.filter(function (l) { return l.t === 'A'; })[0].m, eff: lanes.filter(function (l) { return l.t === 'A'; })[0].eff, role: U.rRepair, s: tn, d: sc.repair, t: 'R' });
      t1 += sc.repair; tn += sc.repair;
    }
    var D = sc.flags.reduce(function (a, b) { return a + b; }, 0);
    var speed = (t1 / tn).toFixed(1);

    var flagsHtml = FLAGS.map(function (f, i) {
      return '<span class="flag' + (sc.flags[i] ? ' on' : '') + '">' + f + ' <b>' + sc.flags[i] + '</b></span>';
    }).join('');

    var lanesHtml = lanes.map(function (l) {
      var cls = l.t === 'A' ? ' is-a' : l.t === 'B' ? ' is-b' : l.t === 'R' ? ' is-repair' : '';
      return '<div class="lane' + cls + '">' +
        '<div class="lane-model"><svg class="mi" aria-hidden="true"><use href="#i-' + l.m[0] + '"/></svg><span>' + l.m[1] + '</span></div>' +
        '<code class="lane-eff">' + l.eff + '</code>' +
        '<div class="lane-role">' + tr(l.role) + '</div>' +
        '<div class="lane-bar" aria-hidden="true"><i style="left:' + pct(l.s / t1) + ';width:' + pct(l.d / t1) + '"></i><b class="tn" style="left:' + pct(tn / t1) + '"></b></div>' +
        '</div>';
    }).join('');

    var bFail = state.bug;
    var verifyHtml =
      '<div class="track"><div class="track-h"><span>' + u('trackA') + '</span><span class="st">PASS</span></div><p>' + esc(tr(sc.a)) + '</p></div>' +
      '<div class="track' + (bFail ? ' is-fail' : '') + '"><div class="track-h"><span>' + u('trackB') + '</span><span class="st' + (bFail ? ' fail' : '') + '">' + (bFail ? 'FAIL' : 'PASS') + '</span></div>' +
        '<p>' + esc(bFail ? tr(sc.b) : u('bpass')) + '</p>' +
        (bFail ? '<div class="cex"><span class="cex-k">' + u('cex') + '</span>' + esc(sc.cex) + '</div>' : '') +
      '</div>' +
      '<p class="verdict"><span class="sym">' + (bFail ? '✗' : '✓') + '</span><span>' + (bFail ? u('blocked') : u('ok')) + '</span></p>';

    traceEl.innerHTML =
      row(u('kCmd'), '<div class="t-cmd"><code>' + sc.cmd + '</code><span class="t-reason">' + esc(tr(sc.reason)) + '</span></div>') +
      row(u('kD'), '<div class="flags">' + flagsHtml + '<span class="d-eq">D = ' + D + ' / 4</span></div><p class="d-rule">' + esc(u('rule')) + '</p>') +
      row(u('kWorkers') + ' · N=' + lanes.length,
        '<div class="lanes">' + lanesHtml + '</div>' +
        '<div class="legend"><span><i class="lg-a"></i>' + u('legA') + '</span><span><i class="lg-b"></i>' + u('legB') + '</span><span><i></i>' + u('legS') + '</span><span><i class="lg-tn"></i>T(N)</span></div>') +
      row(u('kPath'),
        '<div class="path"><div class="path-bars">' +
          '<div class="pb serial"><span class="pb-k">' + u('serial') + '</span><span class="pb-track"><i style="width:100%"></i></span><span class="pb-v">' + fmt(t1) + '</span></div>' +
          '<div class="pb"><span class="pb-k">' + u('parallel') + '</span><span class="pb-track"><i style="width:' + pct(tn / t1) + '"></i></span><span class="pb-v">' + fmt(tn) + '</span></div>' +
        '</div><div class="speed"><b>' + speed + '×</b><span>' + u('speedup') + '</span></div>' +
        '<p class="path-note">' + (bFail ? u('repairNote') : u('cleanNote')) + '</p></div>') +
      row(u('kVerify'), '<div class="verify">' + verifyHtml + '</div>');
  }
  function row(k, v) { return '<div class="t-row"><div class="t-k">' + k + '</div><div class="t-v">' + v + '</div></div>'; }

  function selectPill(p, focus) {
    pills.forEach(function (x) { var on = x === p; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; });
    state.sc = p.getAttribute('data-sc');
    if (focus) p.focus();
    render();
  }
  pills.forEach(function (p, i) {
    p.addEventListener('click', function () { selectPill(p); });
    p.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = pills[(i + 1) % pills.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = pills[(i - 1 + pills.length) % pills.length];
      if (n) { e.preventDefault(); selectPill(n, true); }
    });
  });
  bugEl.addEventListener('change', function () { state.bug = bugEl.checked; render(); });

  /* ------------------------------------------------------------------ views + hash routing */
  var views = {
    overview: $('#overviewView'),
    spec: $('#specView'),
    bench: $('#benchView')
  };
  var navViews = $$('.nav-view');
  var currentView = root.getAttribute('data-view');
  if (!views[currentView]) currentView = 'overview';

  function setView(v) {
    currentView = v;
    root.setAttribute('data-view', v);
    Object.keys(views).forEach(function (k) {
      views[k].hidden = (k !== v);
    });
    navViews.forEach(function (a) {
      if (a.getAttribute('data-view') === v) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (v === 'overview' && window._resumeParticles) window._resumeParticles();
  }

  function resolveHash(rawHash) {
    var id = decodeURIComponent((rawHash || '').replace(/^#/, ''));
    if (!id || id === 'top') return { view: 'overview', scrollEl: null };
    if (id === 'spec') return { view: 'spec', scrollEl: null };
    if (id === 'benchmarks') return { view: 'bench', scrollEl: null };
    var target = document.getElementById(id);
    if (!target) return null;
    if (views.bench.contains(target)) return { view: 'bench', scrollEl: id === 'matrix' ? null : target };
    if (views.spec.contains(target)) return { view: 'spec', scrollEl: target };
    if (views.overview.contains(target)) return { view: 'overview', scrollEl: target };
    return null;
  }

  function route(rawHash, userInitiated) {
    var r = resolveHash(rawHash);
    if (!r) return;
    var changed = r.view !== currentView;
    setView(r.view);
    if (r.scrollEl) {
      var headerH = ($('.site-header') && $('.site-header').offsetHeight) || 90;
      var top = Math.max(0, Math.round(r.scrollEl.getBoundingClientRect().top + window.scrollY - headerH - 16));
      window.scrollTo(0, top);
    } else if (changed || userInitiated) {
      window.scrollTo(0, 0);
    }
  }

  window.addEventListener('hashchange', function () { route(location.hash, true); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href === '#main') return;
    var r = resolveHash(href);
    if (!r) return;
    e.preventDefault();
    var nextHash = (href === '#top') ? '' : href;
    var nextUrl = location.pathname + location.search + nextHash;
    if (location.pathname + location.search + location.hash !== nextUrl) {
      history.pushState(null, '', nextUrl);
    }
    route(href, true);
  });

  /* ------------------------------------------------------------------ boot */
  setView(currentView);
  applyLang(lang, false);
  route(location.hash, false);
  root.classList.remove('i18n-wait');
})();
