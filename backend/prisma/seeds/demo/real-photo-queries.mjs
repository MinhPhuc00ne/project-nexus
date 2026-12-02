/**
 * Curated English search queries for Wikimedia Commons and Openverse real-photo sourcing.
 * Every seeded category, product, auction session, lot, banner, avatar, review, and complaint
 * maps to prioritized real-world photography queries (specific subject first, clean fallback second).
 */

export const CATEGORY_QUERIES = {
  'category:default': ['luxury wristwatch macro photography', 'analog watch'],
  'category:cong-nghe-va-dien-tu': ['modern laptop smartphone desk setup', 'consumer electronics'],
  'category:laptop-may-tinh-xach-tay': ['ultrabook laptop on desk', 'modern laptop computer'],
  'category:dien-thoai-thong-minh': ['modern smartphone studio photo', 'smartphone'],
  'category:dong-ho-va-trang-suc': ['luxury mechanical watch jewelry', 'swiss wristwatch'],
  'category:dong-ho-co-cao-cap': ['mechanical wristwatch dial macro', 'luxury wristwatch'],
  'category:nhan-da-quy-va-kim-cuong': ['diamond engagement ring', 'gemstone ring jewelry'],
  'category:may-anh-va-am-thanh': ['mirrorless camera and headphones', 'camera lens'],
  'category:may-anh-ky-thuat-so': ['mirrorless digital camera lens', 'rangefinder camera'],
  'category:tai-nghe-va-am-thanh': ['audiophile over ear headphones', 'studio headphones'],
  'category:phu-kien-va-ban-phim-co': ['custom mechanical keyboard desk', 'mechanical keyboard'],
  'category:ban-phim-co-tuy-chinh': [
    'custom aluminum mechanical keyboard',
    'mechanical keyboard keycaps',
  ],
  'category:phu-kien-ban-lam-viec': ['minimalist wooden desk setup', 'ergonomic mouse workspace'],
  'category:thoi-trang-va-giay-dep': ['leather sneakers and handbag', 'fashion accessories'],
  'category:giay-the-thao-suu-tam': ['sneaker shoes studio photography', 'running sneakers'],
  'category:tui-xach-va-phu-kien-da': ['leather tote handbag craftsmanship', 'leather briefcase'],
  'category:noi-that-va-gom-su': ['handcrafted ceramic vase interior', 'ceramic pottery vase'],
  'category:gom-su-nghe-thuat': ['asian porcelain blue white vase', 'ceramic vase pottery'],
  'category:den-va-do-trang-tri': [
    'tiffany stained glass table lamp',
    'modern floor lamp interior',
  ],
  'category:nghe-thuat-va-suu-tam': ['oil painting gallery canvas', 'bronze sculpture art'],
  'category:tranh-son-mai-va-hoi-hoa': ['landscape oil painting canvas', 'asian lacquer painting'],
  'category:tuong-va-mo-hinh-suu-tam': ['bronze sculpture art museum', 'wooden carved statue'],
  'category:xe-co-va-co-vat': ['classic vintage sports car', 'antique clock collectible'],
  'category:mo-hinh-xe-va-phu-kien': ['diecast scale model sports car', 'classic sports car'],
  'category:co-vat-di-san': ['antique pendulum wall clock', 'vintage wooden cabinet'],
};

export const BANNER_QUERIES = {
  'banner:banner-tech-flash-sale': ['laptop desk workspace', 'laptop smartphone desk'],
  'banner:banner-horology-auction': ['luxury mechanical wristwatch macro', 'swiss watch movement'],
  'banner:banner-ceramic-art': [
    'blue and white porcelain ceramic vase',
    'traditional ceramic pottery',
  ],
  'banner:banner-keyboard-desk': [
    'custom mechanical keyboard minimalist desk',
    'wooden desk monitor setup',
  ],
  'banner:banner-collector-motors': ['classic vintage sports car studio', 'vintage automobile'],
};

export const AUCTION_SESSION_QUERIES = {
  'auction:session-live-horology': ['luxury swiss wristwatch macro', 'mechanical watch dial'],
  'auction:session-live-tech': ['modern laptop flagship smartphone', 'custom mechanical keyboard'],
  'auction:session-live-audio-camera': ['leica rangefinder camera', 'high end headphones audio'],
  'auction:session-upcoming-art': ['landscape oil painting gallery', 'bronze art sculpture'],
  'auction:session-upcoming-estate-auto': [
    'porsche 918 spyder supercar',
    'luxury lakeside villa architecture',
  ],
  'auction:session-ended-diamond': ['diamond ring gemstone jewelry', 'cut diamond macro'],
  'auction:session-ended-heritage': ['asian blue white ceramic vase', 'antique wooden furniture'],
  'auction:session-settled-chronos': ['swiss mechanical wristwatch', 'fountain pen leather desk'],
  'auction:session-settled-gallery': ['fine art oil painting', 'bronze sculpture'],
  'auction:session-settled-collector': ['jaguar e-type classic car', 'audiophile headphones'],
};

export const PRODUCT_QUERIES = {
  'macbook-pro-14-m4-pro': ['Apple MacBook Pro laptop', 'MacBook Pro aluminum laptop'],
  'thinkpad-x1-carbon-gen-12': ['Lenovo ThinkPad X1 Carbon laptop', 'ThinkPad black laptop'],
  'dell-xps-13-oled-studio': ['Dell XPS 13 laptop', 'ultrabook silver laptop'],
  'asus-rog-zephyrus-g14-oled': ['ASUS ROG Zephyrus laptop', 'gaming laptop desk'],
  'surface-laptop-studio-2': ['Microsoft Surface Laptop Studio', 'convertible touchscreen laptop'],
  'iphone-16-pro-max-titan': ['iPhone Pro titanium smartphone', 'modern flagship smartphone'],
  'samsung-galaxy-s25-ultra': [
    'Samsung Galaxy S24 Ultra smartphone',
    'android flagship phone stylus',
  ],
  'google-pixel-9-pro-xl': ['Google Pixel Pro smartphone', 'modern smartphone camera'],
  'sony-xperia-1-vi-cinema': ['Sony Xperia smartphone', 'black smartphone camera'],
  'xiaomi-15-ultra-leica': ['Xiaomi Leica smartphone camera', 'camera smartphone lens'],
  'omega-seamaster-aqua-terra': ['Omega Seamaster Aqua Terra watch', 'Omega Seamaster wristwatch'],
  'grand-seiko-snowflake-spring-drive': ['Grand Seiko Snowflake watch', 'Grand Seiko wristwatch'],
  'longines-master-moonphase': [
    'Longines Master Collection moonphase watch',
    'Longines wristwatch',
  ],
  'seiko-presage-cocktail-urushi': ['Seiko Presage wristwatch', 'Seiko automatic dress watch'],
  'tissot-prx-powermatic-80': ['Tissot PRX watch', 'Tissot automatic wristwatch'],
  'nhan-kim-cuong-solitaire-gia': [
    'solitaire diamond engagement ring platinum',
    'diamond ring macro',
  ],
  'nhan-ruby-hoang-gia-18k': ['ruby gold ring gemstone', 'red ruby ring jewelry'],
  'nhan-sapphire-xanh-hoang-gia': ['blue sapphire diamond ring', 'sapphire gemstone ring'],
  'vien-kim-cuong-roi-gia-15ct': ['brilliant cut loose diamond', 'faceted diamond gemstone'],
  'nhan-emerald-luc-bao-halo': ['emerald diamond halo ring', 'green emerald ring'],
  'fujifilm-x100vi-silver': ['Fujifilm X100VI camera', 'Fujifilm X100 silver camera'],
  'sony-alpha-a7c-ii-kit': ['Sony Alpha A7C camera', 'Sony mirrorless camera lens'],
  'leica-q3-summilux-28': ['Leica Q2 Q3 camera', 'Leica compact camera'],
  'ricoh-gr-iii-x-diary': ['Ricoh GR III camera', 'compact street camera'],
  'sennheiser-hd-660s2-audiophile': [
    'Sennheiser HD 660S headphones',
    'Sennheiser open back headphones',
  ],
  'sony-wh-1000xm5-anc': [
    'Sony WH-1000XM5 headphones',
    'Sony wireless noise cancelling headphones',
  ],
  'focal-bathys-wireless-dac': ['Focal Bathys headphones', 'Focal audiophile headphones'],
  'bang-olufsen-beoplay-h95': ['Bang Olufsen Beoplay headphones', 'luxury leather headphones'],
  'fiio-k9-pro-ess-desktop-dac': ['desktop headphone amplifier DAC', 'audio DAC amplifier'],
  'keychron-q1-pro-custom-alu': ['custom mechanical keyboard', 'mechanical keyboard keycaps'],
  'mode-sonnet-75-brass-weight': [
    'custom 75 percent mechanical keyboard',
    'mechanical keyboard keycaps',
  ],
  'nuphy-air75-v2-low-profile': [
    'low profile wireless mechanical keyboard',
    'compact mechanical keyboard',
  ],
  'hhkb-professional-hybrid-type-s': ['Happy Hacking Keyboard HHKB', 'compact mechanical keyboard'],
  'gmk-botanical-keycap-set': [
    'green white mechanical keyboard keycaps',
    'custom keycaps keyboard',
  ],
  'logitech-mx-master-3s-graphite': ['Logitech MX Master 3 mouse', 'ergonomic wireless mouse'],
  'benq-screenbar-halo-light': ['monitor light bar desk lamp', 'computer monitor workspace'],
  'ke-go-oc-cho-grovemade': ['walnut monitor stand desk shelf', 'wooden desk organizer'],
  'caldigit-ts4-thunderbolt-dock': ['Thunderbolt dock aluminum hub', 'usb-c desktop dock'],
  'nike-air-jordan-1-chicago-lost': [
    'Air Jordan 1 Chicago sneakers',
    'red white leather high top sneakers',
  ],
  'new-balance-990v6-made-in-usa': ['New Balance 990 grey sneakers', 'grey suede running shoes'],
  'asics-gel-kayano-14-cream': ['ASICS Gel Kayano sneakers', 'silver white running sneakers'],
  'adidas-samba-og-pony-hair': ['Adidas Samba sneakers', 'classic suede indoor sneakers'],
  'salomon-xt-6-gore-tex': ['Salomon XT-6 trail shoes', 'trail running sneakers'],
  'tui-da-bally-tote-thu-cong': ['minimalist leather tote bag', 'handmade brown leather bag'],
  'cap-cong-so-da-buttero-y': ['brown leather briefcase bag', 'leather messenger bag'],
  'vi-cam-tay-da-ca-sau-mat-ngoc': ['handmade leather long wallet', 'luxury leather wallet'],
  'ba-lo-da-canvas-du-lich': ['waxed canvas leather backpack', 'vintage travel backpack'],
  'binh-gom-chu-dau-hoa-lam-sen': [
    'Vietnamese blue and white ceramic vase',
    'Chu Dau ceramic vase',
  ],
  'am-tra-su-bat-trang-men-ngoc': ['celadon ceramic teapot tea set', 'jade ceramic teapot'],
  'choe-su-bat-trang-long-van': ['oriental porcelain lidded jar vase', 'painted porcelain jar'],
  'dia-gom-phu-lang-men-da-luon': ['glazed ceramic decorative plate', 'asian stoneware pottery'],
  'binh-hut-loc-gom-bien-hoa': ['glazed green ceramic vase', 'art pottery ceramic vase'],
  'den-ban-dong-thau-tiffany': ['Tiffany stained glass table lamp', 'stained glass lamp brass'],
  'den-san-go-oc-cho-toi-gian': [
    'walnut wood floor lamp linen shade',
    'minimalist wooden floor lamp',
  ],
  'lu-tram-dong-do-tinh-xao': ['bronze incense burner censer', 'antique bronze censer'],
  'khay-tra-go-trac-kham-oc': ['mother of pearl inlaid wooden tray', 'chinese wooden tea tray'],
  'tranh-son-mai-pho-co-ha-noi': ['Hanoi old quarter painting', 'Vietnamese lacquer painting'],
  'tranh-son-mai-thieu-nu-hoa-sen': [
    'lotus pond asian painting',
    'Vietnamese traditional painting',
  ],
  'tranh-lua-ben-song-huong': ['Huong river Hue landscape painting', 'asian silk painting river'],
  'tranh-son-dau-cao-nguyen-da': ['mountain sunrise oil painting canvas', 'landscape oil painting'],
  'tuong-dong-thieu-nu-ao-dai': ['bronze female sculpture statue', 'bronze figurative sculpture'],
  'tuong-go-huong-dat-ma': ['carved wooden statue sculpture', 'chinese wood carving statue'],
  'tuong-su-meissen-thien-nga': ['Meissen porcelain swan figurine', 'porcelain swan sculpture'],
  'bo-co-vua-go-mun-thien-tu': ['wooden Staunton chess set board', 'handcrafted wooden chess set'],
  'mo-hinh-porsche-911-gt3-rs': ['Porsche 911 GT3 RS', 'Porsche 911 GT3 scale model'],
  'mo-hinh-ferrari-250-gto-1962': ['Ferrari 250 GTO 1962', 'red Ferrari 250 GTO'],
  'mo-hinh-mercedes-300sl-gullwing': ['Mercedes-Benz 300SL Gullwing', 'silver Mercedes 300SL'],
  'mo-hinh-ducati-panigale-v4-s': ['Ducati Panigale V4 motorcycle', 'red Ducati superbike'],
  'tu-che-go-gu-cham-tu-quy': [
    'antique Vietnamese carved wooden cabinet',
    'mother of pearl antique cabinet',
  ],
  'bo-tien-giay-dong-duong-1932': [
    'French Indochina banknote piastre',
    'vintage Indochina currency',
  ],
  'bo-tem-thu-viet-nam-1968': [
    'vintage Vietnam postage stamps',
    'historical postage stamp collection',
  ],
  'dong-ho-treo-tuong-odo-36': ['pendulum wall clock', 'antique wall clock'],
};

export const LOT_QUERIES = {
  'lot-patek-calatrava': ['Patek Philippe Calatrava watch', 'gold dress wristwatch'],
  'lot-solitaire-diamond-2ct': ['solitaire diamond ring platinum', 'diamond engagement ring'],
  'lot-royal-sapphire-ring': ['Kashmir sapphire diamond ring', 'blue sapphire ring'],
  'lot-macbook-studio-max': ['MacBook Pro 16 silver space black', 'MacBook Pro laptop'],
  'lot-flagship-titan-phone': ['iPhone Pro Max titanium', 'flagship smartphone'],
  'lot-custom-kohaku-keyboard': [
    'custom red aluminum mechanical keyboard',
    'custom mechanical keyboard',
  ],
  'lot-focal-utopia-headphone': ['Focal Utopia headphones', 'audiophile reference headphones'],
  'lot-leica-m11-monochrom': ['Leica M11 black rangefinder camera', 'Leica M rangefinder camera'],
  'lot-lacquer-halong-dawn': ['Ha Long Bay sunrise landscape', 'asian lacquer art painting'],
  'lot-bronze-lac-bird': ['Dong Son bronze drum bird motif', 'ancient bronze sculpture'],
  'lot-porsche-918-spyder-model': ['Porsche 918 Spyder', 'Porsche 918 Spyder Weissach'],
  'lot-villa-heritage-maquette': ['luxury lakeside modern villa', 'architectural villa model'],
  'lot-gia-flawless-diamond-2ct': ['round brilliant cut diamond', 'loose faceted diamond'],
  'lot-diamond-halo-ring-18k': ['rose gold halo diamond ring', 'diamond halo ring'],
  'lot-chudau-dragon-vase': [
    'Ming blue and white dragon porcelain vase',
    'asian dragon ceramic vase',
  ],
  'lot-gu-cabinet-dragon': [
    'Vietnamese gilded wooden plaque temple',
    'antique gilded wood carving',
  ],
  'lot-rolex-datejust-fluted': ['Rolex Datejust fluted bezel blue dial', 'Rolex Datejust watch'],
  'lot-montblanc-meisterstuck-149': [
    'Montblanc Meisterstuck 149 fountain pen',
    'gold nib fountain pen',
  ],
  'lot-lacquer-lotus-pond': ['pink lotus pond painting', 'asian lacquer art'],
  'lot-sculpture-phoenix-bronze': ['bronze phoenix sculpture statue', 'bronze bird sculpture'],
  'lot-classic-jaguar-etype': ['Jaguar E-Type Roadster 1961', 'classic Jaguar E-Type convertible'],
  'lot-planar-headphone-lcd5': ['audiophile headphones', 'studio over ear headphones'],
};

export const USER_AVATAR_QUERIES = {
  'user-avatar:admin-nexus': ['business executive portrait headshot', 'professional portrait'],
  'user-avatar:staff-quyetfen': ['young asian man smiling portrait', 'male headshot portrait'],
  'user-avatar:staff-kimcuong': [
    'young asian woman professional portrait',
    'female headshot portrait',
  ],
  'user-avatar:seller-jos': ['artisan craftsman studio portrait', 'man portrait glasses'],
  'user-avatar:seller-huy': ['watchmaker craftsman portrait', 'asian man portrait'],
  'user-avatar:seller-namphong': ['art gallery curator portrait', 'woman artist portrait'],
  'user-avatar:seller-techstudio': ['tech founder man portrait', 'young man casual portrait'],
  'user-avatar:seller-lumina': ['audio engineer studio portrait', 'creative portrait'],
  'user-avatar:seller-atelier': ['fashion designer studio portrait', 'woman studio portrait'],
  'user-avatar:buyer-lien': ['asian woman smiling portrait', 'woman natural light portrait'],
  'user-avatar:buyer-cuong': ['young man outdoor portrait', 'smiling man portrait'],
  'user-avatar:buyer-phat': ['man business casual portrait', 'asian man headshot'],
  'user-avatar:buyer-duyen': ['young woman cafe portrait', 'asian woman headshot'],
  'user-avatar:buyer-khanh': ['young man smiling headshot', 'male portrait'],
  'user-avatar:buyer-ha': ['woman smiling headshot', 'female portrait'],
};

export const SHOP_AVATAR_QUERIES = {
  'shop-avatar:shop-di-san-ha-thanh': [
    'antique ceramic workshop interior',
    'traditional art gallery',
  ],
  'shop-avatar:shop-chronos-saigon': ['luxury watchmaker workshop', 'mechanical watch gears'],
  'shop-avatar:shop-nam-phong-gallery': ['modern art gallery interior', 'framed paintings gallery'],
  'shop-avatar:shop-ky-nguyen-tech': ['minimalist laptop workspace desk', 'modern tech studio'],
  'shop-avatar:shop-lumina-audio-gear': [
    'headphones studio',
    'camera lens studio',
    'turntable audio',
  ],
  'shop-avatar:shop-atelier-mode-motor': [
    'leather craft workshop studio',
    'classic sports car showroom',
  ],
};

export const REVIEW_QUERIES = {
  'review:review-unbox-watch': ['wristwatch leather box', 'luxury watch in box'],
  'review:review-unbox-laptop': ['laptop wooden desk setup', 'macbook desk coffee'],
  'review:review-unbox-phone': ['smartphone box unboxing', 'new smartphone on table'],
  'review:review-unbox-audio': ['studio headphones on wooden desk', 'audiophile headphones cable'],
  'review:review-unbox-camera': ['mirrorless camera lens kit table', 'camera gear flatlay'],
  'review:review-unbox-keyboard': [
    'custom mechanical keyboard desk mat',
    'mechanical keyboard close up',
  ],
  'review:review-unbox-sneaker': ['sneakers on shoebox', 'new sneakers studio'],
  'review:review-unbox-bag': ['leather handbag dust bag', 'leather tote bag table'],
  'review:review-unbox-ceramic': ['ceramic vase wooden table interior', 'porcelain vase shelf'],
  'review:review-unbox-painting': [
    'framed painting living room wall',
    'art painting interior wall',
  ],
  'review:review-unbox-vehicle': ['diecast model car display shelf', 'scale model sports car'],
  'review:review-unbox-jewelry': ['diamond ring velvet ring box', 'engagement ring box'],
};

export const COMPLAINT_QUERIES = {
  'complaint:complaint-surface-hairline': [
    'watch case scratch close up macro',
    'metal surface scratch macro',
  ],
  'complaint:complaint-corner-packaging': [
    'ceramic pottery base chip crack',
    'porcelain vase base close up',
  ],
  'complaint:complaint-frame-edge': [
    'wooden picture frame corner detail',
    'vintage wood frame corner',
  ],
};
