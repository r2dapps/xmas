export interface AdventBibleDay {
  day: number; // 1..25 (December 1..25)
  id: string;
  stageTitleEn: string;
  stageTitleTe: string;
  referenceEn: string;
  textEn: string;
  referenceTe: string;
  textTe: string;
  reflectionEn: string;
  reflectionTe: string;
}

export const ADVENT_BIBLE_DAYS: AdventBibleDay[] = [
  {
    day: 1,
    id: 'dec-01',
    stageTitleEn: 'Day 1 · A Great Light Rises',
    stageTitleTe: 'డిసెంబర్ 1 · గొప్ప వెలుగు ఉదయించెను',
    referenceEn: 'Isaiah 9:2',
    textEn:
      'The people that walked in darkness have seen a great light: they that dwell in the land of the shadow of death, upon them hath the light shined.',
    referenceTe: 'యెషయా 9:2',
    textTe:
      'చీకటిలో నడుచుచున్న జనులు గొప్ప వెలుగును చూచుచున్నారు; మరణచ్ఛాయగల దేశనివాసుల మీద వెలుగు ప్రకాశించును.',
    reflectionEn: 'Light begins our December journey—no distance is too dark for His light.',
    reflectionTe: 'డిసెంబర్ ప్రయాణం వెలుగుతో మొదలవుతుంది—ఏ దూరమైనా ఆయన వెలుగులో కరిగిపోతుంది.',
  },
  {
    day: 2,
    id: 'dec-02',
    stageTitleEn: 'Day 2 · A Star Out of Jacob',
    stageTitleTe: 'డిసెంబర్ 2 · యాకోబులో నుండి నక్షత్రము',
    referenceEn: 'Numbers 24:17',
    textEn:
      'There shall come a Star out of Jacob, and a Sceptre shall rise out of Israel.',
    referenceTe: 'సంఖ్యాకాండము 24:17',
    textTe:
      'యాకోబులో నుండి నక్షత్రము ఉదయించును, ఇశ్రాయేలులో నుండి రాజదండము లేచును.',
    reflectionEn: 'Long before Bethlehem, God promised a guiding Star in the night sky.',
    reflectionTe: 'బెత్లెహేముకు ముందే దేవుడు ఆకాశంలో నడిపించే నక్షత్రమును వాగ్దానం చేసెను.',
  },
  {
    day: 3,
    id: 'dec-03',
    stageTitleEn: 'Day 3 · Bethlehem Foretold',
    stageTitleTe: 'డిసెంబర్ 3 · బెత్లెహేము ప్రవచనం',
    referenceEn: 'Micah 5:2',
    textEn:
      'But thou, Bethlehem Ephratah, though thou be little among the thousands of Judah, yet out of thee shall he come forth unto me that is to be ruler in Israel.',
    referenceTe: 'మీకా 5:2',
    textTe:
      'బెత్లెహేము ఎఫ్రాతా, యూదావారి కుటుంబములలో నీవు స్వల్పగ్రామమైనను నా కొరకు ఇశ్రాయేలును ఏలువాడు నీలో నుండి వచ్చును.',
    reflectionEn: 'Even quiet, small places become sacred when Jesus enters.',
    reflectionTe: 'యేసు అడుగుపెట్టిన చిన్న స్థలమైనా పవిత్రమవుతుంది.',
  },
  {
    day: 4,
    id: 'dec-04',
    stageTitleEn: 'Day 4 · Immanuel, God With Us',
    stageTitleTe: 'డిసెంబర్ 4 · ఇమ్మానుయేలు — దేవుడు మనకు తోడు',
    referenceEn: 'Isaiah 7:14',
    textEn:
      'Behold, a virgin shall conceive, and bear a son, and shall call his name Immanuel.',
    referenceTe: 'యెషయా 7:14',
    textTe:
      'ఇదిగో కన్యక గర్భవతియై కుమారుని కని ఆయనకు ఇమ్మానుయేలను పేరు పెట్టును.',
    reflectionEn: 'Though miles separate loved ones, Immanuel stands with both hearts.',
    reflectionTe: 'ప్రియమైన వారు దూరంగా ఉన్నా ఇమ్మానుయేలు ఇరువురి హృదయాలలో తోడై ఉంటాడు.',
  },
  {
    day: 5,
    id: 'dec-05',
    stageTitleEn: 'Day 5 · Prince of Peace',
    stageTitleTe: 'డిసెంబర్ 5 · సమాధానకర్తయగు అధిపతి',
    referenceEn: 'Isaiah 9:6',
    textEn:
      'For unto us a child is born, unto us a son is given: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.',
    referenceTe: 'యెషయా 9:6',
    textTe:
      'ఏలయనగా మనకు శిశువు పుట్టెను, మనకు కుమారుడు అనుగ్రహింపబడెను; ఆశ్చర్యకరుడు, ఆలోచనకర్త, బలవంతుడైన దేవుడు, సమాధానకర్తయగు అధిపతి అని ఆయనకు పేరు పెట్టబడును.',
    reflectionEn: 'Peace is not the absence of distance—it is the presence of Christ.',
    reflectionTe: 'దూరం లేకపోవడం కాదు, క్రీస్తు సన్నిధి ఉండడమే నిజమైన సమాధానం.',
  },
  {
    day: 6,
    id: 'dec-06',
    stageTitleEn: 'Day 6 · Healing Light',
    stageTitleTe: 'డిసెంబర్ 6 · స్వస్థతనిచ్చు సూర్యుడు',
    referenceEn: 'Malachi 4:2',
    textEn:
      'But unto you that fear my name shall the Sun of righteousness arise with healing in his wings.',
    referenceTe: 'మలాకీ 4:2',
    textTe:
      'నా నామమందు భయభక్తులుగల మీకు నీతిసూర్యుడు ఉదయించును; ఆయన రెక్కలలో ఆరోగ్యము ఉండును.',
    reflectionEn: 'Today look up—let the warm glow of hope heal every lonely hour.',
    reflectionTe: 'ఈరోజు పైకి చూడండి—నిరీక్షణ వెలుగు ప్రతి ఒంటరితనాన్ని స్వస్థపరచును.',
  },
  {
    day: 7,
    id: 'dec-07',
    stageTitleEn: 'Day 7 · Arise and Shine',
    stageTitleTe: 'డిసెంబర్ 7 · లెమ్ము తేజరిల్లుము',
    referenceEn: 'Isaiah 60:1–3',
    textEn:
      'Arise, shine; for thy light is come, and the glory of the Lord is risen upon thee. And the Gentiles shall come to thy light.',
    referenceTe: 'యెషయా 60:1–3',
    textTe:
      'లెమ్ము, తేజరిల్లుము, నీకు వెలుగు వచ్చియున్నది; యెహోవా మహిమ నీమీద ఉదయించెను. జనములు నీ వెలుగునకు వచ్చెదరు.',
    reflectionEn: 'Nations and families gather under the same Star.',
    reflectionTe: 'అన్ని దేశాలవారూ కుటుంబాలూ ఒకే నక్షత్ర వెలుగు కింద కలుస్తారు.',
  },
  {
    day: 8,
    id: 'dec-08',
    stageTitleEn: 'Day 8 · Angel Gabriel to Mary',
    stageTitleTe: 'డిసెంబర్ 8 · మరియకు దూత సందేశం',
    referenceEn: 'Luke 1:30–31',
    textEn:
      'And the angel said unto her, Fear not, Mary: for thou hast found favour with God. And, behold, thou shalt call his name Jesus.',
    referenceTe: 'లూకా 1:30–31',
    textTe:
      'దూత–మరియా, భయపడకుము; దేవునివలన నీవు కృప పొందితివి. ఆయనకు యేసు అని పేరు పెట్టుదువు అని ఆమెతో చెప్పెను.',
    reflectionEn: 'Fear not—God is weaving something joyful even in quiet waiting.',
    reflectionTe: 'భయపడకు—నిశ్శబ్దపు ఎదురుచూపులోనూ దేవుడు ఆనందాన్ని సిద్ధపరుస్తున్నాడు.',
  },
  {
    day: 9,
    id: 'dec-09',
    stageTitleEn: 'Day 9 · Mary’s Song of Joy',
    stageTitleTe: 'డిసెంబర్ 9 · మరియ స్తుతి గీతం',
    referenceEn: 'Luke 1:46–47',
    textEn:
      'And Mary said, My soul doth magnify the Lord, And my spirit hath rejoiced in God my Saviour.',
    referenceTe: 'లూకా 1:46–47',
    textTe:
      'అప్పుడు మరియ–నా ప్రాణము ప్రభువును ఘనపరచుచున్నది; నా ఆత్మ నా రక్షకుడైన దేవునియందు ఆనందించుచున్నది.',
    reflectionEn: 'Share a note of gratitude today with the one you love.',
    reflectionTe: 'ఈరోజు మీరు ప్రేమించే వారితో కృతజ్ఞతా మాటను పంచుకోండి.',
  },
  {
    day: 10,
    id: 'dec-10',
    stageTitleEn: 'Day 10 · God With Us',
    stageTitleTe: 'డిసెంబర్ 10 · యోసేపు విశ్వాసం',
    referenceEn: 'Matthew 1:23',
    textEn:
      'They shall call his name Emmanuel, which being interpreted is, God with us.',
    referenceTe: 'మత్తయి 1:23',
    textTe:
      'ఆయనకు ఇమ్మానుయేలను పేరు పెట్టుదురు; ఇమ్మానుయేలను పేరునకు భాషాంతరమున దేవుడు మనకు తోడని అర్థము.',
    reflectionEn: 'Two cities, one prayer, one Emmanuel holding both of you.',
    reflectionTe: 'రెండు నగరాలు, ఒకే ప్రార్థన, ఇరువురిని నడిపించే ఒకే ఇమ్మానుయేలు.',
  },
  {
    day: 11,
    id: 'dec-11',
    stageTitleEn: 'Day 11 · Wise Men Spot the Star',
    stageTitleTe: 'డిసెంబర్ 11 · తూర్పున నక్షత్ర దర్శనం',
    referenceEn: 'Matthew 2:1–2',
    textEn:
      'Behold, there came wise men from the east to Jerusalem, Saying, Where is he that is born King of the Jews? for we have seen his star in the east, and are come to worship him.',
    referenceTe: 'మత్తయి 2:1–2',
    textTe:
      'తూర్పుదేశపు జ్ఞానులు యెరూషలేమునకు వచ్చి–మేము తూర్పుదిక్కున ఆయన నక్షత్రమును చూచి ఆయనను పూజింప వచ్చితిమని చెప్పిరి.',
    reflectionEn: 'Following the Star took patience, trust, and long miles together in spirit.',
    reflectionTe: 'నక్షత్రమును వెంబడించుటకు ఓపిక, విశ్వాసము, సుదీర్ఘ ప్రయాణం అవసరమయ్యాయి.',
  },
  {
    day: 12,
    id: 'dec-12',
    stageTitleEn: 'Day 12 · Courage While Waiting',
    stageTitleTe: 'డిసెంబర్ 12 · నిరీక్షణలో ధైర్యం',
    referenceEn: 'Psalm 27:14',
    textEn:
      'Wait on the Lord: be of good courage, and he shall strengthen thine heart: wait, I say, on the Lord.',
    referenceTe: 'కీర్తనలు 27:14',
    textTe:
      'యెహోవా కొరకు కనిపెట్టుకొని యుండుము; ధైర్యము తెచ్చుకొని నీ హృదయమును నిబ్బరముగా నుంచుకొనుము; యెహోవా కొరకు కనిపెట్టుకొని యుండుము.',
    reflectionEn: 'Every mile and day of waiting strengthens true devotion.',
    reflectionTe: 'ఎదురుచూసే ప్రతి రోజూ నిజమైన ప్రేమను మరింత బలపరుస్తుంది.',
  },
  {
    day: 13,
    id: 'dec-13',
    stageTitleEn: 'Day 13 · Overflowing Hope',
    stageTitleTe: 'డిసెంబర్ 13 · నిరీక్షణతో నింపబడుట',
    referenceEn: 'Romans 15:13',
    textEn:
      'Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.',
    referenceTe: 'రోమీయులకు 15:13',
    textTe:
      'విశ్వాసము ద్వారా సమస్త ఆనందముతోను సమాధానముతోను నిరీక్షణగల దేవుడు మిమ్మును నింపును గాక.',
    reflectionEn: 'Christmas is full of hope—hang a golden memory for your future together.',
    reflectionTe: 'క్రిస్మస్ నిరీక్షణతో నిండి ఉన్నది—మీ భవిష్యత్తుకై ఒక బంగారు జ్ఞాపకాన్ని ఉంచండి.',
  },
  {
    day: 14,
    id: 'dec-14',
    stageTitleEn: 'Day 14 · Love Across Any Distance',
    stageTitleTe: 'డిసెంబర్ 14 · శాశ్వతమైన ప్రేమ',
    referenceEn: '1 Corinthians 13:7–8',
    textEn:
      'Love beareth all things, believeth all things, hopeth all things, endureth all things. Love never faileth.',
    referenceTe: '1 కొరింథీయులకు 13:7–8',
    textTe:
      'ప్రేమ అన్నిటిని తాళుకొనును, అన్నిటిని నమ్మును, అన్నిటిని నిరీక్షించును, అన్నిటిని ఓర్చును. ప్రేమ శాశ్వతకాలముండును.',
    reflectionEn: 'Distance tests calendars, never covenant love.',
    reflectionTe: 'దూరం సమయాన్ని పరీక్షిస్తుంది కానీ నిజమైన ప్రేమను ఎన్నడూ తగ్గించదు.',
  },
  {
    day: 15,
    id: 'dec-15',
    stageTitleEn: 'Day 15 · Road to Bethlehem',
    stageTitleTe: 'డిసెంబర్ 15 · బెత్లెహేముకు ప్రయాణం',
    referenceEn: 'Luke 2:4–5',
    textEn:
      'And Joseph also went up from Galilee, out of the city of Nazareth, into Judaea, unto the city of David, which is called Bethlehem, to be taxed with Mary his espoused wife.',
    referenceTe: 'లూకా 2:4–5',
    textTe:
      'యోసేపు కూడా తనకు భార్యగా ప్రధానము చేయబడి గర్భవతిగా ఉన్న మరియతో కూడ గలిలయలోని నజరేతు నుండి దావీదు పట్టణమైన బెత్లెహేమునకు వెళ్లెను.',
    reflectionEn: 'Walking toward the promised night—every step brings reunion closer.',
    reflectionTe: 'వాగ్దాన రాత్రివైపు అడుగులు—ప్రతి అడుగూ కలయికకు దగ్గర చేస్తుంది.',
  },
  {
    day: 16,
    id: 'dec-16',
    stageTitleEn: 'Day 16 · Beneath the Same Sky',
    stageTitleTe: 'డిసెంబర్ 16 · ఒకే ఆకాశం క్రింద',
    referenceEn: 'Psalm 121:1–2',
    textEn:
      'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the Lord, which made heaven and earth.',
    referenceTe: 'కీర్తనలు 121:1–2',
    textTe:
      'కొండలతట్టు నా కన్నులెత్తుచున్నాను; నాకు సహాయము ఎక్కడనుండి వచ్చును? భూమ్యాకాశములను సృజించిన యెహోవావలననే నాకు సహాయము కలుగును.',
    reflectionEn: 'Tonight, both of you look up at the same winter sky and Maker.',
    reflectionTe: 'ఈ రాత్రి ఇరువురూ ఒకే ఆకాశం వైపు, ఒకే సృష్టికర్త వైపు చూడండి.',
  },
  {
    day: 17,
    id: 'dec-17',
    stageTitleEn: 'Day 17 · Light That Never Goes Out',
    stageTitleTe: 'డిసెంబర్ 17 · ఆరని వెలుగు',
    referenceEn: 'John 1:5',
    textEn:
      'And the light shineth in darkness; and the darkness comprehended it not.',
    referenceTe: 'యోహాను 1:5',
    textTe:
      'ఆ వెలుగు చీకటిలో ప్రకాశించుచున్నది గాని చీకటి దానిని గ్రహింపకుండెను.',
    reflectionEn: 'One candle on our shared tree answers a whole winter night.',
    reflectionTe: 'మన చెట్టుపై వెలిగే ఒక్క దీపమే శీతాకాలపు చీకటిని జయిస్తుంది.',
  },
  {
    day: 18,
    id: 'dec-18',
    stageTitleEn: 'Day 18 · True Light of the World',
    stageTitleTe: 'డిసెంబర్ 18 · నిజమైన వెలుగు',
    referenceEn: 'John 1:9',
    textEn:
      'That was the true Light, which lighteth every man that cometh into the world.',
    referenceTe: 'యోహాను 1:9',
    textTe:
      'లోకములోనికి వచ్చుచున్న ప్రతి మనుష్యుని వెలిగించు నిజమైన వెలుగు ఉండెను.',
    reflectionEn: 'Jesus brings warmth to every home, church, and distant heart.',
    reflectionTe: 'ప్రతి ఇంటికి, సంఘానికి, దూరంగా ఉన్న హృదయానికి యేసు వెలుగును తెస్తాడు.',
  },
  {
    day: 19,
    id: 'dec-19',
    stageTitleEn: 'Day 19 · Prepare the Way',
    stageTitleTe: 'డిసెంబర్ 19 · మార్గమును సిద్ధపరచుడి',
    referenceEn: 'Isaiah 40:3–5',
    textEn:
      'Prepare ye the way of the Lord, make straight in the desert a highway for our God. And the glory of the Lord shall be revealed.',
    referenceTe: 'యెషయా 40:3–5',
    textTe:
      'అరణ్యములో యెహోవాకు మార్గము సిద్ధపరచుడి; అప్పుడు యెహోవా మహిమ బయలుపరచబడును.',
    reflectionEn: 'Prepare room in your heart for quiet wonder and kindness.',
    reflectionTe: 'శాంతి, దయతో కూడిన ఆశ్చర్యం కొరకు హృదయంలో చోటు సిద్ధపరచండి.',
  },
  {
    day: 20,
    id: 'dec-20',
    stageTitleEn: 'Day 20 · Fullness of Time',
    stageTitleTe: 'డిసెంబర్ 20 · కాలము సంపూర్ణమైనప్పుడు',
    referenceEn: 'Galatians 4:4–5',
    textEn:
      'But when the fulness of the time was come, God sent forth his Son, made of a woman, made under the law, that we might receive the adoption of sons.',
    referenceTe: 'గలతీయులకు 4:4–5',
    textTe:
      'అయితే కాలము సంపూర్ణమైనప్పుడు దేవుడు తన కుమారుని పంపెను; మనము దత్తపుత్రులమగునట్లు ఆయన మనలను విమోచించెను.',
    reflectionEn: 'God’s timing is never late—every season arrives right on time.',
    reflectionTe: 'దేవుని సమయం ఎప్పుడూ ఆలస్యం కాదు—ప్రతి వసంతం సరైన వేళకు వస్తుంది.',
  },
  {
    day: 21,
    id: 'dec-21',
    stageTitleEn: 'Day 21 · Humble Manger',
    stageTitleTe: 'డిసెంబర్ 21 · పశువుల తొట్టిలో రాజు',
    referenceEn: 'Luke 2:7',
    textEn:
      'And she brought forth her firstborn son, and wrapped him in swaddling clothes, and laid him in a manger; because there was no room for them in the inn.',
    referenceTe: 'లూకా 2:7',
    textTe:
      'తన తొలిచూలు కుమారుని కని, పొత్తిగుడ్డలతో చుట్టి, సత్రములో వారికి స్థలము లేనందున ఆయనను పశువుల తొట్టిలో పరుండబెట్టెను.',
    reflectionEn: 'Even without grand halls, love and humility make Christmas radiant.',
    reflectionTe: 'పెద్ద భవనాలు లేకపోయినా ప్రేమ, వినయం క్రిస్మస్‌ను ప్రకాశవంతం చేస్తాయి.',
  },
  {
    day: 22,
    id: 'dec-22',
    stageTitleEn: 'Day 22 · Shepherds Under Night Sky',
    stageTitleTe: 'డిసెంబర్ 22 · పొలములోని గొర్రెల కాపరులు',
    referenceEn: 'Luke 2:8–9',
    textEn:
      'And there were in the same country shepherds abiding in the field, keeping watch over their flock by night. And, lo, the angel of the Lord came upon them, and the glory of the Lord shone round about them.',
    referenceTe: 'లూకా 2:8–9',
    textTe:
      'ఆ దేశములో కొందరు గొర్రెల కాపరులు పొలములో ఉండి రాత్రివేళ తమ మందను కాచుకొనుచుండగా ప్రభువు దూత వారియొద్దకు వచ్చి నిలిచెను.',
    reflectionEn: 'Heaven broke into an ordinary night shift—expect grace right where you are.',
    reflectionTe: 'సాధారణ రాత్రివేళలోనే పరలోకపు వెలుగు ప్రకాశించింది—ఉన్న చోటనే కృపను చూడండి.',
  },
  {
    day: 23,
    id: 'dec-23',
    stageTitleEn: 'Day 23 · Guided by the North Star',
    stageTitleTe: 'డిసెంబర్ 23 · ముందు నడిచిన నక్షత్రము',
    referenceEn: 'Matthew 2:9–10',
    textEn:
      'And, lo, the star, which they saw in the east, went before them, till it came and stood over where the young child was. When they saw the star, they rejoiced with exceeding great joy.',
    referenceTe: 'మత్తయి 2:9–10',
    textTe:
      'వారు తూర్పుదిక్కున చూచిన నక్షత్రము ఆ శిశువు ఉన్న చోటికి మీదుగా వచ్చి నిలుచువరకు వారికి ముందుగా నడిచెను. వారు ఆ నక్షత్రమును చూచి అమితానందభరితులైరి.',
    reflectionEn: 'The Star led travelers from afar straight to Jesus—with exceeding joy.',
    reflectionTe: 'దూరదేశపు యాత్రికులను ఆ నక్షత్రము నేరుగా యేసు వద్దకు నడిపించెను.',
  },
  {
    day: 24,
    id: 'dec-24',
    stageTitleEn: 'Dec 24 · Christmas Eve Candlelight',
    stageTitleTe: 'డిసెంబర్ 24 · క్రిస్మస్ ఈవ్ — శాంతి రాత్రి',
    referenceEn: 'Luke 2:10–14',
    textEn:
      'Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people. For unto you is born this day in the city of David a Saviour, which is Christ the Lord. Glory to God in the highest, and on earth peace, good will toward men.',
    referenceTe: 'లూకా 2:10–14',
    textTe:
      'భయపడకుడి; ఇదిగో ప్రజలందరికిని కలుగబోవు మహా సంతోషకరమైన సువర్తమానము నేను మీకు తెలియజేయుచున్నాను; దావీదు పట్టణమందు నేడు రక్షకుడు మీ కొరకు పుట్టియున్నాడు, ఈయన ప్రభువైన క్రీస్తు. సర్వోన్నతమైన స్థలములలో దేవునికి మహిమయు భూమిమీద సమాధానమును కలుగును గాక.',
    reflectionEn:
      'On this holy Christmas Eve, light your tree, whisper a prayer across the miles, and rest in His peace.',
    reflectionTe:
      'ఈ పవిత్ర క్రిస్మస్ ఈవ్ రాత్రి దీపాలను వెలిగించి, దూరాలను దాటి ప్రార్థనతో ఒకరినొకరు ఆలింగనం చేసుకోండి.',
  },
  {
    day: 25,
    id: 'dec-25',
    stageTitleEn: 'Dec 25 · Happy Birthday Jesus!',
    stageTitleTe: 'డిసెంబర్ 25 · యేసు జన్మదిన శుభాకాంక్షలు!',
    referenceEn: 'John 1:14 & 1 John 4:9',
    textEn:
      'And the Word was made flesh, and dwelt among us, full of grace and truth. In this was manifested the love of God toward us, because that God sent his only begotten Son into the world, that we might live through him.',
    referenceTe: 'యోహాను 1:14 & 1 యోహాను 4:9',
    textTe:
      'ఆ వాక్యము శరీరధారియై, కృపాసత్యసంపూర్ణుడుగా మన మధ్య నివసించెను. మనము ఆయన ద్వారా జీవించునట్లు దేవుడు తన అద్వితీయకుమారుని లోకములోనికి పంపెను.',
    reflectionEn:
      'Why we celebrate: Heaven gave its greatest Gift out of love, uniting hearts, homes, and churches forever.',
    reflectionTe:
      'మన పండుగ కారణం: పరలోకం ప్రేమతో తన గొప్ప బహుమానాన్ని ఇచ్చి హృదయాలను, కుటుంబాలను, సంఘాలను ఏకం చేసింది.',
  },
];

export function getAdventDayForDate(now: Date = new Date()): number {
  const month = now.getMonth(); // 0-indexed (11 = December)
  const day = now.getDate();
  if (month === 11) {
    return Math.min(25, Math.max(1, day));
  }
  return 1;
}
