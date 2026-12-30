// All the interface text in both languages.
// The digits are always 1 2 3 4 5, and the map itself is never flipped.
const translations = {
    en: {
        pageTitle: 'YIC Room Finder',
        aboutTitle: 'About Us - YIC Room Finder',
        langBtn: 'العربية',
        aboutLink: 'About Us',
        backLink: 'Back',
        subtitle: 'Find your classroom in no time!',
        searchPlaceholder: 'B1-027 or 27',
        searchLabel: 'Room code or number',
        searchBtn: 'Search',
        clearBtn: 'Clear search',
        suggestions: 'Matching rooms',
        loading: 'Loading the rooms...',
        loadError: 'The room list could not be loaded. Check your connection and try again.',
        retryBtn: 'Try again',
        emptySearch: 'Type a room code first, for example B1-027.',
        notFound: 'No room matches "{query}". Check the code, for example B1-027.',
        multipleRooms: 'This number is on both floors. Which room do you want?',
        building: 'Building',
        floor: 'Floor',
        directions: 'Directions',
        copyLinkBtn: 'Copy link',
        copied: 'Link copied',
        copyFailed: 'Copy this link: {link}',
        mapLabel: 'Building map. Drag to move, pinch to zoom, or use the arrow, plus and minus keys.',
        mapHint: 'Drag to move, pinch to zoom, tap a room to select it.',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        recenter: 'Center the map',
        rotateBtn: 'Rotate the map',
        floor0: 'Ground floor',
        floor1: 'First floor',
        nextStepBtn: 'At the stairs? Show first floor',
        start: 'Start',
        stairs: 'Stairs',
        labsLable: 'Labs Building',
        classesLable: 'Classes Building',
        centerLable: 'Central Area',
        left: 'left',
        right: 'right',
        goLabs: 'From the Central Area, go to the Labs Building, on the right.',
        goClasses: 'From the Central Area, go to the Classes Building, on the left.',
        takeStairs: 'Take the stairs on your {side} up to the first floor.',
        groundCorridor: 'Walk straight past the stairs, turn {turn}, then turn {opposite} into the corridor.',
        groundSingle: 'Walk straight past the stairs, then turn {turn}.',
        groundHall: 'Before you reach the stairs, turn {turn}.',
        firstCorridor: 'Leave the stairs and turn {exit}. Turn {turn}, then turn {opposite} into the corridor.',
        firstSingle: 'Leave the stairs and turn {exit}, then turn {turn}.',
        firstHall: 'Leave the stairs and turn {exit}. Go around the opening to the {turn} side of the hall.',
        roomCount: '{code} is the {count} room on your {side}.',
        roomSide: '{code} is on your {side}.',
        roomAhead: '{code} is straight ahead.',
        roomAheadSide: '{code} is straight ahead, the door on the {side}.',
        nextStepDownBtn: 'At the stairs? Show ground floor',
        you: 'You',
        fromPlace: 'From: {place}',
        myPoint: 'My location',
        locationBtn: 'Set my location',
        changeLocation: 'Change',
        cancelPicking: 'Cancel',
        clearLocation: 'Remove my location',
        pickHint: 'Choose your floor, then tap where you are. You can also search for the nearest room.',
        theStairs: 'the stairs',
        theCenter: 'the Central Area',
        corridorEnd: 'the end of the hallway',
        alreadyHere: 'You are already at {code}.',
        fromPoint: 'From your location, walk towards {place}.',
        leaveRoom: 'Leave {code} and turn {side}.',
        leaveRoomTowards: 'Leave {code}, turn {side} and walk towards {place}.',
        leaveStraight: 'Leave {code} and walk straight ahead.',
        walkTowards: 'Walk straight towards {place}.',
        turn: 'Turn {side}.',
        turnTowards: 'Turn {side} and walk towards {place}.',
        crossCenter: 'Go through the Central Area to the {building}.',
        goAround: 'Go around the opening towards {place}.',
        takeStairsDown: 'Take the stairs on your {side} down to the ground floor.',
        takeStairsHere: 'Take the stairs to the {floor}.',
        leaveStairs: 'Leave the stairs.',
        leaveStairsTurn: 'Leave the stairs and turn {side}.',
        leaveStairsTurnTowards: 'Leave the stairs, turn {side} and walk towards {place}.',
        roomHere: '{code} is right next to you.',
        aboutHeading: 'About Us',
        aboutHi: 'Hi!',
        aboutMe: "My name is Rahaf, I'm a CE student at YIC.",
        aboutSite: 'This website is a personal side project of mine to help you find your classrooms and labs inside the classes and labs buildings. I have been working on it for a few weeks now and I hope it serves its purpose well.',
        aboutReview: 'If this website was helpful to you, I would appreciate it if you review it and give your suggestions and criticisms through this form:',
        formLink: 'Review YIC Room Finder',
        aboutReport: 'If you faced any difficulties or errors while using it, you can report them through the form as well!'
    },
    ar: {
        pageTitle: 'دليل قاعات YIC',
        aboutTitle: 'عن الموقع - دليل قاعات YIC',
        langBtn: 'English',
        aboutLink: 'عن الموقع',
        backLink: 'رجوع',
        subtitle: 'الوصول إلى قاعتك أسرع وأسهل!',
        searchPlaceholder: 'B1-027 أو 27',
        searchLabel: 'رمز القاعة أو رقمها',
        searchBtn: 'بحث',
        clearBtn: 'مسح البحث',
        suggestions: 'القاعات المطابقة',
        loading: 'جارٍ تحميل القاعات...',
        loadError: 'تعذر تحميل قائمة القاعات. يرجى التحقق من الاتصال ثم إعادة المحاولة.',
        retryBtn: 'إعادة المحاولة',
        emptySearch: 'يرجى كتابة رمز القاعة أولاً، مثل B1-027.',
        notFound: 'لا توجد قاعة تطابق "{query}". يرجى التحقق من الرمز، مثل B1-027.',
        multipleRooms: 'هذا الرقم موجود في الطابقين. ما القاعة المطلوبة؟',
        building: 'المبنى',
        floor: 'الطابق',
        directions: 'خطوات الوصول',
        copyLinkBtn: 'نسخ الرابط',
        copied: 'تم نسخ الرابط',
        copyFailed: 'رابط القاعة: {link}',
        mapLabel: 'خريطة المبنى. السحب للتحريك، والقرص بإصبعين للتكبير، أو استخدام الأسهم ومفتاحي + و -.',
        mapHint: 'السحب للتحريك، إصبعان للتكبير، والضغط على القاعة لاختيارها.',
        zoomIn: 'تكبير',
        zoomOut: 'تصغير',
        recenter: 'توسيط الخريطة',
        rotateBtn: 'تدوير الخريطة',
        floor0: 'الطابق الأرضي',
        floor1: 'الطابق الأول',
        nextStepBtn: 'عند الدرج؟ عرض الطابق الأول',
        start: 'البداية',
        stairs: 'الدرج',
        labsLable: 'مبنى المعامل',
        classesLable: 'مبنى القاعات',
        centerLable: 'المنطقة المركزية',
        left: 'اليسار',
        right: 'اليمين',
        goLabs: 'التوجه من المنطقة المركزية إلى مبنى المعامل، جهة اليمين.',
        goClasses: 'التوجه من المنطقة المركزية إلى مبنى القاعات، جهة اليسار.',
        takeStairs: 'صعود الدرج على {side} إلى الطابق الأول.',
        groundCorridor: 'السير للأمام بعد الدرج، ثم الانعطاف إلى {turn}، ثم إلى {opposite} لدخول الممر.',
        groundSingle: 'السير للأمام بعد الدرج، ثم الانعطاف إلى {turn}.',
        groundHall: 'قبل الوصول إلى الدرج، الانعطاف إلى {turn}.',
        firstCorridor: 'عند الخروج من الدرج، الانعطاف إلى {exit}، ثم إلى {turn}، ثم إلى {opposite} لدخول الممر.',
        firstSingle: 'عند الخروج من الدرج، الانعطاف إلى {exit}، ثم إلى {turn}.',
        firstHall: 'عند الخروج من الدرج، الانعطاف إلى {exit}، ثم الالتفاف حول الفتحة إلى جهة {turn} من الصالة.',
        roomCount: '{code} هي القاعة {count} على {side}.',
        roomSide: '{code} على {side}.',
        roomAhead: '{code} في الأمام مباشرة.',
        roomAheadSide: '{code} في الأمام مباشرة، الباب الذي على {side}.',
        nextStepDownBtn: 'عند الدرج؟ عرض الطابق الأرضي',
        you: 'موقعك',
        fromPlace: 'من: {place}',
        myPoint: 'موقعي',
        locationBtn: 'تحديد موقعي',
        changeLocation: 'تغيير',
        cancelPicking: 'إلغاء',
        clearLocation: 'إزالة موقعي',
        pickHint: 'اختيار الطابق أولاً، ثم الضغط على موقعك في الخريطة. يمكن أيضًا البحث عن أقرب قاعة.',
        theStairs: 'الدرج',
        theCenter: 'المنطقة المركزية',
        corridorEnd: 'نهاية الممر',
        alreadyHere: 'أنت الآن عند {code}.',
        fromPoint: 'السير من موقعك باتجاه {place}.',
        leaveRoom: 'الخروج من {code} والانعطاف إلى {side}.',
        leaveRoomTowards: 'الخروج من {code} والانعطاف إلى {side}، ثم السير باتجاه {place}.',
        leaveStraight: 'الخروج من {code} والسير للأمام مباشرة.',
        walkTowards: 'السير للأمام باتجاه {place}.',
        turn: 'الانعطاف إلى {side}.',
        turnTowards: 'الانعطاف إلى {side} والسير باتجاه {place}.',
        crossCenter: 'عبور المنطقة المركزية إلى {building}.',
        goAround: 'الالتفاف حول الفتحة باتجاه {place}.',
        takeStairsDown: 'نزول الدرج على {side} إلى الطابق الأرضي.',
        takeStairsHere: 'استخدام الدرج للوصول إلى {floor}.',
        leaveStairs: 'الخروج من الدرج.',
        leaveStairsTurn: 'الخروج من الدرج والانعطاف إلى {side}.',
        leaveStairsTurnTowards: 'الخروج من الدرج والانعطاف إلى {side}، ثم السير باتجاه {place}.',
        roomHere: '{code} بجانبك مباشرة.',
        aboutHeading: 'عن الموقع',
        aboutHi: 'مرحبًا!',
        aboutMe: 'اسمي رهف، أدرس هندسة الحاسب في YIC.',
        aboutSite: 'هذا الموقع مشروع شخصي لمساعدتكم في العثور على القاعات والمعامل داخل مبنى القاعات ومبنى المعامل. أعمل عليه منذ بضعة أسابيع، وأتمنى أن يكون مفيدًا لكم.',
        aboutReview: 'إذا كان الموقع مفيدًا لكم، يسعدني تقييمه ومشاركة اقتراحاتكم وملاحظاتكم من خلال هذا النموذج:',
        formLink: 'تقييم الموقع',
        aboutReport: 'ويمكنكم أيضًا الإبلاغ عن أي صعوبات أو أخطاء من خلال النموذج نفسه!'
    }
};

// Arabic names for the values stored in classrooms-data.json
const dataTranslations = {
    'Labs Building': 'مبنى المعامل',
    'Classes Building': 'مبنى القاعات',
    'ground floor': 'الطابق الأرضي',
    'first floor': 'الطابق الأول',
    'Classroom': 'قاعة دراسية',
    'Computer lab': 'معمل حاسب',
    'Laboratory': 'مختبر',
    'Administration': 'إدارة',
    'Lecture hall': 'قاعة محاضرات'
};

let currentLang = 'en';
try {
    if (localStorage.getItem('lang') === 'ar') currentLang = 'ar';
} catch (error) { /* storage can be blocked, English is used then */ }

// Get a text by its key and fill the {values} in it
function translate(key, values = {}) {
    return translations[currentLang][key].replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

function translateData(value) {
    return currentLang === 'ar' ? dataTranslations[value] || value : value;
}

// 1st, 2nd... in English, and only the number in Arabic
function formatCount(count) {
    if (currentLang === 'ar') return `رقم ${count}`;
    return count + (['th', 'st', 'nd', 'rd'][count] || 'th');
}

// Write a text and keep the room codes readable (B1-027) inside Arabic sentences
function setText(element, text) {
    element.replaceChildren(...text.split(/(B[01]-\d{3})/).map((part, index) => {
        if (index % 2 === 0) return part;
        const code = document.createElement('bdi');
        code.dir = 'ltr';
        code.textContent = part;
        return code;
    }));
}

function applyLanguage() {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.title = translate(document.body.dataset.title);

    document.querySelectorAll('[data-text]').forEach(element => {
        setText(element, translate(element.dataset.text));
    });
    document.querySelectorAll('[data-label]').forEach(element => {
        element.setAttribute('aria-label', translate(element.dataset.label));
    });
    document.querySelectorAll('[data-placeholder]').forEach(element => {
        element.placeholder = translate(element.dataset.placeholder);
    });

    const langBtn = document.getElementById('langBtn');
    langBtn.textContent = translate('langBtn');
    langBtn.lang = currentLang === 'ar' ? 'en' : 'ar';
}

document.getElementById('langBtn').addEventListener('click', () => {
    currentLang = currentLang === 'ar' ? 'en' : 'ar';
    try {
        localStorage.setItem('lang', currentLang);
    } catch (error) { /* the choice is just not remembered */ }
    applyLanguage();
    document.dispatchEvent(new Event('langChanged'));
});

applyLanguage();
