export type Language = 'en' | 'ja' | 'zh'
const strings = {
  modality: ['Image modality', '画像の種類', '影像类型'],
  modalityHelp: [
    'Switch between T1 and DTI (color FA) at the same coordinates. DTI uses OpenMAP-D labels. Use the eye button to view the original image.',
    'T1 と DTI（カラーFA）は同じ座標で切り替わります。DTI の領域は OpenMAP-D の定義です。目のボタンで元画像を確認できます。',
    '可在相同坐标切换 T1 和 DTI（彩色 FA）。DTI 使用 OpenMAP-D 分区。点击眼睛图标查看原图。',
  ],
  loadingDTI: ['Loading DTI…', 'DTI を読み込み中…', '正在加载 DTI…'],
  failedDTI: [
    'DTI unavailable. Select DTI to retry.',
    'DTI を読み込めません。DTI を押すと再試行します。',
    '无法加载 DTI，点击 DTI 重试。',
  ],
  dtiVersion: [
    'Color FA · OpenMAP-D region definitions',
    'カラーFA · OpenMAP-D の領域定義',
    '彩色 FA · OpenMAP-D 区域定义',
  ],
  dtiTypes: [
    'In DTI, Type 1 has 170 regions and Type 2 has 156 at Level 5. Levels 1–4 share the same definitions.',
    'DTI のレベル5はタイプ1が170領域、タイプ2が156領域です。レベル1〜4は共通です。',
    'DTI 的第5级包含170个区域（类型1）或156个区域（类型2）。第1至4级采用相同定义。',
  ],
  translation: [
    'English is the official version. GPT translated the Japanese and Chinese versions.',
    '正式版は英語です。日本語版と中国語版はGPTによる翻訳です。',
    '英文版为正式版本。日文版和中文版由 GPT 翻译。',
  ],
  language: ['Language', '言語', '语言'],
  guide: ['Guide', '使い方', '指南'],
  paper: ['Paper', '論文', '论文'],
  cite: ['Cite', '引用', '引用'],
  type: ['Type', 'タイプ', '类型'],
  level: ['Level', 'レベル', '层级'],
  opacity: ['Opacity', '不透明度', '不透明度'],
  overlay: ['Toggle overlay', '色の表示切り替え', '切换叠加显示'],
  cross: ['Toggle crosshairs', '十字線の表示切り替え', '切换十字线'],
  reset: ['Reset viewer', '初期表示に戻す', '重置视图'],
  loading: ['Loading Eve atlas…', 'Eve アトラスを読み込み中…', '正在加载 Eve 图谱…'],
  failed: [
    'Atlas could not be loaded. Check the local data files and reload.',
    'アトラスを読み込めません。データファイルを確認して再読み込みしてください。',
    '无法加载图谱。请检查本地数据文件并刷新。',
  ],
  fallback: [
    'Enable WebGL 2 for the 3D view.',
    '3D 表示には WebGL 2 を有効にしてください。',
    '请启用 WebGL 2 以查看三维图像。',
  ],
  hint: [
    'Scroll to slice · Drag 3D to rotate',
    'スクロールで断面移動 · ドラッグで3D回転',
    '滚动切换切片 · 拖动旋转三维模型',
  ],
  selected: ['Selected region', '選択領域', '已选区域'],
  locked: ['Isolated region', '固定中の領域', '已锁定区域'],
  center: ['Center', '中心に移動', '居中'],
  solo: ['Isolate', '単独表示', '单独显示'],
  unpin: ['Exit isolate', '固定を解除', '取消锁定'],
  bilateral: ['Merge L/R', '左右を統合', '合并左右'],
  pairHelp: [
    'Merge L/R groups matching left and right regions under one name and color. Search by either name, code or label ID. A dash marks an absent side. Unpaired regions keep their original labels.',
    '「左右を統合」をオンにすると、左右で対応する領域を同じ名前と色でまとめます。左右どちらの名前・略称・IDでも検索できます。「—」は画像内に該当する側の領域がないことを示します。左右の区別がない領域はそのままです。',
    '开启“合并左右”后，左右对应区域会合为一项并使用同一种颜色。可用任一侧的名称、缩写或编号搜索。“—”表示模板中缺少该侧区域。没有左右之分的区域保持不变。',
  ],
  multi: ['Multi-select', '複数選択', '多选'],
  clear: ['Clear all', 'すべて解除', '全部清除'],
  remove: ['Remove', '選択から外す', '移除'],
  choose: ['Choose regions from the list', '一覧から領域を選択', '请从列表中选择区域'],
  chosen: ['Selected regions', '選択した領域', '已选区域'],
  isolated: ['Isolated regions', '固定中の領域', '已锁定区域'],
  isolateSet: ['Isolate', '選択のみ表示', '仅显示所选'],
  regions: ['Regions', '領域一覧', '区域列表'],
  search: ['Search name, code or ID', '領域名・略称・ID で検索', '按名称、缩写或编号搜索'],
  none: [
    'No matching regions at this level.',
    'このレベルに該当する領域はありません。',
    '当前层级无匹配区域。',
  ],
  absent: ['Absent from this template', 'この画像にはない領域', '此模板中无对应区域'],
  outside: ['Outside atlas', '領域外', '图谱外'],
  pick: [
    'Select a labeled voxel or region.',
    '断面または一覧から領域を選択してください。',
    '请从切片或列表中选择区域。',
  ],
  label: ['Label', 'ラベル', '标签'],
  off: ['Off', 'オフ', '关闭'],
  axial: ['Axial', '水平断', '轴状面'],
  coronal: ['Coronal', '冠状断', '冠状面'],
  sagittal: ['Sagittal', '矢状断', '矢状面'],
  surface: ['3D surface', '3D 表面', '三维表面'],
  expand: ['Expand', '拡大', '放大'],
  restore: ['Restore grid', '4画面に戻す', '恢复四视图'],
  spacing: ['1 mm isotropic', '1 mm 等方性', '1 mm 各向同性'],
  research: ['For research use only', '研究用途限定', '仅供研究使用'],
  close: ['Close', '閉じる', '关闭'],
  heading: ['Explore the atlas', 'アトラスの使い方', '浏览图谱'],
  sliceNumber: ['Slice number', '断面番号', '切片编号'],
  previousSlice: ['Previous slice', '前の断面', '上一张切片'],
  nextSlice: ['Next slice', '次の断面', '下一张切片'],
  slices: [
    'Click or drag on a slice to move the crosshairs. Scroll to step through slices. On touchscreens, drag the slider below each view or tap − and + to move one slice at a time. Axial and coronal views use radiological orientation. The subject’s left (L) appears on the right of the screen and their right (R) on the left. Coordinates use the template’s NIfTI world space.',
    '断面上をクリックまたはドラッグすると十字線が移動します。スクロールで断面を切り替えます。スマホでは各断面の下のバーをドラッグして移動できます。− と ＋ をタップすると1枚ずつ移動します。水平断と冠状断は放射線学的表示です。被写体の左（L）が画面の右に、右（R）が画面の左に表示されます。座標はテンプレートの NIfTI ワールド座標です。',
    '点击或拖动切片可移动十字线，滚动可切换切片。在触摸屏上，拖动各视图下方的滑块可快速切换，点按 − 或 + 可逐张移动。轴状面和冠状面采用放射学显示方式。受试者的左侧（L）显示在屏幕右侧，右侧（R）显示在屏幕左侧。坐标为模板的 NIfTI 世界坐标。',
  ],
  rotate: [
    'Drag the 3D surface to rotate and scroll to zoom. Click to select the region at the nearest triangle vertex of the smoothed surface.',
    '3D 表面をドラッグすると回転し、スクロールすると拡大・縮小します。クリックすると、平滑化した表面メッシュの三角形で最も近い頂点の領域を選びます。',
    '拖动三维表面可旋转，滚动可缩放。点击平滑表面后，选中所点击三角形最近顶点对应的区域。',
  ],
  multiple: [
    'Multi-select keeps the current region. Add or remove regions from the list or the 3D brain without moving the slices. To jump to a region, click its name above the list or use Center.',
    '「複数選択」では、現在の領域を残したまま、一覧や3D表示から領域を追加・解除できます。断面の位置は変わりません。移動するには、一覧の上にある選択済みの領域名か「中心に移動」を押してください。',
    '开启“多选”会保留当前区域。在列表或三维视图中添加或取消选择区域时，切片位置保持不变。点击列表上方已选区域的名称或“居中”即可跳转。',
  ],
  pinning: [
    'Isolate keeps only the selected regions in color as you move through slices or rotate the 3D view. Their relative positions and sizes are preserved. Clearing the selection keeps Isolate on. Exit isolate to show all regions again.',
    '「単独表示」または「選択のみ表示」を押すと、断面移動や3D回転中も選択した領域だけに色が付きます。3Dでは領域同士の位置関係と大きさの比率を保ちます。選択をすべて外しても「選択のみ表示」は続きます。「固定を解除」で全領域の表示に戻ります。',
    '点击“单独显示”或“仅显示所选”后，移动切片或旋转三维模型时仅所选区域保留颜色，且保持相对位置和大小比例。清空选择后仍保持“仅显示所选”模式。点击“取消锁定”可重新显示所有区域。',
  ],
  types: [
    'Type 1 separates cortical gray matter from adjacent white matter. Type 2 groups them. Level 1 is the broadest and Level 5 the most detailed.',
    'タイプ 1 は皮質灰白質と隣接する白質を分け、タイプ 2 はまとめて表示します。レベル 1 が最も大まかで、レベル 5 が最も詳細です。',
    '类型 1 将皮层灰质与相邻白质分开，类型 2 将两者合并。层级 1 最粗略，层级 5 最详细。',
  ],
  lookup: [
    'Search this level in any of the three languages, or use a code or ID. A dash marks labels absent from the template. Select a match to jump inside it.',
    '表示中のレベルを日本語・英語・中国語の領域名、略称、ID で検索できます。「—」は画像内に該当領域がないことを示します。候補を選ぶと領域内に移動します。',
    '可用中文、日文、英文名称、缩写或编号搜索当前层级。破折号表示模板中没有该区域。选择搜索结果即可跳转至区域内部。',
  ],
  keys: [
    '/ Search · C Crosshairs · O Overlay · R Reset · Esc Exit expanded view',
    '/ 検索 · C 十字線 · O 色の表示 · R 初期化 · Esc 拡大表示を終了',
    '/ 搜索 · C 十字线 · O 叠加显示 · R 重置 · Esc 退出放大视图',
  ],
  citation: ['Cite OpenMAP-T1', 'OpenMAP-T1 の引用方法', '引用 OpenMAP-T1'],
  citeHelp: [
    'Please use the citation information on the OpenMAP-T1 article page and follow the citation style required by your journal or institution.',
    'OpenMAP-T1 の論文ページから引用情報を取得し、投稿先の雑誌や所属機関が指定する形式で引用してください。',
    '请从 OpenMAP-T1 论文页面获取引文信息，并按照投稿期刊或所在机构要求的格式引用。',
  ],
  openPaper: ['Open article', '論文ページを開く', '打开论文页面'],
  version: [
    'Region definitions follow OpenMAP-T1 V4 and later.',
    '※ 領域の定義は OpenMAP-T1 V4 以降に準拠しています。',
    '注：区域定义采用 OpenMAP-T1 V4 及后续版本的标准。',
  ],
} as const
export type Key = keyof typeof strings
const langs: Language[] = ['en', 'ja', 'zh']
// Holds only a language picked from the menu. The former 'eve-language' key also
// stored automatic browser matches, so it is no longer read.
const storageKey = 'eve-language-choice'
export function preferred(): Language {
  let pref: string | null = null
  try {
    pref = localStorage.getItem(storageKey)
  } catch {}
  return langs.find((l) => l === pref) ?? 'en'
}
export function remember(lang: Language) {
  try {
    localStorage.setItem(storageKey, lang)
  } catch {}
}
export let language = preferred()
export function t(key: Key) {
  return strings[key][langs.indexOf(language)]
}
export function localize(lang: Language) {
  language = lang
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang
  document
    .querySelectorAll<HTMLElement>('[data-text]')
    .forEach((el) => (el.textContent = t(el.dataset.text as Key)))
  document.querySelectorAll<HTMLElement>('[data-label]').forEach((el) => {
    const label = t(el.dataset.label as Key)
    el.setAttribute('aria-label', label)
    if (el.dataset.key) el.title = label + ' (' + el.dataset.key + ')'
  })
  document.querySelectorAll('#types button').forEach((b, i) => (b.textContent = t('type') + ' ' + (i + 1)))
  document.querySelector<HTMLInputElement>('#query')!.placeholder = t('search')
}
