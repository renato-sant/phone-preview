const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
module.exports = [
  { id: 'iphone-se', name: 'iPhone SE', w: 375, h: 667, dpr: 2, ua: IOS, radius: 22, cut: 'none', sb: 20 },
  { id: 'iphone-15', name: 'iPhone 15/16', w: 393, h: 852, dpr: 3, ua: IOS, radius: 55, cut: 'island', sb: 54 },
  { id: 'iphone-15-pro-max', name: 'iPhone 15 Pro Max', w: 430, h: 932, dpr: 3, ua: IOS, radius: 55, cut: 'island', sb: 54 },
  { id: 'pixel-8', name: 'Pixel 8', w: 412, h: 915, dpr: 2.6, ua: AND, radius: 40, cut: 'punch', sb: 32 },
  { id: 'galaxy-s23', name: 'Galaxy S23', w: 360, h: 780, dpr: 3, ua: AND, radius: 36, cut: 'punch', sb: 32 },
  { id: 'galaxy-fold', name: 'Galaxy Fold (fechado)', w: 280, h: 653, dpr: 3, ua: AND, radius: 30, cut: 'punch', sb: 30 },
  { id: 'ipad-mini', name: 'iPad mini', w: 744, h: 1133, dpr: 2, ua: IPAD, radius: 26, cut: 'none', sb: 24 },
  { id: 'custom', name: 'Custom', w: 400, h: 800, dpr: 2, ua: AND, radius: 36, cut: 'punch', sb: 32 },
];
