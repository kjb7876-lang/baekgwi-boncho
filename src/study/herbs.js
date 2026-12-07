// Use the Korean compendia for botanical identity and KMCRIC for traditional terminology.
const StudyHerbs=(()=>{
  const kp='https://www.mfds.go.kr/brd/m_211/view.do?seq=14975';
  const khp='https://www.mfds.go.kr/brd/m_207/view.do?seq=15197';
  const data={};
  function add(name,hanja,part,origin,tip,traditional,standard,km,leaf){
    const isKp=standard==='KP';
    const refs=[{title:isKp?'식약처 · 대한민국약전 제13개정 별표 4 · '+name:'식약처 · 대한민국약전외한약(생약)규격집 별표 3 · '+name,url:isKp?kp:khp}];
    if(leaf)refs.push({title:'식품의약품안전평가원 · '+name+' 개별 생약 자료',url:'https://www.nifds.go.kr/nhmi/download.do?flgrpNo='+leaf+'&sn=1'});
    refs.push({title:'KMCRIC 생약 up-to-date · '+name+'의 전통 용어',url:km});
    data[name]={hanja,part,origin,tip,traditional,refs};
  }
  const desktop=id=>'https://www.kmcric.com/database/herb_list?id='+id;
  const mobile=id=>'https://m.kmcric.com/database/view_herb/database_herb/'+id;
  add('당귀','當歸','뿌리','참당귀(Angelica gigas).',
    '뿌리는 원뿔처럼 가늘어지며 흔히 가지가 갈라집니다. 국내 공정서의 학명에서 종소명 gigas를 확인하세요.',
    '보혈(補血)은 한의학에서 혈허를 보한다는 말입니다. 활혈지통(活血止痛)은 어혈로 설명하는 통증을 다스리는 쓰임입니다.',
    'KP',desktop(77),276);
  add('황기','黃芪','뿌리','황기(Astragalus membranaceus) 또는 몽골황기(A. membranaceus var. mongholicus).',
    '길쭉한 뿌리를 가로로 자르면 가운데 목부가 옅은 노란색입니다. 주피를 벗긴 것과 그대로인 것을 모두 수재합니다.',
    '익위고표(益衛固表)는 몸의 겉을 지킨다고 보는 위기(衛氣)를 돕고 표(表)를 견고하게 한다는 뜻입니다.',
    'KP',desktop(66),406);
  add('홍화','紅花','관상화(통 모양의 낱꽃)','잇꽃(Carthamus tinctorius).',
    '한 송이처럼 보이는 꽃차례 속에 가느다란 낱꽃이 여럿 있습니다. 홍화의 약용 부위는 씨방을 떼어 낸 관상화입니다.',
    '활혈거어통경(活血祛瘀通經)은 혈의 흐름을 돕고 어혈을 풀어 월경을 통하게 한다는 전통 용어입니다.',
    'KP',desktop(105),404);
  add('감초','甘草','뿌리 및 뿌리줄기','감초(Glycyrrhiza uralensis), 광과감초(G. glabra), 창과감초(G. inflata), G. korshinskyi.',
    '땅속에서 자라는 두 부위를 씁니다. 뿌리줄기는 겉에 싹 자국이 있고, 자른 면 가운데에 수(속 조직)가 있습니다.',
    '완급지통(緩急止痛)은 몸이 당기고 오그라들면서 생기는 통증을 누그러뜨린다는 말입니다.',
    'KP',mobile(58966));
  add('작약','芍藥','뿌리','작약(Paeonia lactiflora) 또는 같은 속의 근연식물.',
    '처방을 비교할 때는 원문의 백작약(白芍藥)·적작약(赤芍藥) 표기를 그대로 읽으세요. 퍼즐의 작약 칸 색은 놀이용 표식입니다.',
    '본초 문헌에서는 백작약과 적작약을 나누어 풀이합니다. 백작약에 쓰는 표현인 양혈렴음(養血斂陰)은 혈을 기르고 음을 거둔다는 뜻입니다.',
    'KP',desktop(63),362);
  add('진피','陳皮','잘 익은 열매의 껍질','귤나무(Citrus unshiu) 또는 귤(Citrus reticulata).',
    '진피는 잘 익은 과실에서, 청피는 덜 익은 과실에서 얻은 껍질입니다. 약재 이름에서 익은 정도까지 구별합니다.',
    '조습화담(燥濕化痰)은 습을 말리고 담을 풀어 준다는 말입니다. 습과 담은 전통 의학이 증후를 설명하는 개념입니다.',
    'KP',desktop(101),372);
  add('생강','生薑','신선한 뿌리줄기','생강(Zingiber officinale).',
    '생강과 건강은 같은 식물의 뿌리줄기입니다. 生薑은 신선한 상태이고 乾薑은 말린 상태입니다.',
    '온중지구(溫中止嘔)는 중초, 곧 비위가 자리한다고 보는 곳을 따뜻하게 하여 구토를 가라앉힌다는 뜻입니다.',
    'KHP',desktop(62),684);
  add('갈근','葛根','뿌리','칡(Pueraria lobata).',
    '이름의 근(根)이 약용 부위를 가리킵니다. 규격에는 그대로인 뿌리와 주피를 벗긴 뿌리가 함께 실립니다.',
    '해열생진(解熱生津)은 열을 풀고 진액을 생기게 한다는 말입니다. 진액은 몸을 적시는 체액을 일컫는 전통 용어입니다.',
    'KP',mobile(58964));
  add('반하','半夏','덩이줄기','반하(Pinellia ternata).',
    '동그랗게 부푼 덩이줄기에서 바깥 주피를 제거합니다. 원방에서 반하 옆에 붙는 포제 표기도 따로 확인하세요.',
    '강역지구(降逆止嘔)는 위로 거슬러 오르는 기를 내리고 구토를 멎게 한다는 전통 용어입니다.',
    'KP',desktop(90));
  add('황련','黃連','뿌리줄기','황련(Coptis japonica), 중국황련(C. chinensis), 삼각엽황련(C. deltoidea) 또는 운련(C. teeta).',
    '가느다란 뿌리를 떼어 내고 마디가 있는 뿌리줄기를 씁니다. 황기는 뿌리, 황련은 뿌리줄기입니다.',
    '청열조습(淸熱燥濕)은 열을 식히고 습을 말린다는 뜻입니다. 전통 의학에서 습과 열이 함께 얽힌 양상을 설명할 때 쓰는 말입니다.',
    'KP',mobile(59065));
  add('산조인','酸棗仁','잘 익은 씨','산조(Zizyphus jujuba var. spinosa).',
    '약재 이름의 인(仁)에 주목하세요. 산조인은 잘 익은 씨를 쓰며, 처방에서 대추 열매인 대조(大棗)와 구별합니다.',
    '양심안신(養心安神)은 심을 기르고 신(神)을 편안하게 한다는 뜻입니다. 신은 마음의 활동을 설명하는 전통 용어입니다.',
    'KP','https://www.kmcric.com/database/herb_list?isKor=all&search_word=산조인');
  add('건강','乾薑','말린 뿌리줄기','생강(Zingiber officinale).',
    '한자의 건(乾)은 말렸다는 뜻입니다. 약전은 생강의 뿌리줄기를 말린 것을 건강으로 정합니다.',
    '온중(溫中)은 중초를 따뜻하게 한다는 말입니다. 문헌에서 중초는 비위의 기능을 설명할 때 등장합니다.',
    'KP',mobile(58968),253);
  add('치자','梔子','잘 익은 열매','치자나무(Gardenia jasminoides).',
    '열매 표면에 세로로 뻗은 날개 모양의 능선이 보입니다. 이름에 자(子)가 있어도 약재로 정한 부위는 열매 전체입니다.',
    '사화제번(瀉火除煩)은 화(火)를 내리고 답답하고 괴로운 번(煩)을 던다는 전통 용어입니다.',
    'KP',desktop(84));
  add('곽향','藿香','지상부','배초향(Agastache rugosa).',
    '지상부는 땅 위로 자란 부분입니다. 식물 이름은 배초향, 생약 이름은 곽향입니다.',
    '화습(化濕)은 습으로 설명하는 증후를 풀어 준다는 말입니다. 곽향의 전통적 쓰임에는 지구(止嘔), 곧 구토를 그치게 한다는 표현도 있습니다.',
    'KHP',mobile(58973));
  add('후박','厚朴','줄기껍질','일본목련(Magnolia obovata), 후박(M. officinalis) 또는 요엽후박(M. officinalis var. biloba).',
    '후박은 나무줄기의 껍질, 진피는 열매의 껍질입니다. 약용 부위가 모두 ‘껍질’이라고만 적히면 어느 부위인지 다시 확인하세요.',
    '행기(行氣)는 정체된 기의 흐름을 소통시킨다는 뜻입니다. 본초 기록에서는 후박의 쓰임을 설명할 때 이 용어를 사용합니다.',
    'KP',desktop(110));
  add('백출','白朮','뿌리줄기','삽주(Atractylodes japonica) 또는 큰꽃삽주(A. macrocephala).',
    '땅속에서 굵어진 줄기를 활용합니다. 약전은 주피를 제거한 것과 그대로인 것을 함께 수재합니다.',
    '보기건비(補氣健脾)는 기를 보하고 비(脾)의 기능을 튼튼하게 한다는 전통 용어입니다.',
    'KP',mobile(58999));
  // Cards below were checked against the individual Korean Pharmacopoeia monograph PDFs that MFDS
  // publishes. Only origin and medicinal part are taken from them. A traditional term is added
  // only where a separate reference was read; otherwise the card says so instead of guessing.
  const monograph=n=>'https://www.mfds.go.kr/files/upload/herbmed/photo_data/KP_'+n+'.pdf';
  const unchecked='이 카드의 전통 효능 용어는 아직 별도 문헌으로 검수하지 않았습니다. 처방 총람에서 원문 주치와 함께 읽으세요.';
  function addMonograph(name,hanja,part,origin,tip,no,traditional,extra){
    data[name]={hanja,part,origin,tip,traditional:traditional||unchecked,checked:'기원·약용 부위: 대한민국약전 개별 생약 원문 대조',
      refs:[{title:'식약처 · 대한민국약전 생약 규격 원문 · '+name,url:monograph(no)},...(extra?[extra]:[])]};
  }
  addMonograph('천궁','川芎','뿌리줄기','천궁(Cnidium officinale) 또는 중국천궁(Ligusticum chuanxiong).',
    '두 기원 식물의 뿌리줄기를 함께 수재합니다. 약전은 그대로 쓰거나 끓는 물에 데친 것을 모두 인정합니다.',142);
  addMonograph('인삼','人蔘','뿌리','인삼(Panax ginseng).',
    '그대로 쓰거나 가는 뿌리와 코르크층을 제거한 뿌리입니다. 같은 뿌리를 찐 홍삼(紅蔘)은 약전에서 별도 생약으로 다룹니다.',123,null,
    {title:'식약처 · 대한민국약전 생약 규격 원문 · 홍삼',url:monograph(174)});
  addMonograph('육계','肉桂','줄기껍질','육계(Cinnamomum cassia).',
    '나무줄기의 껍질이며, 그대로 쓰거나 바깥 주피를 다소 제거한 것도 수재합니다. 후박도 줄기껍질이므로 기원 식물로 구별합니다.',114);
  addMonograph('시호','柴胡','뿌리','시호(Bupleurum falcatum) 또는 그 변종.',
    '약전은 기본종과 변종의 뿌리를 함께 수재합니다. 땅 위의 줄기와 잎은 약용 부위가 아닙니다.',90);
  addMonograph('황금','黃芩','뿌리','속썩은풀(Scutellaria baicalensis).',
    '식물 이름은 속썩은풀, 생약 이름은 황금입니다. 금(芩)은 쇠붙이 금(金)이 아닙니다. 그대로 쓰거나 주피를 제거한 뿌리입니다.',176);
  addMonograph('길경','桔梗','뿌리','도라지(Platycodon grandiflorum).',
    '식물 이름은 도라지, 생약 이름은 길경입니다. 주피를 벗긴 것과 벗기지 않은 뿌리를 모두 수재합니다.',29,
    '선폐거담(宣肺祛痰)은 폐의 기운을 펴서 가래를 없앤다는 전통 용어입니다. 본초 자료에는 배농(排膿), 곧 고름을 빼낸다는 표현도 함께 실립니다.',
    {title:'약학정보원 본초정보 · 길경의 효능 용어',url:'https://health.kr/researchInfo/herbalMedicine1_detail.asp?idx=441'});
  addMonograph('아출','莪朮','뿌리줄기','봉아출(Curcuma phaeocaulis), 광서아출(C. kwangsiensis) 또는 온울금(C. wenyujin).',
    '세 기원 식물의 뿌리줄기를 그대로 또는 수증기로 쪄서 말린 것입니다. 같은 속의 울금·강황과 이름을 혼동하지 마세요.',95);
  addMonograph('대추','大棗','잘 익은 열매','대추나무(Zizyphus jujuba var. inermis) 또는 보은대추나무(Z. jujuba var. hoonensis).',
    '같은 종의 두 변종을 함께 수재합니다. 덜 익은 열매가 아니라 잘 익은 열매가 기준입니다.',38);
  addMonograph('방풍','防風','뿌리','방풍(Saposhnikovia divaricata).',
    '산형과 식물의 뿌리입니다. 같은 이름의 식물과 생약을 쓰므로 학명으로 기원을 확인하세요.',55);
  addMonograph('창출','蒼朮','뿌리줄기','모창출(Atractylodes lancea) 또는 북창출(A. chinensis).',
    '백출과 같은 속이지만 기원 종이 다릅니다. 오래 보관하면 흰 결정이 생길 수 있다고 약전에 적혀 있습니다.',141);
  addMonograph('맥문동','麥門冬','뿌리의 팽대부','맥문동(Liriope platyphylla) 또는 소엽맥문동(Ophiopogon japonicus).',
    '가는 뿌리 전체가 아니라 덩이처럼 부푼 부분을 씁니다. 약전은 섞인 가는 뿌리를 1.0% 미만으로 제한합니다.',46);
  addMonograph('마황','麻黃','초질경(풀처럼 연한 줄기)','초마황(Ephedra sinica), 중마황(E. intermedia) 또는 목적마황.',
    '나무처럼 굳은 줄기가 아니라 풀처럼 연한 줄기를 씁니다. 세 기원 종을 함께 수재합니다.',44);
  addMonograph('방기','防己','덩굴성줄기 및 뿌리줄기','방기(Sinomenium acutum).',
    '약전은 이명으로 청풍등(靑風藤)을 함께 적습니다. 덩굴 줄기와 뿌리줄기를 함께 씁니다.',54);
  addMonograph('지황','地黃','뿌리','지황(Rehmannia glutinosa).',
    '게임 재고의 생지황·건지황·숙지황은 서로 다른 재고 이름입니다. 숙지황은 약전에서 별도 생약으로 다룹니다.',136);
  addMonograph('숙지황','熟地黃','뿌리(찌고 말린 포제품)','지황(Rehmannia glutinosa)의 뿌리를 포제한 것.',
    '약전은 술·사인·진피를 보료로 찌고 햇볕에 말리기를 되풀이해 속과 겉이 검고 윤기 나게 만든다고 적습니다. 게임의 숙지황은 재고 단위이며 조제법 안내가 아닙니다.',85);
  addMonograph('강활','羌活','뿌리 또는 뿌리줄기 및 뿌리','강활(Ostericum koreanum), 중국강활(Notopterygium incisum) 또는 관엽강활(N. forbesii).',
    '강활은 뿌리를, 중국강활과 관엽강활은 뿌리줄기와 뿌리를 씁니다. 기원 종에 따라 약용 부위가 다릅니다.',7);
  addMonograph('독활','獨活','뿌리','독활(Aralia continentalis).',
    '이름이 비슷한 강활은 산형과, 독활은 두릅나무과 식물입니다.',41);
  addMonograph('오미자','五味子','잘 익은 열매','오미자(Schisandra chinensis).',
    '잘 익은 열매를 씁니다. 약전 성상에는 열매 속에 씨가 들어 있다고 적혀 있습니다.',102);
  addMonograph('목단피','牡丹皮','뿌리껍질','목단(Paeonia suffruticosa).',
    '작약과 같은 속이지만 목단피는 뿌리껍질, 작약은 뿌리를 씁니다.',49);
  addMonograph('산약','山藥','뿌리줄기(담근체)','마(Dioscorea batatas) 또는 참마(D. japonica).',
    '그대로 말린 것과 쪄서 말린 것을 모두 수재합니다.',73);
  addMonograph('승마','升麻','뿌리줄기','승마(Cimicifuga heracleifolia), 촛대승마(C. simplex), 눈빛승마(C. dahurica) 또는 황새승마(C. foetida).',
    '네 기원 종의 뿌리줄기를 함께 수재합니다. 바깥면은 어두운 갈색~회흑색이고 잔뿌리가 많습니다.',89);
  addMonograph('백지','白芷','뿌리','구릿대(Angelica dahurica) 또는 항백지(A. dahurica var. formosana).',
    '식물 이름은 구릿대, 생약 이름은 백지입니다. 당귀와 같은 Angelica 속입니다.',59);
  // 무료 공개 원문으로 기원·약용 부위만 대조한 카드. 전통 효능 용어는 검수 전 문구를 그대로 둔다.
  const guideline={title:'식약처 · 식·약 공용 한약재 관능검사지침(Ⅰ), 2009 (현행 약전과 다를 수 있음)',
    url:'https://m.korea.kr/expertWeb/resources/files/data/document_file/2009/%EC%8B%9D%EC%95%BD%EA%B3%B5%EC%9A%A9%ED%95%9C%EC%95%BD%EC%9E%AC%EA%B4%80%EB%8A%A5%EA%B2%80%EC%82%AC%EC%A7%80%EC%B9%A8%EB%82%B4%EC%A7%80%5B1%5D.pdf'};
  const hkcmms=path=>({title:'홍콩 위생서 · 홍콩중약재표준(HKCMMS) 원문 (한국 약전 기원과 다를 수 있음)',url:'https://'+path});
  const checkedBy={
    guide:'기원·약용 부위: 2009 식·약 공용 한약재 관능검사지침 대조',
    kp:'기원·약용 부위: 대한민국약전 개별 생약 원문 대조',
    khp:'기원·약용 부위: 대한민국약전외한약(생약)규격집 개별 원문 대조',
    hk:'기원·약용 부위: 홍콩중약재표준 원문 대조(한국 공정서 기원과 다를 수 있음)'};
  function addSourced(kind,name,hanja,latin,part,origin,ref){
    data[name]={hanja,part,origin,tip:'생약 라틴명은 '+latin+'입니다. 약용 부위가 '+part+'인 약재로 기억해 두세요.',
      traditional:unchecked,checked:checkedBy[kind],refs:[ref]};
  }
  const kpRef=(name,no)=>({title:'식약처 · 대한민국약전 생약 규격 원문 · '+name,url:monograph(no)});
  const khpRef=(name,file)=>({title:'식약처 · 대한민국약전외한약(생약)규격집 원문 · '+name,url:'https://www.mfds.go.kr/files/upload/herbmed/photo_data/'+file+'.pdf'});
  [
    ['감국','甘菊','Chrysanthemi Flos','꽃','감국(Chrysanthemum indicum) 또는 국화(C. morifolium), 국화과.'],
    ['검인','芡仁','Euryales Semen','잘 익은 씨','가시연꽃(Euryale ferox), 수련과.'],
    ['계지','桂枝','Cinnamomi Ramulus','어린 가지','육계나무(Cinnamomum cassia) 등, 녹나무과.'],
    ['고량강','高良薑','Alpiniae Officinari Rhizoma','뿌리줄기','고량강(Alpinia officinarum), 생강과.'],
    ['고본','藁本','Angelicae Tenuissimae Radix','뿌리줄기 및 뿌리','고본(Angelica tenuissima) 등, 산형과.'],
    ['구기자','枸杞子','Lycii Fructus','열매','구기자나무(Lycium chinense) 또는 영하구기(L. barbarum), 가지과.'],
    ['금앵자','金櫻子','Rosae Laevigatae Fructus','잘 익은 열매','금앵자(Rosa laevigata), 장미과.'],
    ['금은화','金銀花','Lonicerae Flos','꽃봉오리 또는 막 피기 시작한 꽃','인동덩굴(Lonicera japonica), 인동과.'],
    ['내복자','萊菔子','Raphani Semen','잘 익은 씨','무(Raphanus sativus), 십자화과.'],
    ['노근','蘆根','Phragmitis Rhizoma','뿌리줄기','갈대(Phragmites communis), 벼과.'],
    ['노회','蘆薈','Aloe','잎의 액즙을 말린 것','알로에 페록스(Aloe ferox) 등, 백합과.'],
    ['녹용','鹿茸','Cervi Parvum Cornu','골질화되기 전의 어린 뿔','매화록(Cervus nippon)·마록(C. elaphus)·C. canadensis, 사슴과.'],
    ['단삼','丹參','Salviae Miltiorrhizae Radix','뿌리','단삼(Salvia miltiorrhiza), 꿀풀과.'],
    ['동과자','冬瓜子','Benincasae Semen','씨','동아(Benincasa hispida), 박과.'],
    ['두충','杜仲','Eucommiae Cortex','줄기껍질','두충(Eucommia ulmoides), 두충과.'],
    ['마인','麻仁','Cannabis Semen','씨','삼(Cannabis sativa), 뽕나무과.'],
    ['모근','茅根','Imperatae Rhizoma','뿌리줄기','띠(Imperata cylindrica var. koenigii), 벼과.'],
    ['몰약','沒藥','Myrrha','고무수지','Commiphora molmol 또는 C. myrrha, 감람나무과.'],
    ['박하','薄荷','Menthae Herba','지상부','박하(Mentha arvensis var. piperascens), 꿀풀과.'],
    ['백강잠','白殭蠶','Batryticatus Bombyx','충체','백강병으로 죽은 누에(Bombyx mori) 유충, 누에과.'],
    ['백합','百合','Lilii Bulbus','비늘줄기','참나리(Lilium lancifolium) 등, 백합과.']
  ].forEach(([n,h,l,p,o])=>addSourced('guide',n,h,l,p,o,guideline));
  [
    ['오가피','五加皮','Acanthopanacis Cortex','뿌리껍질 및 줄기껍질','오갈피나무(Acanthopanax sessiliflorum) 또는 기타 동속식물, 두릅나무과.',100],
    ['백선피','白鮮皮','Dictamni Radicis Cortex','뿌리껍질','백선(Dictamnus dasycarpus), 운향과.',57],
    ['오약','烏藥','Linderae Radix','뿌리','오약(Lindera strichnifolia), 녹나무과.',1051],
    ['인동','忍冬','Lonicerae Folium et Caulis','잎 및 덩굴성 줄기','인동덩굴(Lonicera japonica), 인동과.',1221],
    ['형개','荊芥','Schizonepetae Spica','꽃대','형개(Schizonepeta tenuifolia), 꿀풀과.',168],
    ['연교','連翹','Forsythiae Fructus','열매','의성개나리(Forsythia viridissima) 또는 연교(F. suspensa), 물푸레나무과.',98],
    ['산수유','山茱萸','Corni Fructus','씨를 뺀 잘 익은 열매','산수유나무(Cornus officinalis), 층층나무과.',72],
    ['우슬','牛膝','Achyranthis Radix','뿌리','쇠무릎(Achyranthes japonica) 또는 우슬(A. bidentata), 비름과.',110],
    ['세신','細辛','Asiasari Radix et Rhizoma','뿌리 및 뿌리줄기','북세신(Asiasarum heterotropoides var. mandshuricum) 또는 서울족도리풀(A. sieboldii var. seoulense), 쥐방울과.',80],
    ['상백피','桑白皮','Mori Radicis Cortex','주피를 벗긴 뿌리껍질','뽕나무(Morus alba), 뽕나무과.',77],
    ['천마','天麻','Gastrodiae Rhizoma','덩이줄기','천마(Gastrodia elata), 난초과.',144],
    ['산사','山査','Crataegi Fructus','잘 익은 열매','산사나무(Crataegus pinnatifida) 및 그 변종, 장미과.',71],
    ['오수유','吳茱萸','Evodiae Fructus','거의 익은 열매','오수유(Evodia rutaecarpa)와 그 변종, 운향과.',104],
    ['천문동','天門冬','Asparagi Tuber','덩이뿌리','천문동(Asparagus cochinchinensis), 백합과.',145],
    ['의이인','薏苡仁','Coicis Semen','씨껍질을 벗긴 잘 익은 씨','율무(Coix lacryma-jobi var. ma-yuen), 벼과.',119],
    ['백편두','白扁豆','Dolichoris Semen','잘 익은 씨','편두(Dolichos lablab), 콩과.',61],
    ['결명자','決明子','Cassiae Semen','잘 익은 씨','결명차(Cassia tora) 또는 결명(C. obtusifolia), 콩과.',13],
    ['정향','丁香','Syzygii Flos','꽃봉오리','정향(Syzygium aromaticum), 정향나무과.',130],
    ['목통','木通','Akebiae Caulis','주피를 벗긴 줄기','으름덩굴(Akebia quinata), 으름덩굴과.',50]
  ].forEach(([n,h,l,p,o,no])=>addSourced('kp',n,h,l,p,o,kpRef(n,no)));
  addSourced('khp','소자','蘇子','Perillae Fructus','열매','차즈기(Perilla frutescens var. acuta) 또는 주름소엽(P. frutescens var. crispa), 꿀풀과.',khpRef('소자','KHP276'));
  [
    ['향부자','香附子','Cyperi Rhizoma','뿌리줄기','향부자(Cyperus rotundus), 사초과.','www.cmro.gov.hk/hkcmms/vol5/pdf_e/Cyperi_Rhizoma_v5_e.pdf'],
    ['택사','澤瀉','Alismatis Rhizoma','덩이줄기','Alisma orientale, 택사과.','www.cmro.gov.hk/hkcmms/vol1/pdf_e/Rhizoma_Alismatis_v1_e.pdf'],
    ['지실','枳實','Aurantii Fructus Immaturus','어린 열매','광귤(Citrus aurantium)과 재배 품종 또는 C. sinensis, 운향과.','cmro.gov.hk/hkcmms/vol4/pdf_e/Aurantii_Fructus_Immaturus_v4_e.pdf'],
    ['지각','枳殼','Aurantii Fructus','덜 익은 열매','광귤(Citrus aurantium)과 재배 품종, 운향과.','cmro.gov.hk/hkcmms/vol4/pdf_e/Aurantii_Fructus_v4_e.pdf'],
    ['사인','砂仁','Amomi Fructus','잘 익은 열매','Amomum villosum, 그 변종 xanthioides 또는 A. longiligulare, 생강과.','www.cmro.gov.hk/hkcmms/vol9/pdf_e/Amomi_Fructus_v9_e.pdf'],
    ['백두구','白豆蔲','Amomi Fructus Rotundus','잘 익은 열매','Amomum compactum, 생강과.','cmro.gov.hk/hkcmms/vol8/pdf_e/Amomi_Fructus_Rotundus_v8_e.pdf'],
    ['빈랑','檳榔','Arecae Semen','잘 익은 씨','빈랑나무(Areca catechu), 야자과.','cmro.gov.hk/hkcmms/vol6/pdf_e/Arecae_Semen_v6_e.pdf'],
    ['지골피','地骨皮','Lycii Cortex','뿌리껍질','구기자나무(Lycium chinense), 가지과.','cmro.gov.hk/hkcmms/vol6/pdf_e/Lycii_Cortex_v6_e.pdf'],
    ['익지인','益智仁','Alpiniae Oxyphyllae Fructus','잘 익은 열매','익지(Alpinia oxyphylla), 생강과.','cmro.gov.hk/hkcmms/vol6/pdf_e/Alpiniae_Oxyphyllae_Fructus_v6_e.pdf'],
    ['초과','草果','Tsaoko Fructus','잘 익은 열매','초과(Amomum tsao-ko), 생강과.','www.cmro.gov.hk/hkcmms/vol5/pdf_e/Tsaoko_Fructus_v5_e.pdf'],
    ['석창포','石菖蒲','Acori Tatarinowii Rhizoma','뿌리줄기','Acorus tatarinowii, 천남성과.','www.cmro.gov.hk/hkcmms/vol5/pdf_e/Acori_Tatarinowii_Rhizoma_v5_e.pdf'],
    ['도인','桃仁','Persicae Semen','잘 익은 씨','복숭아나무(Prunus persica) 또는 산복숭아(P. davidiana), 장미과.','www.cmro.gov.hk/hkcmms/vol5/pdf_e/Persicae_Semen_v5_e.pdf'],
    ['차전자','車前子','Plantaginis Semen','잘 익은 씨','질경이(Plantago asiatica), 질경이과.','www.cmro.gov.hk/hkcmms/vol5/pdf_e/Plantaginis_Semen_v5_e.pdf'],
    ['편축','萹蓄','Polygoni Avicularis Herba','지상부','마디풀(Polygonum aviculare), 마디풀과.','www.cmro.gov.hk/hkcmms/vol5/pdf_e/Polygoni_Avicularis_Herba_v5_e.pdf'],
    ['대황','大黃','Rhei Radix et Rhizoma','뿌리 및 뿌리줄기','장엽대황(Rheum palmatum)·탕구트대황(R. tanguticum)·약용대황(R. officinale), 마디풀과.','cmro.gov.hk/hkcmms/vol2/pdf_e/Radix_et_Rhizoma_Rhei_v2_e.pdf'],
    ['지모','知母','Anemarrhenae Rhizoma','뿌리줄기','지모(Anemarrhena asphodeloides), 백합과.','cmro.gov.hk/hkcmms/vol3/pdf_e/Rhizoma_Anemarrhenae_v3_e.pdf'],
    ['황백','黃柏','Phellodendri Cortex','나무껍질','황벽나무(Phellodendron amurense), 운향과.','www.cmro.gov.hk/hkcmms/vol1/pdf_e/Cortex_Phellodendri_Amurensis_v1_e.pdf'],
    ['토사자','菟絲子','Cuscutae Semen','잘 익은 씨','Cuscuta australis 또는 갯실새삼(C. chinensis), 메꽃과.','cmro.gov.hk/hkcmms/vol6/pdf_e/Cuscutae_Semen_v6_e.pdf'],
    ['현삼','玄參','Scrophulariae Radix','뿌리','Scrophularia ningpoensis, 현삼과.','cmro.gov.hk/hkcmms/vol4/pdf_e/Scrophulariae_Radix_v4_e.pdf'],
    ['저령','猪苓','Polyporus','균핵','저령(Polyporus umbellatus), 구멍장이버섯과.','cmro.gov.hk/hkcmms/vol7/pdf_e/Polyporus_v7_e.pdf'],
    ['육종용','肉蓯蓉','Cistanches Herba','비늘잎이 붙은 육질 줄기','Cistanche deserticola 또는 C. tubulosa, 열당과.','cmro.gov.hk/hkcmms/vol4/pdf_e/Cistanches_Herba_v4_e.pdf'],
    ['위령선','威靈仙','Clematidis Radix et Rhizoma','뿌리 및 뿌리줄기','Clematis chinensis 또는 으아리(C. manshurica) 등, 미나리아재비과.','cmro.gov.hk/hkcmms/vol6/pdf_e/Clematidis_Radix_et_Rhizoma_v6_e.pdf'],
    ['전호','前胡','Peucedani Radix','뿌리','Peucedanum praeruptorum, 산형과.','cmro.gov.hk/hkcmms/vol4/pdf_e/Peucedani_Radix_v4_e.pdf']
  ].forEach(([n,h,l,p,o,path])=>addSourced('hk',n,h,l,p,o,hkcmms(path)));
  data.작약.refs.push({title:'약학정보원 본초정보 · 백작약의 양혈렴음',url:'https://health.kr/drug-info/herbal?idx=422'});
  return Object.freeze(data);
})();
