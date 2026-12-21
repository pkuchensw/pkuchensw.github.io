(() => {
  // Representative map points for the named places, never the camera's GPS data.
  // The optional cover number picks the first photograph shown on the map.
  const places = [
    ['北京', 'Beijing', 'China', 116.41, 39.90, 3],
    ['芝加哥', 'Chicago', 'Illinois, USA', -87.63, 41.88, 3],
    ['香槟', 'Champaign', 'Illinois, USA', -88.24, 40.12],
    ['伊斯坦布尔', 'Istanbul', 'Türkiye', 28.98, 41.01],
    ['首尔', 'Seoul', 'South Korea', 126.98, 37.57, 2],
    ['新加坡', 'Singapore', 'Marina Bay', 103.85, 1.29],
    ['丽江', 'Lijiang', 'Yunnan, China', 100.23, 26.87, 3],
    ['喀纳斯', 'Kanas', 'Xinjiang, China', 87.02, 48.75],
    ['天山', 'Tian Shan', 'Xinjiang, China', 84.3, 43.1],
    ['上海', 'Shanghai', 'China', 121.47, 31.23],
    ['杭州', 'Hangzhou', 'Zhejiang, China', 120.16, 30.27],
    ['西安', 'Xi’an', 'Shaanxi, China', 108.94, 34.34],
    ['大同', 'Datong', 'Shanxi, China', 113.30, 40.08],
    ['阿那亚', 'Aranya', 'Hebei, China', 119.31, 39.65],
    ['青岛', 'Qingdao', 'Shandong, China', 120.38, 36.07],
    ['安徽宿松', 'Susong', 'Anhui, China', 116.13, 30.15],
    ['重庆', 'Chongqing', 'China', 106.55, 29.56],
    ['大理', 'Dali', 'Yunnan, China', 100.27, 25.61],
    ['贵州千户苗寨', 'Xijiang', 'Miao Village · Guizhou, China', 108.17, 26.50],
    ['深圳', 'Shenzhen', 'Guangdong, China', 114.06, 22.54],
    ['香港', 'Hong Kong', 'China', 114.17, 22.32],
    ['海南', 'Hainan', 'China', 109.75, 19.20],
    ['哈尔滨', 'Harbin', 'Heilongjiang, China', 126.53, 45.80],
    ['苏州', 'Suzhou', 'Jiangsu, China', 120.62, 31.30],
    ['南京', 'Nanjing', 'Jiangsu, China', 118.80, 32.06],
    ['合肥', 'Hefei', 'Anhui, China', 117.23, 31.82],
    ['武汉', 'Wuhan', 'Hubei, China', 114.31, 30.59],
    ['昆明', 'Kunming', 'Yunnan, China', 102.83, 24.88],
    ['成都', 'Chengdu', 'Sichuan, China', 104.07, 30.57],
    ['兰州', 'Lanzhou', 'Gansu, China', 103.83, 36.06],
    ['西宁', 'Xining', 'Qinghai, China', 101.78, 36.62],
    ['敦煌', 'Dunhuang', 'Gansu, China', 94.66, 40.14]
  ].map(([key, name, region, lon, lat, cover = 1]) => ({ key, name, region, lon, lat, cover }));

  const captions = {
    '北京': ['Ultimate Frisbee', 'On the field', 'By the palace moat', 'Under the trees', 'Spring blossoms', 'Tents after dark'],
    '芝加哥': ['Match day', 'A Sunday on La Grande Jatte', 'The skyline at dusk'],
    '香槟': ['The quad', 'Evening light'],
    '伊斯坦布尔': ['Minarets by the water'],
    '首尔': ['Locks above the city', 'DARTS · ICML 2026'],
    '新加坡': ['The Merlion at night'],
    '丽江': ['Street corners', 'On the forest trail', 'Mountain light'],
    '喀纳斯': ['A bend in the river'],
    '天山': ['Alpine meadows'],
    '上海': ['Pudong skyline at night'],
    '杭州': ['A pagoda across West Lake'],
    '西安': ['On the city wall'],
    '大同': ['Sunset over the wall'],
    '阿那亚': ['A chapel by the sea'],
    '青岛': ['Marina at sunset'],
    '安徽宿松': ['A basket of peppers'],
    '重庆': ['Riverside lights'],
    '大理': ['At the water’s edge'],
    '贵州千户苗寨': ['Rooftops in the valley'],
    '深圳': ['Across the bay'],
    '香港': ['Harbour lights', 'On the rocks'],
    '海南': ['Waves at sunset', 'Walking to the lighthouse']
  };
  const normalize = text => text.trim().toLowerCase().replaceAll('’', "'");
  const names = new Map();
  for (const place of places) {
    names.set(normalize(place.name), place);
    names.set(place.key, place);
  }
  for (const [alias, key] of [['宿松', '安徽宿松'], ['千户苗寨', '贵州千户苗寨'], ['西江千户苗寨', '贵州千户苗寨'], ['西江', '贵州千户苗寨']]) {
    names.set(alias, names.get(key));
  }

  function describe(file) {
    const base = file.replace(/\.[^.]+$/, '');
    const [label, ...words] = base.split('--');
    const [, prefix, suffix] = label.trim().match(/^(.*?)(?:[ _-]*\(?(\d+)\)?)?$/);
    const number = Number(suffix) || 1;
    const place = names.get(normalize(prefix));
    const city = place?.name || (words.length ? label.trim() : '');
    const caption = words.join('--').trim() || captions[place?.key]?.[number - 1] || '';
    const picture = ({ '北京1': 'frisbee', '丽江1': 'street', '丽江3': 'mountains', '首尔2': 'poster' })[place?.key + number] || '';
    const name = encodeURIComponent(file);
    const large = window.SIWEI_LARGE?.[file];
    const url = large ? './assets/pic/large/' + name + '.webp?v=' + large : './assets/pic/' + name;
    const version = window.SIWEI_PREVIEWS?.[file];
    const preview = version ? './assets/pic/previews/' + name + '.webp?v=' + version : url;
    return { city, caption, picture, number, url, preview };
  }
  function onSwipe(element, step) {
    let start;
    element.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    element.addEventListener('touchcancel', () => { start = null; });
    element.addEventListener('touchend', event => {
      if (!start || event.touches.length) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) <= Math.max(36, Math.abs(dy) * 1.6)) return;
      if (event.cancelable) event.preventDefault();
      step(dx < 0 ? 1 : -1);
    });
  }
  window.tripAlbum = { places, describe, onSwipe };
})();
