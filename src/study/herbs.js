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
  data.작약.refs.push({title:'약학정보원 본초정보 · 백작약의 양혈렴음',url:'https://health.kr/drug-info/herbal?idx=422'});
  return Object.freeze(data);
})();
